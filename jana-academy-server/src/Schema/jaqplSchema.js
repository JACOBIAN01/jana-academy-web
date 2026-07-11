const mongoose = require("mongoose");

const jaqplSchema = new mongoose.Schema(
  {
    year: {
      type: Number,
      required: true,
      unique: true,
    },
    champion: {
      type: String,
      required: true,
    },
    runner_up: {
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

module.exports = mongoose.model("JAQPL", jaqplSchema);
