const mongoose = require("mongoose");

const mockTestSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, trim: true, maxlength: 2000, default: "" },
    questionIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "Question", required: true }],
    duration: { type: Number, required: true, min: 1, max: 300 },
    totalMarks: { type: Number, required: true, min: 1 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true, collection: "mocktests" }
);

mockTestSchema.pre("validate", function validateMarks() {
  if (this.questionIds.length > 0) this.totalMarks = this.questionIds.length;
});

module.exports = mongoose.model("MockTest", mockTestSchema);
