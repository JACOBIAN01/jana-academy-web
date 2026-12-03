const Feedback = require("../Schema/feedbackSchema");
const { readText } = require("../Utils/validate");

const MAX_FEEDBACK_LENGTH = 2000;

async function submitFeedback(req, res) {
  try {
    const feedbackText = readText((req.body || {}).feedbackText, {
      field: "feedbackText",
      max: MAX_FEEDBACK_LENGTH,
      required: true,
    });
    if (feedbackText.error) {
      return res.status(400).json({ message: feedbackText.error });
    }

    const feedback = await Feedback.create({
      userId: req.mongoUser._id,
      feedbackText: feedbackText.value,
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
