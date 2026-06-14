const express = require("express");
const cors = require("cors");
require("dotenv").config();
const router = require("./Routes/routes");

const app = express();
const PORT = process.env.PORT || 8000;

app.use(cors());
app.use(express.json());

app.use("/api/v1/news", router);


app.listen(PORT, () => {
  console.log(`Server Running on PORT ${PORT}`);
});
