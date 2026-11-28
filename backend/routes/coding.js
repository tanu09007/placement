const express = require("express");
const CodingProblem = require("../models/CodingProblem");
const CodingSubmission = require("../models/CodingSubmission");
const { requireAuth, requireRole } = require("../middleware/auth");
const asyncHandler = require("../utils/asyncHandler");
const recordActivity = require("../utils/activity");

const router = express.Router();
router.use(requireAuth);

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const problems = await CodingProblem.find().select("-__v").sort({ createdAt: -1 });
    res.json({ problems });
  })
);

router.get(
  "/:id/attempts",
  requireRole("student"),
  asyncHandler(async (req, res) => {
    const submissions = await CodingSubmission.find({
      userId: req.user._id,
      problemId: req.params.id,
    })
      .select("-solution")
      .sort({ createdAt: -1 })
      .limit(30);
    res.json({ submissions });
  })
);

router.post(
  "/:id/attempt",
  requireRole("student"),
  asyncHandler(async (req, res) => {
    const { language, solution } = req.body;
    const validLanguages = ["JavaScript", "Python", "Java", "C++"];
    if (!validLanguages.includes(language)) {
      return res.status(400).json({ message: "Choose a supported language" });
    }
    if (typeof solution !== "string" || !solution.trim() || solution.length > 30000) {
      return res.status(400).json({ message: "Enter a solution of up to 30,000 characters" });
    }
    const problem = await CodingProblem.findById(req.params.id);
    if (!problem) return res.status(404).json({ message: "Coding problem not found" });

    const submission = await CodingSubmission.create({
      userId: req.user._id,
      problemId: problem._id,
      language,
      solution,
    });
    await recordActivity(req.user._id, "coding_saved", `Saved a solution for ${problem.title}`);
    res.status(201).json({
      message: "Solution saved for your review. Code is not executed or automatically graded.",
      submission: { id: submission._id, language: submission.language, createdAt: submission.createdAt },
    });
  })
);

router.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const problem = await CodingProblem.findById(req.params.id);
    if (!problem) return res.status(404).json({ message: "Coding problem not found" });
    res.json({ problem });
  })
);

router.post(
  "/",
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    const problem = await CodingProblem.create(req.body);
    res.status(201).json({ problem });
  })
);

router.put(
  "/:id",
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    const problem = await CodingProblem.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!problem) return res.status(404).json({ message: "Coding problem not found" });
    res.json({ problem });
  })
);

router.delete(
  "/:id",
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    const problem = await CodingProblem.findByIdAndDelete(req.params.id);
    if (!problem) return res.status(404).json({ message: "Coding problem not found" });
    res.json({ message: "Coding problem deleted" });
  })
);

module.exports = router;
