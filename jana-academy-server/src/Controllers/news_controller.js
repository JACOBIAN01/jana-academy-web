const { createClient } = require("redis");
require("dotenv").config();
const newsapi = process.env.NEWS_API;

const client = createClient({
  username: process.env.REDIS_USERNAME,
  password: process.env.REDIS_PASSWORD,
  socket: {
    host: process.env.REDIS_HOST,
    port: Number(process.env.REDIS_PORT || 6379),
  },
});
client.on("error", (err) => console.log("Redis Client Error", err));

async function connectRedis() {
  if (!client.isOpen) {
    await client.connect();
  }
}

connectRedis().catch((err) => console.log("Redis connection error", err));

async function getAllNews(req, res) {
  const cacheKey = "news:kolkata";
  let cacheData = null;

  // 1. Try to fetch from Redis
  if (client.isOpen) {
    try {
      cacheData = await client.get(cacheKey);
    } catch (redisError) {
      console.error("Redis GET cache error:", redisError);
    }
  }

  if (cacheData) {
    console.log("[News Serving from Redis Cache]");
    try {
      return res.json(JSON.parse(cacheData));
    } catch (parseError) {
      console.error("JSON parse error for cached news:", parseError);
    }
  }

  // 2. Fetch from API if cache miss or Redis error
  try {
    const response = await fetch(
      `https://newsdata.io/api/1/latest?apikey=${newsapi}&q=kolkata`
    );

    if (!response.ok) {
      throw new Error(`NewsData API returned status ${response.status}`);
    }

    const news = await response.json();

    // Verify news structure to avoid breaking the client
    if (!news || !news.results) {
      throw new Error("Invalid response format from NewsData API");
    }

    // 3. Try to save to Redis cache
    if (client.isOpen) {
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

    return res.json(news);
  } catch (err) {
    console.error("[NEWS API ERROR]", err);
    return res.status(500).json({
      message: "Failed to fetch news",
      error: err.message,
    });
  }
}

module.exports = { getAllNews };
