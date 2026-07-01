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

async function getAllNews(req,res,next) {
  try {
    const cacheKey = "news:kolkata";
    const cacheData = await client.get(cacheKey);
    if (cacheData) {
      console.log("[News Serving from Redis Cache]");
      return res.json(JSON.parse(cacheData));
    }

    const news = await fetch(
      `https://newsdata.io/api/1/latest?apikey=${newsapi}&q=kolkata`,
    ).then((res) => res.json());

    await client.set(cacheKey, JSON.stringify(news), {
      EX: 60 * 60 * 24,
    });

    console.log("Fetched from API and cached");
    res.json(news);
  } catch (err) {
    console.log(`[NEWS API ERROR]`, err);
  }
  next()
}

module.exports = { getAllNews };
