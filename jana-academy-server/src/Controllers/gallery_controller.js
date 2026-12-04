const Gallery = require("../Schema/gallerySchema");
const { readText } = require("../Utils/validate");
const { readImage, imagePath, sendStoredImage } = require("../Utils/images");
const { readLimit, readCursor, toCursorPage } = require("../Utils/pagination");

const MAX_BIO_LENGTH = 1000;
const DEFAULT_PAGE_SIZE = 24;
const MAX_PAGE_SIZE = 60;
// Only what the gallery cards show about the uploader.
const UPLOADER_FIELDS = "name photoURL";

/** A gallery item as clients see it: no image data, just where to load it. */
function toGalleryResponse(item) {
  const plain = typeof item.toObject === "function" ? item.toObject() : { ...item };
  delete plain.imageUrl;
  return {
    ...plain,
    imagePath: imagePath(`/gallery/${item._id}/image`, item),
  };
}

/**
 * Newest first, one page at a time. `?before=<id>` continues after the last
 * item already shown; the response's `nextCursor` is null on the last page.
 */
async function getGalleryItems(req, res) {
  try {
    const limit = readLimit(req.query.limit, { fallback: DEFAULT_PAGE_SIZE, max: MAX_PAGE_SIZE });
    const before = readCursor(req.query.before);
    if (before.error) {
      return res.status(400).json({ message: before.error });
    }

    const rows = await Gallery.find(before.value ? { _id: { $lt: before.value } } : {})
      .select("-imageUrl")
      .populate("uploadedBy", UPLOADER_FIELDS)
      .sort({ _id: -1 })
      .limit(limit + 1)
      .lean();

    const page = toCursorPage(rows, limit);
    return res.status(200).json({
      items: page.items.map(toGalleryResponse),
      nextCursor: page.nextCursor,
    });
  } catch (error) {
    console.error("Get Gallery Items Error:", error);
    return res.status(500).json({ message: "Failed to fetch gallery items" });
  }
}

async function getGalleryImage(req, res) {
  try {
    const item = await Gallery.findById(req.params.id).select("imageUrl updatedAt").lean();
    return sendStoredImage(req, res, item);
  } catch (error) {
    console.error("Get Gallery Image Error:", error);
    return res.status(500).json({ message: "Failed to fetch image" });
  }
}

function readBio(body) {
  return readText((body || {}).bio, { field: "Caption", max: MAX_BIO_LENGTH, required: true });
}

async function createGalleryItem(req, res) {
  try {
    const bio = readBio(req.body);
    if (bio.error) {
      return res.status(400).json({ message: bio.error });
    }
    const image = readImage((req.body || {}).imageUrl);
    if (image.error) {
      return res.status(400).json({ message: image.error });
    }

    const item = await Gallery.create({
      imageUrl: image.value,
      bio: bio.value,
      uploadedBy: req.mongoUser._id,
    });
    await item.populate("uploadedBy", UPLOADER_FIELDS);

    return res.status(201).json({
      message: "Gallery item created successfully",
      item: toGalleryResponse(item),
    });
  } catch (error) {
    console.error("Create Gallery Item Error:", error);
    return res.status(500).json({ message: "Failed to create gallery item" });
  }
}

/** `imageUrl` is optional here: leave it out to keep the current image. */
async function updateGalleryItem(req, res) {
  try {
    const bio = readBio(req.body);
    if (bio.error) {
      return res.status(400).json({ message: bio.error });
    }
    const image = readImage((req.body || {}).imageUrl, { required: false });
    if (image.error) {
      return res.status(400).json({ message: image.error });
    }

    const item = await Gallery.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ message: "Gallery item not found" });
    }

    if (image.value !== undefined) item.imageUrl = image.value;
    // uploadedBy stays: the card credits whoever uploaded the photo.
    item.bio = bio.value;
    await item.save();
    await item.populate("uploadedBy", UPLOADER_FIELDS);

    return res.status(200).json({
      message: "Gallery item updated successfully",
      item: toGalleryResponse(item),
    });
  } catch (error) {
    console.error("Update Gallery Item Error:", error);
    return res.status(500).json({ message: "Failed to update gallery item" });
  }
}

async function deleteGalleryItem(req, res) {
  try {
    const { id } = req.params;
    const item = await Gallery.findByIdAndDelete(id).select("_id");
    if (!item) {
      return res.status(404).json({ message: "Gallery item not found" });
    }
    return res.status(200).json({ message: "Gallery item deleted successfully" });
  } catch (error) {
    console.error("Delete Gallery Item Error:", error);
    return res.status(500).json({ message: "Failed to delete gallery item" });
  }
}

module.exports = {
  getGalleryItems,
  getGalleryImage,
  createGalleryItem,
  updateGalleryItem,
  deleteGalleryItem,
};
