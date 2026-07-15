const mongoose = require("mongoose");

const visitSchema = new mongoose.Schema(
  {
    visitorId: {
      type: String,
      required: true,
    },
    path: {
      type: String,
      required: true,
    },
    referrer: {
      type: String,
      default: "Direct",
    },
    deviceType: {
      type: String,
      default: "Desktop",
    },
    browser: {
      type: String,
      default: "Chrome",
    },
    country: {
      type: String,
      default: "India",
    },
  },
  { timestamps: true }
);

visitSchema.index({ createdAt: 1 });

module.exports = mongoose.model("Visit", visitSchema);

