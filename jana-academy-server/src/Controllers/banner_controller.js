const Special = require("../Schema/specialSchema");
const Upcoming = require("../Schema/upcomingSchema");
const { readText } = require("../Utils/validate");
const { readImage, imagePath, sendStoredImage } = require("../Utils/images");

const MAX_BANNER_TEXT_LENGTH = 1000;
const ADMIN_ROLES = ["Admin", "Super_Admin"];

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
   * identifyUser); visitors don't get the editor's name or id.
   */
  async function getBanner(req, res) {
    try {
      const showEditor = ADMIN_ROLES.includes(req.mongoUser?.role);
      const query = latest().select(showEditor ? "-imageUrl" : "-imageUrl -updatedBy");
      if (showEditor) query.populate("updatedBy", "name");
      const banner = await query;
      return res.status(200).json(banner ? toResponse(banner) : null);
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

      let banner = await latest();
      const image = readImage(body.imageUrl, { required: !banner });
      if (image.error) {
        return res.status(400).json({ message: image.error });
      }

      if (banner) {
        if (image.value !== undefined) banner.imageUrl = image.value;
        banner.text = text.value;
        banner.updatedBy = req.mongoUser._id;
        await banner.save();
      } else {
        banner = await Model.create({
          imageUrl: image.value,
          text: text.value,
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
  special: createBannerController(Special, { path: "/special", label: "Today's Special" }),
  upcoming: createBannerController(Upcoming, { path: "/upcoming", label: "Upcoming Event" }),
};
