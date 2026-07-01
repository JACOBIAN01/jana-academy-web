const express = require("express");
const { getAllNews } = require("../Controllers/news_controller");
const { syncUser } = require("../Controllers/role_controller");
const router = express.Router();

router.get("/news", getAllNews);
router.post("/users/sync", syncUser);


module.exports = router;