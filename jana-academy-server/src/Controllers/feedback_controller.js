const Feedback = require("../Schema/feedbackSchema");
const { readText } = require("../Utils/validate");
const { readLimit, readCursor, toCursorPage } = require("../Utils/pagination");

const MAX_FEEDBACK_LENGTH = 2000;
const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;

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

/**
 * Newest first, one page at a time. `?before=<id>` continues after the last
 * item already shown; the response's `nextCursor` is null on the last page.
 */
async function getAllFeedback(req, res) {
  try {
    const limit = readLimit(req.query.limit, { fallback: DEFAULT_PAGE_SIZE, max: MAX_PAGE_SIZE });
    const before = readCursor(req.query.before);
    if (before.error) {
      return res.status(400).json({ message: before.error });
    }

    const rows = await Feedback.find(before.value ? { _id: { $lt: before.value } } : {})
      .populate("userId", "name email photoURL")
      .sort({ _id: -1 })
      .limit(limit + 1)
      .lean();

    return res.status(200).json(toCursorPage(rows, limit));
  } catch (error) {
    console.error("Get All Feedback Error:", error);
    return res.status(500).json({ message: "Failed to fetch feedbacks" });
  }
}

module.exports = {
  submitFeedback,
  getAllFeedback,
};
