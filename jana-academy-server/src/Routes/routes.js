const express = require("express");
const { getAllNews } = require("../Controllers/news_controller");
const { getCurrentUser, syncUser, updateProfile } = require("../Controllers/role_controller");
const {
  verifyFirebaseToken,
  identifyUser,
  authorizeRoles,
  requireDbUser,
} = require("../Middleware/auth");
const { createRateLimiter } = require("../Middleware/rateLimit");
const { rejectInvalidObjectIdParam } = require("../Utils/validate");
const {
  getActiveSession,
  createSession,
  startSession,
  endSession,
  getAllSessions,
  getSessionDetails,
  getSessionLeaderboard,
  deleteSession,
} = require("../Controllers/session_controller");
const {
  getGalleryItems,
  getGalleryImage,
  createGalleryItem,
  updateGalleryItem,
  deleteGalleryItem,
} = require("../Controllers/gallery_controller");
const banners = require("../Controllers/banner_controller");
const {
  getActiveQuestion,
  createQuestion,
  releaseQuestion,
  updateQuestion,
  deleteQuestion,
  moveQuestion,
  openQuestion,
  closeQuestion,
  revealQuestion,
  submitAnswer,
  gradeAnswer,
  gradeAnswers,
  getQuestionImage,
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

// Larger JSON limit for routes that carry base64 images (at most
// MAX_IMAGE_BYTES decoded, about a third more as base64). Applied after the
// auth middlewares so unauthenticated callers cannot push large bodies.
const imageJsonBody = express.json({ limit: "6mb" });

// Public analytics endpoints are unauthenticated, so cap them per client IP.
const analyticsHitLimiter = createRateLimiter({ windowMs: 60 * 1000, max: 120 });
const analyticsVitalLimiter = createRateLimiter({ windowMs: 60 * 1000, max: 60 });
// Home, Gallery and the results are public. One Home visit makes four of
// these reads, so this allows plenty of browsing while stopping scrapers.
const publicReadLimiter = createRateLimiter({ windowMs: 60 * 1000, max: 300 });

// Reject malformed ids with 400 before they reach Mongoose.
router.param("id", rejectInvalidObjectIdParam);
router.param("sessionId", rejectInvalidObjectIdParam);

// News
router.get("/news", getAllNews);

// Auth / User Sync
router.post("/users/sync", verifyFirebaseToken, syncUser);
router.get("/users/me", verifyFirebaseToken, requireDbUser, getCurrentUser);
router.put("/users/profile", verifyFirebaseToken, requireDbUser, updateProfile);

// Analytics
router.post("/analytics/hit", analyticsHitLimiter, recordHit);
router.post("/analytics/vital", analyticsVitalLimiter, recordVital);
router.get(
  "/analytics/stats",
  verifyFirebaseToken,
  authorizeRoles("Super_Admin"),
  getAnalyticsStats
);

// Images are loaded by <img> tags, which cannot send a token, so the image
// URLs are public like any image on a website.
router.get("/gallery/:id/image", getGalleryImage);
router.get("/special/image", banners.special.getBannerImage);
router.get("/upcoming/image", banners.upcoming.getBannerImage);

// Public reads: the gallery, the Home banners and the quiz results are shown
// to visitors who have not signed in. Every change to them needs an admin.

// Gallery
router.get("/gallery", publicReadLimiter, getGalleryItems);
router.post(
  "/gallery",
  verifyFirebaseToken,
  authorizeRoles("Admin", "Super_Admin"),
  imageJsonBody,
  createGalleryItem
);
router.put(
  "/gallery/:id",
  verifyFirebaseToken,
  authorizeRoles("Admin", "Super_Admin"),
  imageJsonBody,
  updateGalleryItem
);
router.delete(
  "/gallery/:id",
  verifyFirebaseToken,
  authorizeRoles("Admin", "Super_Admin"),
  deleteGalleryItem
);

// Special Day Banner
// identifyUser: admins also get who last edited the banner.
router.get("/special", publicReadLimiter, identifyUser, banners.special.getBanner);
router.post(
  "/special",
  verifyFirebaseToken,
  authorizeRoles("Admin", "Super_Admin"),
  imageJsonBody,
  banners.special.updateBanner
);
router.delete(
  "/special",
  verifyFirebaseToken,
  authorizeRoles("Admin", "Super_Admin"),
  banners.special.deleteBanner
);

// Upcoming Event Banner
router.get("/upcoming", publicReadLimiter, identifyUser, banners.upcoming.getBanner);
router.post(
  "/upcoming",
  verifyFirebaseToken,
  authorizeRoles("Admin", "Super_Admin"),
  imageJsonBody,
  banners.upcoming.updateBanner
);
router.delete(
  "/upcoming",
  verifyFirebaseToken,
  authorizeRoles("Admin", "Super_Admin"),
  banners.upcoming.deleteBanner
);

// Live Quiz Arena question (Home's "Test Your Knowledge"). Questions are
// added and run through the /sessions and /questions routes below.
router.get("/question/active", verifyFirebaseToken, requireDbUser, getActiveQuestion);
router.post("/question/answers", verifyFirebaseToken, requireDbUser, submitAnswer);

// Feedback
router.post("/feedback", verifyFirebaseToken, requireDbUser, submitFeedback);

// Dynamic Quiz Results
router.get("/results/yearly", publicReadLimiter, getYearlyResults);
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

router.get("/results/jaqpl", publicReadLimiter, getJaqplResults);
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
router.patch(
  "/admin/answers/:id/grade",
  verifyFirebaseToken,
  authorizeRoles("Admin", "Super_Admin", "Quiz_Master"),
  gradeAnswer
);
// Quiz Arena Sessions
router.get("/sessions", verifyFirebaseToken, requireDbUser, getAllSessions);
router.get("/sessions/active", verifyFirebaseToken, requireDbUser, getActiveSession);
router.get("/sessions/:id", verifyFirebaseToken, requireDbUser, getSessionDetails);
router.get("/sessions/:id/leaderboard", verifyFirebaseToken, requireDbUser, getSessionLeaderboard);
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
// A draft, or `open: true` to ask it at once.
router.post(
  "/sessions/:sessionId/questions",
  verifyFirebaseToken,
  authorizeRoles("Admin", "Super_Admin", "Quiz_Master"),
  imageJsonBody,
  createQuestion
);
// The older route: adds a question and opens it at once.
router.post(
  "/sessions/:sessionId/question",
  verifyFirebaseToken,
  authorizeRoles("Admin", "Super_Admin", "Quiz_Master"),
  releaseQuestion
);
// A question's place in the quiz loop: draft → open → closed → revealed.
for (const [path, handler] of [
  ["/questions/:id/move", moveQuestion],
  ["/questions/:id/open", openQuestion],
  ["/questions/:id/close", closeQuestion],
  ["/questions/:id/reveal", revealQuestion],
  // The same mark for several answers to one question.
  ["/questions/:id/grade", gradeAnswers],
]) {
  router.post(path, verifyFirebaseToken, authorizeRoles("Admin", "Super_Admin", "Quiz_Master"), handler);
}
router.patch(
  "/questions/:id",
  verifyFirebaseToken,
  authorizeRoles("Admin", "Super_Admin", "Quiz_Master"),
  imageJsonBody,
  updateQuestion
);
// A question's picture; see getQuestionImage for who can load it.
router.get("/questions/:id/image", publicReadLimiter, getQuestionImage);
router.delete(
  "/questions/:id",
  verifyFirebaseToken,
  authorizeRoles("Admin", "Super_Admin", "Quiz_Master"),
  deleteQuestion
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