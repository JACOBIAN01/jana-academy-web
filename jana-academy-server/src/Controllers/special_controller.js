const Special = require("../Schema/specialSchema");

async function getSpecialItem(req, res) {
  try {
    const item = await Special.findOne()
      .populate("updatedBy", "name email photoURL")
      .sort({ updatedAt: -1 });
    return res.status(200).json(item);
  } catch (error) {
    console.error("Get Special Item Error:", error);
    return res.status(500).json({ message: "Failed to fetch special item" });
  }
}

async function updateSpecialItem(req, res) {
  try {
    const { imageUrl, text } = req.body;

    if (!imageUrl || !text) {
      return res.status(400).json({ message: "imageUrl and text are required" });
    }

    // Try to find the existing document to update it, or create if none exists.
    let item = await Special.findOne();

    if (item) {
      item.imageUrl = imageUrl;
      item.text = text;
      item.updatedBy = req.mongoUser._id;
      await item.save();
    } else {
      item = await Special.create({
        imageUrl,
        text,
        updatedBy: req.mongoUser._id,
      });
    }

    const populatedItem = await item.populate(
      "updatedBy",
      "name email photoURL"
    );

    return res.status(200).json({
      message: "Today's special updated successfully",
      item: populatedItem,
    });
  } catch (error) {
    console.error("Update Special Item Error:", error);
    return res.status(500).json({ message: "Failed to update special item" });
  }
}

async function deleteSpecialItem(req, res) {
  try {
    await Special.deleteMany({});
    return res.status(200).json({ message: "Today's special deleted successfully" });
  } catch (error) {
    console.error("Delete Special Item Error:", error);
    return res.status(500).json({ message: "Failed to delete special item" });
  }
}

module.exports = {
  getSpecialItem,
  updateSpecialItem,
  deleteSpecialItem,
};
