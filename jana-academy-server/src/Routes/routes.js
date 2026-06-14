const express = require("express");
const { getAllNews } = require("../Controllers/controller");
const router = express.Router();

router.get("/", getAllNews);

module.exports = router;