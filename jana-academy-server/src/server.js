const express = require("express");
const cors = require("cors");
require("dotenv").config();
const router = require("./Routes/routes");
const connectDB = require("./db/index");

connectDB();

const app = express();
const PORT = process.env.PORT || 8000;

app.use(cors());
app.use(express.json());

app.use("/api/v1", router);


app.listen(PORT, () => {
  console.log(`Server Running on PORT ${PORT}`);
});
