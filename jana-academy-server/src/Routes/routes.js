const express = require("express");
const { getAllNews } = require("../Controllers/news_controller");
const { syncUser, updateProfile } = require("../Controllers/role_controller");
const { verifyFirebaseToken, authorizeRoles } = require("../Middleware/auth");
const {
  getActiveSession,
  createSession,
  startSession,
  endSession,
  getAllSessions,
  getSessionDetails,
  deleteSession,
} = require("../Controllers/session_controller");
const {
  getGalleryItems,
  createGalleryItem,
  updateGalleryItem,
  deleteGalleryItem,
} = require("../Controllers/gallery_controller");
const {
  getSpecialItem,
  updateSpecialItem,
  deleteSpecialItem,
} = require("../Controllers/special_controller");
const {
  getUpcomingEvent,
  updateUpcomingEvent,
  deleteUpcomingEvent,
} = require("../Controllers/upcoming_controller");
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
const {
  getYearlyResults,
  createYearlyResult,
  updateYearlyResult,
  deleteYearlyResult,
  getJaqplResults,
  createJaqplResult,
  updateJaqplResult,
  deleteJaqplResult,
} = require("../Controllers/results_controller");
const {
  recordHit,
  recordVital,
  getAnalyticsStats,
} = require("../Controllers/analytics_controller");

const router = express.Router();

// News
router.get("/news", getAllNews);

// Auth / User Sync
router.post("/users/sync", verifyFirebaseToken, syncUser);
router.put("/users/profile", verifyFirebaseToken, updateProfile);

// Analytics
router.post("/analytics/hit", recordHit);
router.post("/analytics/vital", recordVital);
router.get(
  "/analytics/stats",
  verifyFirebaseToken,
  authorizeRoles("Super_Admin"),
  getAnalyticsStats
);

// Gallery
router.get("/gallery", verifyFirebaseToken, getGalleryItems);
router.post(
  "/gallery",
  verifyFirebaseToken,
  authorizeRoles("Admin", "Super_Admin"),
  createGalleryItem
);
router.put(
  "/gallery/:id",
  verifyFirebaseToken,
  authorizeRoles("Admin", "Super_Admin"),
  updateGalleryItem
);
router.delete(
  "/gallery/:id",
  verifyFirebaseToken,
  authorizeRoles("Admin", "Super_Admin"),
  deleteGalleryItem
);

// Special Day Banner
router.get("/special", verifyFirebaseToken, getSpecialItem);
router.post(
  "/special",
  verifyFirebaseToken,
  authorizeRoles("Admin", "Super_Admin"),
  updateSpecialItem
);
router.delete(
  "/special",
  verifyFirebaseToken,
  authorizeRoles("Admin", "Super_Admin"),
  deleteSpecialItem
);

// Upcoming Event Banner
router.get("/upcoming", verifyFirebaseToken, getUpcomingEvent);
router.post(
  "/upcoming",
  verifyFirebaseToken,
  authorizeRoles("Admin", "Super_Admin"),
  updateUpcomingEvent
);
router.delete(
  "/upcoming",
  verifyFirebaseToken,
  authorizeRoles("Admin", "Super_Admin"),
  deleteUpcomingEvent
);

// Daily Quiz (Test Your Knowledge)
router.get("/question/active", verifyFirebaseToken, getActiveQuestion);
router.post(
  "/question",
  verifyFirebaseToken,
  authorizeRoles("Admin", "Super_Admin", "Quiz_Master"),
  createQuestion
);
router.post("/question/answers", verifyFirebaseToken, submitAnswer);

// Feedback
router.post("/feedback", verifyFirebaseToken, submitFeedback);

// Dynamic Quiz Results
router.get("/results/yearly", verifyFirebaseToken, getYearlyResults);
router.post(
  "/results/yearly",
  verifyFirebaseToken,
  authorizeRoles("Admin", "Super_Admin"),
  createYearlyResult
);
router.patch(
  "/results/yearly/:id",
  verifyFirebaseToken,
  authorizeRoles("Admin", "Super_Admin"),
  updateYearlyResult
);
router.delete(
  "/results/yearly/:id",
  verifyFirebaseToken,
  authorizeRoles("Admin", "Super_Admin"),
  deleteYearlyResult
);

router.get("/results/jaqpl", verifyFirebaseToken, getJaqplResults);
router.post(
  "/results/jaqpl",
  verifyFirebaseToken,
  authorizeRoles("Admin", "Super_Admin"),
  createJaqplResult
);
router.patch(
  "/results/jaqpl/:id",
  verifyFirebaseToken,
  authorizeRoles("Admin", "Super_Admin"),
  updateJaqplResult
);
router.delete(
  "/results/jaqpl/:id",
  verifyFirebaseToken,
  authorizeRoles("Admin", "Super_Admin"),
  deleteJaqplResult
);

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
  authorizeRoles("Admin", "Super_Admin", "Quiz_Master"),
  getAnswersForGrading
);
router.patch(
  "/admin/answers/:id/grade",
  verifyFirebaseToken,
  authorizeRoles("Admin", "Super_Admin", "Quiz_Master"),
  gradeAnswer
);
// Quiz Arena Sessions
router.get("/sessions", verifyFirebaseToken, getAllSessions);
router.get("/sessions/active", verifyFirebaseToken, getActiveSession);
router.get("/sessions/:id", verifyFirebaseToken, getSessionDetails);
router.post(
  "/sessions",
  verifyFirebaseToken,
  authorizeRoles("Admin", "Super_Admin", "Quiz_Master"),
  createSession
);
router.post(
  "/sessions/:id/start",
  verifyFirebaseToken,
  authorizeRoles("Admin", "Super_Admin", "Quiz_Master"),
  startSession
);
router.post(
  "/sessions/:id/end",
  verifyFirebaseToken,
  authorizeRoles("Admin", "Super_Admin", "Quiz_Master"),
  endSession
);
router.post(
  "/sessions/:sessionId/question",
  verifyFirebaseToken,
  authorizeRoles("Admin", "Super_Admin", "Quiz_Master"),
  createQuestion
);
router.delete(
  "/sessions/:id",
  verifyFirebaseToken,
  authorizeRoles("Super_Admin"),
  deleteSession
);

router.get(
  "/admin/feedback",
  verifyFirebaseToken,
  authorizeRoles("Admin", "Super_Admin"),
  getAllFeedback
);

module.exports = router;