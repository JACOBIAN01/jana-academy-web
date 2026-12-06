const mongoose = require("mongoose");

const sessionSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ["Created", "Started", "Ended"],
      default: "Created",
    },
    startTime: {
      type: Date,
    },
    endTime: {
      type: Date,
    },
    isActive: {
      type: Boolean,
      default: true, // Only one session can be active/live globally
    },
    // The question on players' screens: the one opened most recently.
    currentQuestionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Question",
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

sessionSchema.index({ isActive: 1 });

module.exports = mongoose.model("Session", sessionSchema);

