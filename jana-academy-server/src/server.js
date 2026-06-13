const express = require("express");
const cors = require("cors");
const { createClient } = require("redis");
require("dotenv").config();

const newsapi = process.env.NEWS_API;
const app = express();
const PORT = process.env.PORT || 8000;
//const PORT = 8000 || process.env.PORT;

console.log(newsapi);
app.use(cors());

const client = createClient({
  username: process.env.REDIS_USERNAME,
  password: process.env.REDIS_PASSWORD,
  socket: {
    host: process.env.REDIS_HOST,
    port: process.env.REDIS_PORT,
  },
});

client.on("error", (err) => console.log("Redis Client Error", err));

async function connectRedis() {
  await client.connect();
}
connectRedis();

app.get("/api/v1/news", async (req, res) => {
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
});

app.listen(PORT, () => {
  console.log(`Server Running on PORT ${PORT}`);
});
