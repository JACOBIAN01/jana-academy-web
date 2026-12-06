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
    // For a choice question: the option picked (answerText holds its text).
    choice: {
      type: Number,
      min: 0,
    },
    isCorrect: {
      type: Boolean,
      default: null, // null = pending, true = correct, false = incorrect
    },
    pointsAwarded: {
      type: Number,
      default: 0,
    },
    // How many of this answer's points are in the player's total. They are
    // added once the player may see the mark (see Utils/quizPoints.js).
    // Deliberately no default: Mongoose would fill it into answers saved
    // before it existed, whose points were added when they were marked.
    pointsApplied: {
      type: Number,
      min: 0,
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

