const mongoose = require("mongoose");

const questionSchema = new mongoose.Schema(
  {
    questionText: { type: String, required: true, trim: true, maxlength: 2000 },
    options: {
      type: [{ type: String, trim: true, maxlength: 300 }],
      required: true,
      validate: {
        validator: (options) => options.length === 4 && options.every(Boolean),
        message: "Each question must have exactly four non-empty options",
      },
    },
    correctAnswer: { type: Number, required: true, min: 0, max: 3 },
    explanation: { type: String, trim: true, maxlength: 2000, default: "" },
    category: {
      type: String,
      enum: ["Quantitative aptitude", "Logical reasoning", "Verbal ability"],
      required: true,
      index: true,
    },
    difficulty: { type: String, enum: ["Easy", "Medium", "Hard"], required: true },
  },
  { timestamps: true, collection: "questions" }
);

module.exports = mongoose.model("Question", questionSchema);
