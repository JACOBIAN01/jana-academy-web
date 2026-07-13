const User = require("../Schema/userSchema");

async function syncUser(req, res) {
  try {
    // req.user is populated by the verifyFirebaseToken middleware
    const firebaseUid = req.user.sub;
    const email = req.user.email;
    const name = req.user.name || req.body.name || "";
    const photoURL = req.user.picture || req.body.photoURL || "";

    if (!firebaseUid || !email) {
      return res.status(400).json({
        message: "Authentication token missing UID or email",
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
    } else {
      if (user.status === "Banned") {
        return res.status(403).json({
          message: "Your account has been banned. Please contact support.",
        });
      }
      // Update fields if changed
      let changed = false;
      if (name && user.name !== name) {
        user.name = name;
        changed = true;
      }
      if (email && user.email !== email) {
        user.email = email;
        changed = true;
      }
      if (photoURL && user.photoURL !== photoURL) {
        user.photoURL = photoURL;
        changed = true;
      }
      if (changed) {
        await user.save();
      }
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
    const firebaseUid = req.user.sub;
    const { phoneNumber, bio, city, dateOfBirth, occupation, education } = req.body;

    let user = await User.findOne({ firebaseUid });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.status === "Banned") {
      return res.status(403).json({ message: "Your account is banned" });
    }

    if (phoneNumber !== undefined) user.phoneNumber = phoneNumber;
    if (bio !== undefined) user.bio = bio;
    if (city !== undefined) user.city = city;
    if (dateOfBirth !== undefined) user.dateOfBirth = dateOfBirth;
    if (occupation !== undefined) user.occupation = occupation;
    if (education !== undefined) user.education = education;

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

module.exports = { syncUser, updateProfile };