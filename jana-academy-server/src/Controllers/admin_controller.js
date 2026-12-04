const User = require("../Schema/userSchema");
const Gallery = require("../Schema/gallerySchema");
const Feedback = require("../Schema/feedbackSchema");
const { readLimit, readPage } = require("../Utils/pagination");

const PRIVILEGED_ROLES = ["Admin", "Super_Admin"];
const ROLES = ["Super_Admin", "Admin", "Quiz_Master", "User"];
const STATUSES = ["Active", "Banned"];
const DEFAULT_USERS_PAGE_SIZE = 25;
const MAX_USERS_PAGE_SIZE = 100;
const MAX_SEARCH_LENGTH = 100;
// What the user directory shows; profile details stay private.
const DIRECTORY_FIELDS = "name email role status photoURL points";

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** A user as the directory shows them, without private profile details. */
function toDirectoryEntry(user) {
  const entry = { _id: user._id };
  for (const field of DIRECTORY_FIELDS.split(" ")) entry[field] = user[field];
  return entry;
}

async function getDashboardStats(req, res) {
  try {
    const [totalUsers, totalAdmins, totalBanned, totalGallery, totalFeedback] =
      await Promise.all([
        User.countDocuments(),
        User.countDocuments({ role: { $in: PRIVILEGED_ROLES } }),
        User.countDocuments({ status: "Banned" }),
        Gallery.countDocuments(),
        Feedback.countDocuments(),
      ]);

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

/**
 * One page of the user directory, highest points first.
 * Query: `page`, `limit`, `search` (name or email), `role`, `status`.
 */
async function getAllUsers(req, res) {
  try {
    const { search, role, status } = req.query;
    const filter = {};
    if (typeof search === "string" && search.trim()) {
      const pattern = new RegExp(escapeRegExp(search.trim().slice(0, MAX_SEARCH_LENGTH)), "i");
      filter.$or = [{ name: pattern }, { email: pattern }];
    }
    if (role !== undefined && role !== "all") {
      if (!ROLES.includes(role)) return res.status(400).json({ message: "Invalid role filter" });
      filter.role = role;
    }
    if (status !== undefined && status !== "all") {
      if (!STATUSES.includes(status)) return res.status(400).json({ message: "Invalid status filter" });
      filter.status = status;
    }

    const pageSize = readLimit(req.query.limit, {
      fallback: DEFAULT_USERS_PAGE_SIZE,
      max: MAX_USERS_PAGE_SIZE,
    });
    const total = await User.countDocuments(filter);
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const page = Math.min(readPage(req.query.page), totalPages);

    const users = await User.find(filter)
      .select(DIRECTORY_FIELDS)
      .sort({ points: -1, name: 1, _id: 1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .lean();

    return res.status(200).json({ users, total, page, pageSize, totalPages });
  } catch (error) {
    console.error("Get All Users Error:", error);
    return res.status(500).json({ message: "Failed to fetch user directory" });
  }
}

async function updateUserRole(req, res) {
  try {
    const { id } = req.params;
    const { role } = req.body || {};

    if (!ROLES.includes(role)) {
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
      user: toDirectoryEntry(targetUser),
    });
  } catch (error) {
    console.error("Update User Role Error:", error);
    return res.status(500).json({ message: "Failed to update user role" });
  }
}

async function updateUserStatus(req, res) {
  try {
    const { id } = req.params;
    const { status } = req.body || {};

    if (!STATUSES.includes(status)) {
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
      user: toDirectoryEntry(targetUser),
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
