const mongoose = require("mongoose");

const codingSubmissionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    problemId: { type: mongoose.Schema.Types.ObjectId, ref: "CodingProblem", required: true },
    language: { type: String, required: true, enum: ["JavaScript", "Python", "Java", "C++"] },
    solution: { type: String, required: true, maxlength: 30000 },
  },
  { timestamps: true, collection: "codingsubmissions" }
);

module.exports = mongoose.model("CodingSubmission", codingSubmissionSchema);
