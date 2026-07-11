const mongoose = require("mongoose");

const yearlyQuizSchema = new mongoose.Schema(
  {
    year: {
      type: Number,
      required: true,
      unique: true,
    },
    first: {
      type: String,
      required: true,
    },
    second: {
      type: String,
      required: true,
    },
    third: {
      type: String,
      required: true,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("YearlyQuiz", yearlyQuizSchema);
