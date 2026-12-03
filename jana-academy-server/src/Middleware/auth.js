const { verifyFirebaseIdToken } = require("../Utils/authUtils");
const User = require("../Schema/userSchema");

async function verifyFirebaseToken(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      message: "Missing or invalid authorization header",
    });
  }

  let verified;
  try {
    const token = authHeader.split(" ")[1];
    verified = await verifyFirebaseIdToken(token);
  } catch (error) {
    // Log the reason server-side only; the client just needs to know it failed.
    console.warn("Firebase ID token verification failed:", error.message);
    return res.status(401).json({ message: "Unauthorized" });
  }

  try {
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
  } catch (error) {
    // A database failure is a server error, not an authentication failure.
    return next(error);
  }

  req.user = verified;
  next();
}

/**
 * Requires that the authenticated Firebase user also has a database record
 * (created by POST /users/sync). Use on routes that read `req.mongoUser`.
 */
function requireDbUser(req, res, next) {
  if (!req.mongoUser) {
    return res.status(401).json({
      message: "Your account is not set up yet. Please sign out and sign in again.",
    });
  }
  next();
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
  requireDbUser,
  authorizeRoles,
};
