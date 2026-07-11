const Gallery = require("../Schema/gallerySchema");

async function getGalleryItems(req, res) {
  try {
    const items = await Gallery.find()
      .populate("uploadedBy", "name email photoURL points")
      .sort({ createdAt: -1 });
    return res.status(200).json(items);
  } catch (error) {
    console.error("Get Gallery Items Error:", error);
    return res.status(500).json({ message: "Failed to fetch gallery items" });
  }
}

async function createGalleryItem(req, res) {
  try {
    const { imageUrl, bio } = req.body;

    if (!imageUrl || !bio) {
      return res.status(400).json({ message: "imageUrl and bio are required" });
    }

    const item = await Gallery.create({
      imageUrl,
      bio,
      uploadedBy: req.mongoUser._id,
    });

    const populatedItem = await item.populate(
      "uploadedBy",
      "name email photoURL points"
    );

    return res.status(201).json({
      message: "Gallery item created successfully",
      item: populatedItem,
    });
  } catch (error) {
    console.error("Create Gallery Item Error:", error);
    return res.status(500).json({ message: "Failed to create gallery item" });
  }
}

async function updateGalleryItem(req, res) {
  try {
    const { id } = req.params;
    const { imageUrl, bio } = req.body;

    if (!imageUrl || !bio) {
      return res.status(400).json({ message: "imageUrl and bio are required" });
    }

    const item = await Gallery.findById(id);
    if (!item) {
      return res.status(404).json({ message: "Gallery item not found" });
    }

    item.imageUrl = imageUrl;
    item.bio = bio;
    item.uploadedBy = req.mongoUser._id;
    await item.save();

    const populatedItem = await item.populate(
      "uploadedBy",
      "name email photoURL points"
    );

    return res.status(200).json({
      message: "Gallery item updated successfully",
      item: populatedItem,
    });
  } catch (error) {
    console.error("Update Gallery Item Error:", error);
    return res.status(500).json({ message: "Failed to update gallery item" });
  }
}

async function deleteGalleryItem(req, res) {
  try {
    const { id } = req.params;
    const item = await Gallery.findByIdAndDelete(id);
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
  createGalleryItem,
  updateGalleryItem,
  deleteGalleryItem,
};
