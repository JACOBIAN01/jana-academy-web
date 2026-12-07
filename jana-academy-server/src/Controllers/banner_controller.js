const Special = require("../Schema/specialSchema");
const Upcoming = require("../Schema/upcomingSchema");
const { readText } = require("../Utils/validate");
const { readImage, imagePath, sendStoredImage } = require("../Utils/images");

const MAX_BANNER_TEXT_LENGTH = 1000;
const ADMIN_ROLES = ["Admin", "Super_Admin"];
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Reads the banner's last day from a request body: "YYYY-MM-DD", or null or ""
 * to show it until it is changed. Returns `{ value }` (undefined when not sent,
 * to keep the current date) or `{ error }`.
 *
 * The academy is in West Bengal, so the day ends at midnight India time.
 */
function readShowUntil(value) {
  if (value === undefined) return { value: undefined };
  if (value === null || value === "") return { value: null };
  const match = typeof value === "string" ? DATE_PATTERN.exec(value) : null;
  const [year, month, day] = match ? match.slice(1).map(Number) : [];
  // Rejects dates like 2026-02-30, which Date would roll into March.
  const calendar = match ? new Date(Date.UTC(year, month - 1, day)) : null;
  if (!calendar || calendar.getUTCMonth() !== month - 1 || year < 2000 || year > 2100) {
    return { error: "Show until must be a date (YYYY-MM-DD)" };
  }
  return { value: new Date(`${value}T23:59:59.999+05:30`) };
}

/** True once the banner's last day is over. */
const isOver = (banner, now = Date.now()) => !!banner?.showUntil && banner.showUntil.getTime() < now;

/**
 * Home page banners ("Today's Special", "Upcoming Event"): one document each,
 * with an image and a line of text. Both work the same way.
 *
 * @param {import("mongoose").Model<any>} Model
 * @param {{ path: string, label: string }} options `path` is the route, e.g. "/special"
 */
function createBannerController(Model, { path, label }) {
  const latest = () => Model.findOne().sort({ updatedAt: -1 });

  /** The banner as clients see it: no image data, just where to load it. */
  const toResponse = (banner) => {
    const plain = banner.toObject();
    delete plain.imageUrl;
    return { ...plain, imagePath: imagePath(`${path}/image`, banner) };
  };

  /**
   * Public. Who last edited the banner goes to admins only (signed in through
   * identifyUser); visitors don't get the editor's name or id. Once its last
   * day is over, visitors get null (Home shows its default banner) while
   * admins still get it, to see that it needs replacing.
   */
  async function getBanner(req, res) {
    try {
      const showEditor = ADMIN_ROLES.includes(req.mongoUser?.role);
      const query = latest().select(showEditor ? "-imageUrl" : "-imageUrl -updatedBy");
      if (showEditor) query.populate("updatedBy", "name");
      const banner = await query;
      const shown = banner && (showEditor || !isOver(banner)) ? banner : null;
      return res.status(200).json(shown ? toResponse(shown) : null);
    } catch (error) {
      console.error(`Get ${label} Error:`, error);
      return res.status(500).json({ message: `Failed to fetch ${label}` });
    }
  }

  async function getBannerImage(req, res) {
    try {
      const banner = await latest().select("imageUrl updatedAt").lean();
      return sendStoredImage(req, res, banner);
    } catch (error) {
      console.error(`Get ${label} Image Error:`, error);
      return res.status(500).json({ message: "Failed to fetch image" });
    }
  }

  /** `imageUrl` may be left out to keep the current image. */
  async function updateBanner(req, res) {
    try {
      const body = req.body || {};
      const text = readText(body.text, {
        field: "Text",
        max: MAX_BANNER_TEXT_LENGTH,
        required: true,
      });
      if (text.error) {
        return res.status(400).json({ message: text.error });
      }
      const showUntil = readShowUntil(body.showUntil);
      if (showUntil.error) {
        return res.status(400).json({ message: showUntil.error });
      }

      let banner = await latest();
      const image = readImage(body.imageUrl, { required: !banner });
      if (image.error) {
        return res.status(400).json({ message: image.error });
      }

      if (banner) {
        if (image.value !== undefined) banner.imageUrl = image.value;
        banner.text = text.value;
        if (showUntil.value !== undefined) banner.showUntil = showUntil.value;
        banner.updatedBy = req.mongoUser._id;
        await banner.save();
      } else {
        banner = await Model.create({
          imageUrl: image.value,
          text: text.value,
          showUntil: showUntil.value ?? null,
          updatedBy: req.mongoUser._id,
        });
      }
      await banner.populate("updatedBy", "name");

      return res.status(200).json({
        message: `${label} updated successfully`,
        item: toResponse(banner),
      });
    } catch (error) {
      console.error(`Update ${label} Error:`, error);
      return res.status(500).json({ message: `Failed to update ${label}` });
    }
  }

  async function deleteBanner(req, res) {
    try {
      await Model.deleteMany({});
      return res.status(200).json({ message: `${label} reset successfully` });
    } catch (error) {
      console.error(`Delete ${label} Error:`, error);
      return res.status(500).json({ message: `Failed to reset ${label}` });
    }
  }

  return { getBanner, getBannerImage, updateBanner, deleteBanner };
}

module.exports = {
  readShowUntil,
  special: createBannerController(Special, { path: "/special", label: "Today's Special" }),
  upcoming: createBannerController(Upcoming, { path: "/upcoming", label: "Upcoming Event" }),
};
