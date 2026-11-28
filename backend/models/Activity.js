const mongoose = require("mongoose");

const activitySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    activityType: { type: String, required: true, maxlength: 60 },
    description: { type: String, required: true, maxlength: 240 },
  },
  { timestamps: true, collection: "activities" }
);

module.exports = mongoose.model("Activity", activitySchema);
