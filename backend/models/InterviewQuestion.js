const mongoose = require("mongoose");

const interviewQuestionSchema = new mongoose.Schema(
  {
    question: { type: String, required: true, trim: true, maxlength: 2000 },
    answer: { type: String, trim: true, maxlength: 8000, default: "" },
    category: { type: String, enum: ["technical", "HR"], required: true, index: true },
    topic: { type: String, required: true, trim: true, maxlength: 100 },
    difficulty: { type: String, enum: ["Easy", "Medium", "Hard"], default: "Medium" },
  },
  { timestamps: true, collection: "interviewquestions" }
);

module.exports = mongoose.model("InterviewQuestion", interviewQuestionSchema);
