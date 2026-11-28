const mongoose = require("mongoose");

const attemptSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    testId: { type: mongoose.Schema.Types.ObjectId, ref: "MockTest", default: null },
    category: { type: String, required: true, index: true },
    answers: [
      {
        questionId: { type: mongoose.Schema.Types.ObjectId, ref: "Question", required: true },
        selectedAnswer: { type: Number, min: 0, max: 3, default: null },
        isCorrect: { type: Boolean, required: true },
      },
    ],
    score: { type: Number, required: true, min: 0 },
    totalQuestions: { type: Number, required: true, min: 0 },
    accuracy: { type: Number, required: true, min: 0, max: 100 },
    submittedAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true, collection: "attempts" }
);

module.exports = mongoose.model("Attempt", attemptSchema);
