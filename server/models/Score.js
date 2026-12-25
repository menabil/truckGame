const mongoose = require("mongoose");

const scoreSchema = new mongoose.Schema(
  {
    playerName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 32,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    distance: {
      type: Number,
      required: true,
      min: 0,
    },
    coins: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true }
);

scoreSchema.index({ distance: -1, coins: -1 });

module.exports = mongoose.models.Score || mongoose.model("Score", scoreSchema);
