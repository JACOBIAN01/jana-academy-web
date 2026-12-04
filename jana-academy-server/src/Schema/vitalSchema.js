const mongoose = require("mongoose");

const vitalSchema = new mongoose.Schema(
  {
    metric: {
      type: String,
      required: true, // LCP, INP, CLS, FCP, TTFB (FID from older clients)
    },
    // LCP and FCP in seconds, INP, FID and TTFB in milliseconds, CLS unitless.
    value: {
      type: Number,
      required: true,
    },
    rating: {
      type: String,
      required: true, // Good, Needs Improvement, Poor
    },
  },
  { timestamps: true }
);

vitalSchema.index({ metric: 1, createdAt: 1 });

module.exports = mongoose.model("Vital", vitalSchema);

