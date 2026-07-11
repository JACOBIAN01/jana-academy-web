const express = require("express");
const cors = require("cors");
require("dotenv").config();

const router = require("./Routes/routes");
const connectDB = require("./db/index");

const app = express();
const PORT = process.env.PORT || 8000;

app.use(cors());
app.use(express.json({ limit: "15mb" }));
app.use(express.urlencoded({ limit: "15mb", extended: true }));

app.use("/api/v1", router);

async function startServer() {
  await connectDB();

  app.listen(PORT, () => {
    console.log(`Server Running on PORT ${PORT}`);
  });
}

startServer();