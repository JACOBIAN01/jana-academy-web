const User = require("../Schema/userSchema");
const { readText } = require("../Utils/validate");

// Max lengths for user-editable profile fields.
const PROFILE_FIELDS = {
  phoneNumber: 20,
  bio: 500,
  city: 100,
  dateOfBirth: 10, // YYYY-MM-DD from <input type="date">, or "" to clear
  occupation: 100,
  education: 200,
};

/**
 * The signed-in user's current record. The client calls it to refresh the
 * Navbar points and role without re-running the sync.
 */
async function getCurrentUser(req, res) {
  const user = req.mongoUser; // loaded by verifyFirebaseToken, required by requireDbUser
  return res.status(200).json({ user, role: user.role });
}

async function syncUser(req, res) {
  try {
    // req.user is populated by the verifyFirebaseToken middleware
    const body = req.body || {};
    const firebaseUid = req.user.sub;
    const email = req.user.email;
    // Prefer the verified token claims; fall back to the client-supplied values.
    const name =
      req.user.name || (typeof body.name === "string" ? body.name.trim().slice(0, 100) : "");
    const photoURL =
      req.user.picture ||
      (typeof body.photoURL === "string" && /^https?:\/\//i.test(body.photoURL)
        ? body.photoURL.slice(0, 2048)
        : "");

    if (!firebaseUid || !email) {
      return res.status(400).json({
        message: "Authentication token missing UID or email",
      });
    }

    const changes = { email };
    if (name) changes.name = name;
    if (photoURL) changes.photoURL = photoURL;

    // Atomic upsert, so two concurrent first sign-ins cannot both try to
    // create the user and collide on the unique firebaseUid index.
    const upsert = () =>
      User.findOneAndUpdate(
        { firebaseUid },
        { $set: changes },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );

    let user;
    try {
      user = await upsert();
    } catch (error) {
      if (error.code !== 11000) throw error;
      // Lost the insert race: the document exists now, so a retry just updates it.
      user = await upsert();
    }

    if (user.status === "Banned") {
      return res.status(403).json({
        message: "Your account has been banned. Please contact support.",
      });
    }

    return res.status(200).json({
      message: "User synced successfully",
      user,
      role: user.role,
      points: user.points || 0,
      status: user.status || "Active",
    });
  } catch (error) {
    console.log("Sync User Error:", error);
    return res.status(500).json({
      message: "Internal server error",
    });
  }
}

async function updateProfile(req, res) {
  try {
    const body = req.body || {};
    const user = req.mongoUser;

    const updates = {};
    for (const [field, max] of Object.entries(PROFILE_FIELDS)) {
      const result = readText(body[field], { field, max });
      if (result.error) {
        return res.status(400).json({ message: result.error });
      }
      if (result.value !== undefined) {
        updates[field] = result.value;
      }
    }

    if (updates.dateOfBirth && !/^\d{4}-\d{2}-\d{2}$/.test(updates.dateOfBirth)) {
      return res.status(400).json({ message: "dateOfBirth must be in YYYY-MM-DD format" });
    }

    Object.assign(user, updates);
    await user.save();

    return res.status(200).json({
      message: "Profile updated successfully",
      user,
      role: user.role,
    });
  } catch (error) {
    console.log("Update Profile Error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}

module.exports = { getCurrentUser, syncUser, updateProfile };
