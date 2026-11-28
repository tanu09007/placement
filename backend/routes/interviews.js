const express = require("express");
const InterviewQuestion = require("../models/InterviewQuestion");
const Activity = require("../models/Activity");
const { requireAuth, requireRole } = require("../middleware/auth");
const asyncHandler = require("../utils/asyncHandler");

const router = express.Router();
router.use(requireAuth);

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const filter = {};
    if (req.query.category === "technical" || req.query.category === "HR") {
      filter.category = req.query.category;
    }
    if (req.query.search && typeof req.query.search === "string") {
      const escaped = req.query.search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").slice(0, 80);
      filter.$or = [{ question: new RegExp(escaped, "i") }, { topic: new RegExp(escaped, "i") }];
    }
    const [questions, saved] = await Promise.all([
      InterviewQuestion.find(filter).sort({ createdAt: -1 }),
      Activity.find({ userId: req.user._id, activityType: /^interview_saved:/ }).select("activityType"),
    ]);
    const savedIds = new Set(saved.map((item) => item.activityType.split(":")[1]));
    res.json({
      questions: questions.map((question) => ({
        ...question.toObject(),
        isSaved: savedIds.has(question._id.toString()),
      })),
    });
  })
);

router.post(
  "/:id/progress",
  requireRole("student"),
  asyncHandler(async (req, res) => {
    const question = await InterviewQuestion.findById(req.params.id).select("_id question");
    if (!question) return res.status(404).json({ message: "Interview question not found" });
    const activityType = `interview_saved:${question._id}`;
    const existing = await Activity.findOne({ userId: req.user._id, activityType });
    if (existing) {
      await existing.deleteOne();
      return res.json({ saved: false, message: "Removed from preparation progress" });
    }
    await Activity.create({
      userId: req.user._id,
      activityType,
      description: `Marked interview question as prepared: ${question.question.slice(0, 150)}`,
    });
    return res.json({ saved: true, message: "Added to preparation progress" });
  })
);

router.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const question = await InterviewQuestion.findById(req.params.id);
    if (!question) return res.status(404).json({ message: "Interview question not found" });
    res.json({ question });
  })
);

router.post(
  "/",
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    const question = await InterviewQuestion.create(req.body);
    res.status(201).json({ question });
  })
);

router.put(
  "/:id",
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    const question = await InterviewQuestion.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!question) return res.status(404).json({ message: "Interview question not found" });
    res.json({ question });
  })
);

router.delete(
  "/:id",
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    const question = await InterviewQuestion.findByIdAndDelete(req.params.id);
    if (!question) return res.status(404).json({ message: "Interview question not found" });
    await Activity.deleteMany({ activityType: `interview_saved:${req.params.id}` });
    res.json({ message: "Interview question deleted" });
  })
);

module.exports = router;
