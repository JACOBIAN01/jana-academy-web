const mongoose = require("mongoose");

const answerSchema = new mongoose.Schema(
  {
    questionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Question",
      required: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    answerText: {
      type: String,
      required: true,
    },
    isCorrect: {
      type: Boolean,
      default: null, // null = pending, true = correct, false = incorrect
    },
    pointsAwarded: {
      type: Number,
      default: 0,
    },
    // Seconds between the question's release and this submission. Answers saved
    // before this field existed have no value.
    timeTaken: {
      type: Number,
      min: 0,
    },
  },
  { timestamps: true }
);

answerSchema.index({ questionId: 1, userId: 1 }, { unique: true });

module.exports = mongoose.model("Answer", answerSchema);

