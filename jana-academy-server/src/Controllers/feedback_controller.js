const Feedback = require("../Schema/feedbackSchema");

async function submitFeedback(req, res) {
  try {
    const { feedbackText } = req.body;

    if (!feedbackText) {
      return res.status(400).json({ message: "feedbackText is required" });
    }

    const feedback = await Feedback.create({
      userId: req.mongoUser._id,
      feedbackText,
    });

    const populatedFeedback = await feedback.populate(
      "userId",
      "name email photoURL"
    );

    return res.status(201).json({
      message: "Feedback submitted successfully",
      feedback: populatedFeedback,
    });
  } catch (error) {
    console.error("Submit Feedback Error:", error);
    return res.status(500).json({ message: "Failed to submit feedback" });
  }
}

async function getAllFeedback(req, res) {
  try {
    const feedbacks = await Feedback.find()
      .populate("userId", "name email photoURL")
      .sort({ createdAt: -1 });

    return res.status(200).json(feedbacks);
  } catch (error) {
    console.error("Get All Feedback Error:", error);
    return res.status(500).json({ message: "Failed to fetch feedbacks" });
  }
}

module.exports = {
  submitFeedback,
  getAllFeedback,
};
