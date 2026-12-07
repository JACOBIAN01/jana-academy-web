const { client } = require("../Config/redis");
require("dotenv").config();
const newsapi = process.env.NEWS_API;

// Kept off an academic and cultural organisation's front page.
const LEFT_OUT_CATEGORIES = new Set(["crime"]);

/** A headline reduced to its words, so copies from different papers match. */
function headlineKey(title) {
  return String(title ?? "")
    .toLowerCase()
    .replace(/['‘’`]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/**
 * Fixes a dateline the news service has doubled, keeping one copy:
 * "Kolkata, Dec 7 (IKolkata, Dec 7 (IANS) Three youths..." becomes
 * "Kolkata, Dec 7 (IANS) Three youths...".
 */
function fixDoubledDateline(text) {
  return text.replace(/^(.{0,40}?)(\S.{5,39}?)\s*\(?I\2/u, "$1$2");
}

/**
 * The articles worth showing: no crime stories, one copy of each story (the
 * service marks most reprints, and papers reuse a story's headline and
 * picture), and descriptions with doubled datelines fixed. A description that
 * only repeats the headline is dropped.
 *
 * @param {Array<Record<string, any>>} articles
 */
function cleanNews(articles) {
  const seenHeadlines = new Set();
  const seenPictures = new Set();
  const kept = [];
  for (const article of articles) {
    if (!article || typeof article !== "object") continue;
    if (article.duplicate === true) continue;
    const categories = Array.isArray(article.category) ? article.category : [];
    if (categories.some((c) => LEFT_OUT_CATEGORIES.has(c))) continue;
    const headline = headlineKey(article.title);
    if (!headline || seenHeadlines.has(headline)) continue;
    const picture = article.image_url || null;
    if (picture && seenPictures.has(picture)) continue;
    seenHeadlines.add(headline);
    if (picture) seenPictures.add(picture);

    let description = typeof article.description === "string" ? fixDoubledDateline(article.description.trim()) : "";
    if (headlineKey(description) === headline) description = "";
    kept.push({ ...article, description });
  }
  return kept;
}

/** The news as clients get it: the service's response with its articles cleaned. */
const forClients = (news) => ({ ...news, results: cleanNews(Array.isArray(news?.results) ? news.results : []) });

/** Kolkata news, asking the service to leave out crime and reprints. */
async function fetchNews() {
  const base = `https://newsdata.io/api/1/latest?apikey=${newsapi}&q=kolkata`;
  let response = await fetch(`${base}&excludecategory=crime&removeduplicate=1`);
  // If the service turns those options down, ask plainly; cleanNews still
  // leaves crime and reprints out.
  if (response.status === 400 || response.status === 422) {
    console.warn(`[NEWS] Filtered request refused (${response.status}); asking without filters`);
    response = await fetch(base);
  }
  return response;
}

async function getAllNews(req, res) {
  const cacheKey = "news:kolkata";
  let cacheData = null;

  // 1. Try to fetch from Redis. isReady, not isOpen: isOpen stays true while
  // the client reconnects, and commands sent then wait until Redis is back.
  if (client.isReady) {
    try {
      cacheData = await client.get(cacheKey);
    } catch (redisError) {
      console.error("Redis GET cache error:", redisError);
    }
  }

  if (cacheData) {
    console.log("[News Serving from Redis Cache]");
    try {
      return res.json(forClients(JSON.parse(cacheData)));
    } catch (parseError) {
      console.error("JSON parse error for cached news:", parseError);
    }
  }

  // 2. Fetch from API if cache miss or Redis error
  try {
    const response = await fetchNews();

    if (!response.ok) {
      throw new Error(`NewsData API returned status ${response.status}`);
    }

    const news = await response.json();

    // Verify news structure to avoid breaking the client
    if (!news || !Array.isArray(news.results)) {
      throw new Error("Invalid response format from NewsData API");
    }

    // 3. Try to save to Redis cache
    if (client.isReady) {
      try {
        await client.set(cacheKey, JSON.stringify(news), {
          EX: 60 * 60 * 24, // 24 hours
        });
        console.log("Fetched from API and cached in Redis");
      } catch (redisWriteError) {
        console.error("Redis SET cache error:", redisWriteError);
      }
    } else {
      console.log("Fetched from API (Redis offline, not cached)");
    }

    return res.json(forClients(news));
  } catch (err) {
    console.error("[NEWS API ERROR]", err);
    return res.status(500).json({
      message: "Failed to fetch news",
      error: err.message,
    });
  }
}

module.exports = { getAllNews, cleanNews };
