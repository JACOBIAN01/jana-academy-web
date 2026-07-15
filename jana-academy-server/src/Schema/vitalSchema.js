const mongoose = require("mongoose");

const vitalSchema = new mongoose.Schema(
  {
    metric: {
      type: String,
      required: true, // LCP, FID, CLS, FCP, TTFB
    },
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

