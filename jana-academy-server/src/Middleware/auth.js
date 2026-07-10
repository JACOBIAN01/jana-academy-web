const { verifyFirebaseIdToken } = require("../Utils/authUtils");
const User = require("../Schema/userSchema");

async function verifyFirebaseToken(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Missing or invalid authorization header",
      });
    }

    const token = authHeader.split(" ")[1];
    const verified = await verifyFirebaseIdToken(token);

    // Fetch user from database to check status and load role
    const user = await User.findOne({ firebaseUid: verified.sub });
    if (user) {
      if (user.status === "Banned") {
        return res.status(403).json({
          message: "Your account has been banned. Please contact support.",
        });
      }
      req.mongoUser = user;
    }

    req.user = verified;
    next();
  } catch (error) {
    console.error("Firebase ID Token verification failed:", error);
    return res.status(401).json({
      message: "Unauthorized",
      error: error.message,
    });
  }
}

function authorizeRoles(...roles) {
  return (req, res, next) => {
    if (!req.mongoUser) {
      return res.status(401).json({ message: "Unauthorized: User not registered in database" });
    }
    if (!roles.includes(req.mongoUser.role)) {
      return res.status(403).json({ message: "Forbidden: Access is denied" });
    }
    next();
  };
}

module.exports = {
  verifyFirebaseToken,
  authorizeRoles,
};
