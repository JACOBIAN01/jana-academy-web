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
      default: "Other",
    },
    // Browser time zone, e.g. "Asia/Kolkata". Missing when the browser
    // did not report one.
    timeZone: {
      type: String,
    },
    // No longer recorded: older visits were all stored as "India" whatever
    // their real location. Kept so existing documents still load.
    country: {
      type: String,
    },
  },
  { timestamps: true }
);

visitSchema.index({ createdAt: 1 });

module.exports = mongoose.model("Visit", visitSchema);

