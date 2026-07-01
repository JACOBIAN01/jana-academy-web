const User = require("../Schema/userSchema");

async function syncUser(req, res) {
  try {
    const { firebaseUid, name, email, photoURL } = req.body;

    if (!firebaseUid || !email) {
      return res.status(400).json({
        message: "firebaseUid and email are required",
      });
    }

    let user = await User.findOne({ firebaseUid });

    if (!user) {
      user = await User.create({
        firebaseUid,
        name,
        email,
        photoURL,
        role: "User",
      });
    }

    return res.status(200).json({
      message: "User synced successfully",
      user,
      role: user.role,
    });
  } catch (error) {
    console.log("Sync User Error:", error);
    return res.status(500).json({
      message: "Internal server error",
    });
  }
}

module.exports = { syncUser };