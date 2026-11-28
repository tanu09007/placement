const mongoose = require("mongoose");

const codingProblemSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, required: true, trim: true, maxlength: 10000 },
    inputFormat: { type: String, trim: true, maxlength: 3000, default: "" },
    outputFormat: { type: String, trim: true, maxlength: 3000, default: "" },
    constraints: { type: String, trim: true, maxlength: 3000, default: "" },
    sampleInput: { type: String, trim: true, maxlength: 3000, default: "" },
    sampleOutput: { type: String, trim: true, maxlength: 3000, default: "" },
    difficulty: { type: String, enum: ["Easy", "Medium", "Hard"], required: true },
    topic: { type: String, required: true, trim: true, maxlength: 80 },
  },
  { timestamps: true, collection: "codingproblems" }
);

module.exports = mongoose.model("CodingProblem", codingProblemSchema);
