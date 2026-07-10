const express = require("express");
const { getAllNews } = require("../Controllers/news_controller");
const { syncUser } = require("../Controllers/role_controller");
const { verifyFirebaseToken, authorizeRoles } = require("../Middleware/auth");
const {
  getGalleryItems,
  createGalleryItem,
} = require("../Controllers/gallery_controller");
const {
  getSpecialItem,
  updateSpecialItem,
} = require("../Controllers/special_controller");
const {
  getActiveQuestion,
  createQuestion,
  submitAnswer,
  getAnswersForGrading,
  gradeAnswer,
} = require("../Controllers/quiz_controller");
const {
  submitFeedback,
  getAllFeedback,
} = require("../Controllers/feedback_controller");
const {
  getDashboardStats,
  getAllUsers,
  updateUserRole,
  updateUserStatus,
} = require("../Controllers/admin_controller");

const router = express.Router();

// News
router.get("/news", getAllNews);

// Auth / User Sync
router.post("/users/sync", verifyFirebaseToken, syncUser);

// Gallery
router.get("/gallery", verifyFirebaseToken, getGalleryItems);
router.post(
  "/gallery",
  verifyFirebaseToken,
  authorizeRoles("Admin", "Super_Admin"),
  createGalleryItem
);

// Special Day Banner
router.get("/special", verifyFirebaseToken, getSpecialItem);
router.post(
  "/special",
  verifyFirebaseToken,
  authorizeRoles("Admin", "Super_Admin"),
  updateSpecialItem
);

// Daily Quiz (Test Your Knowledge)
router.get("/question/active", verifyFirebaseToken, getActiveQuestion);
router.post(
  "/question",
  verifyFirebaseToken,
  authorizeRoles("Admin", "Super_Admin"),
  createQuestion
);
router.post("/question/answers", verifyFirebaseToken, submitAnswer);

// Feedback
router.post("/feedback", verifyFirebaseToken, submitFeedback);

// Administrative Controls
router.get(
  "/admin/stats",
  verifyFirebaseToken,
  authorizeRoles("Admin", "Super_Admin"),
  getDashboardStats
);
router.get(
  "/admin/users",
  verifyFirebaseToken,
  authorizeRoles("Admin", "Super_Admin"),
  getAllUsers
);
router.patch(
  "/admin/users/:id/role",
  verifyFirebaseToken,
  authorizeRoles("Admin", "Super_Admin"),
  updateUserRole
);
router.patch(
  "/admin/users/:id/status",
  verifyFirebaseToken,
  authorizeRoles("Admin", "Super_Admin"),
  updateUserStatus
);
router.get(
  "/admin/questions/answers",
  verifyFirebaseToken,
  authorizeRoles("Admin", "Super_Admin"),
  getAnswersForGrading
);
router.patch(
  "/admin/answers/:id/grade",
  verifyFirebaseToken,
  authorizeRoles("Admin", "Super_Admin"),
  gradeAnswer
);
router.get(
  "/admin/feedback",
  verifyFirebaseToken,
  authorizeRoles("Admin", "Super_Admin"),
  getAllFeedback
);

module.exports = router;