const Upcoming = require("../Schema/upcomingSchema");

async function getUpcomingEvent(req, res) {
  try {
    const item = await Upcoming.findOne()
      .populate("updatedBy", "name email photoURL")
      .sort({ updatedAt: -1 });
    return res.status(200).json(item);
  } catch (error) {
    console.error("Get Upcoming Event Error:", error);
    return res.status(500).json({ message: "Failed to fetch upcoming event" });
  }
}

async function updateUpcomingEvent(req, res) {
  try {
    const { imageUrl, text } = req.body;

    if (!imageUrl || !text) {
      return res.status(400).json({ message: "imageUrl and text are required" });
    }

    let item = await Upcoming.findOne();

    if (item) {
      item.imageUrl = imageUrl;
      item.text = text;
      item.updatedBy = req.mongoUser._id;
      await item.save();
    } else {
      item = await Upcoming.create({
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
      message: "Upcoming event updated successfully",
      item: populatedItem,
    });
  } catch (error) {
    console.error("Update Upcoming Event Error:", error);
    return res.status(500).json({ message: "Failed to update upcoming event" });
  }
}

async function deleteUpcomingEvent(req, res) {
  try {
    await Upcoming.deleteMany({});
    return res.status(200).json({ message: "Upcoming event reset successfully" });
  } catch (error) {
    console.error("Delete Upcoming Event Error:", error);
    return res.status(500).json({ message: "Failed to delete upcoming event" });
  }
}

module.exports = {
  getUpcomingEvent,
  updateUpcomingEvent,
  deleteUpcomingEvent,
};
