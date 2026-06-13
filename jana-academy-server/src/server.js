const express = require("express");
const cors = require("cors");
const {createClient} = require("redis");
require("dotenv").config();

const newsapi = process.env.NEWS_API;
const app = express();
const PORT = 8000;

app.use(cors());

const client = createClient({
    username: process.env.REDIS_USERNAME,
    password: process.env.REDIS_PASSWORD,
    socket: {
        host: process.env.REDIS_HOST,
        port: process.env.REDIS_PORT
    }
});

client.on('error', err => console.log('Redis Client Error', err));

await client.connect();

app.get("/api/v1/news", async (req, res) => {
  const news = await fetch(
    `https://newsdata.io/api/1/latest?apikey=${newsapi}&q=kolkata`,
  ).then((res) => res.json());
  res.json(news);
});





app.listen(PORT, () => {
  console.log(`Server Running on PORT ${PORT}`);
});
