const User = require("../Schema/userSchema");
const Gallery = require("../Schema/gallerySchema");
const Feedback = require("../Schema/feedbackSchema");

const PRIVILEGED_ROLES = ["Admin", "Super_Admin"];

async function getDashboardStats(req, res) {
  try {
    const totalUsers = await User.countDocuments();
    const totalAdmins = await User.countDocuments({
      role: { $in: ["Admin", "Super_Admin"] },
    });
    const totalBanned = await User.countDocuments({ status: "Banned" });
    const totalGallery = await Gallery.countDocuments();
    const totalFeedback = await Feedback.countDocuments();

    return res.status(200).json({
      totalUsers,
      totalAdmins,
      totalBanned,
      totalGallery,
      totalFeedback,
    });
  } catch (error) {
    console.error("Get Dashboard Stats Error:", error);
    return res.status(500).json({ message: "Failed to fetch dashboard stats" });
  }
}

async function getAllUsers(req, res) {
  try {
    const users = await User.find().sort({ points: -1, name: 1 });
    return res.status(200).json(users);
  } catch (error) {
    console.error("Get All Users Error:", error);
    return res.status(500).json({ message: "Failed to fetch user directory" });
  }
}

async function updateUserRole(req, res) {
  try {
    const { id } = req.params;
    const { role } = req.body;

    if (!role || !["Super_Admin", "Admin", "Quiz_Master", "User"].includes(role)) {
      return res.status(400).json({ message: "Invalid role value" });
    }

    const targetUser = await User.findById(id);
    if (!targetUser) {
      return res.status(404).json({ message: "User not found" });
    }

    // Role hierarchy checking for regular Admins:
    // 1. They cannot change the role of an Admin or Super_Admin account.
    // 2. They cannot grant Admin or Super_Admin; only a Super_Admin can.
    if (req.mongoUser.role === "Admin") {
      if (PRIVILEGED_ROLES.includes(targetUser.role)) {
        return res
          .status(403)
          .json({ message: "Forbidden: Admins cannot modify other Admin/Super_Admin accounts" });
      }
      if (PRIVILEGED_ROLES.includes(role)) {
        return res
          .status(403)
          .json({ message: "Forbidden: Only a Super Admin can grant Admin or Super Admin roles" });
      }
    }

    // 2. Prevent Super_Admin from demoting themselves unless another Super_Admin is available
    if (targetUser._id.toString() === req.mongoUser._id.toString()) {
      if (role !== "Super_Admin") {
        const countSuper = await User.countDocuments({ role: "Super_Admin" });
        if (countSuper <= 1) {
          return res
            .status(400)
            .json({ message: "Forbidden: You are the last Super Admin. Promote another user first" });
        }
      }
    }

    targetUser.role = role;
    await targetUser.save();

    return res.status(200).json({
      message: "User role updated successfully",
      user: targetUser,
    });
  } catch (error) {
    console.error("Update User Role Error:", error);
    return res.status(500).json({ message: "Failed to update user role" });
  }
}

async function updateUserStatus(req, res) {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status || !["Active", "Banned"].includes(status)) {
      return res.status(400).json({ message: "Invalid status value" });
    }

    const targetUser = await User.findById(id);
    if (!targetUser) {
      return res.status(404).json({ message: "User not found" });
    }

    // Status hierarchy checking:
    // 1. Regular Admins cannot ban other Admin/Super_Admin accounts
    if (req.mongoUser.role === "Admin") {
      if (PRIVILEGED_ROLES.includes(targetUser.role)) {
        return res
          .status(403)
          .json({ message: "Forbidden: Admins cannot modify or ban other Admin/Super_Admin accounts" });
      }
    }

    // 2. Prevent self-banning
    if (targetUser._id.toString() === req.mongoUser._id.toString()) {
      return res.status(400).json({ message: "Forbidden: You cannot ban yourself" });
    }

    targetUser.status = status;
    await targetUser.save();

    return res.status(200).json({
      message: `User status changed to ${status}`,
      user: targetUser,
    });
  } catch (error) {
    console.error("Update User Status Error:", error);
    return res.status(500).json({ message: "Failed to update user status" });
  }
}

module.exports = {
  getDashboardStats,
  getAllUsers,
  updateUserRole,
  updateUserStatus,
};
