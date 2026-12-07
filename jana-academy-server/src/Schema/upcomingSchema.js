const mongoose = require("mongoose");

const upcomingSchema = new mongoose.Schema(
  {
    imageUrl: {
      type: String,
      required: true,
    },
    text: {
      type: String,
      required: true,
    },
    // The last day the banner is shown to visitors (end of that day, India time).
    // Null: shown until it is changed.
    showUntil: {
      type: Date,
      default: null,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Upcoming", upcomingSchema);
