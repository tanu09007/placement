const express = require("express");
const User = require("../models/User");
const Attempt = require("../models/Attempt");
const Activity = require("../models/Activity");
const CodingSubmission = require("../models/CodingSubmission");
const { requireAuth, requireRole } = require("../middleware/auth");
const asyncHandler = require("../utils/asyncHandler");

const router = express.Router();
router.use(requireAuth, requireRole("student"));

router.get(
  "/dashboard",
  asyncHandler(async (req, res) => {
    const [attempts, codingCount, recentActivities] = await Promise.all([
      Attempt.find({ userId: req.user._id }).select("score totalQuestions accuracy category testId submittedAt"),
      CodingSubmission.countDocuments({ userId: req.user._id }),
      Activity.find({ userId: req.user._id })
        .sort({ createdAt: -1 })
        .limit(6)
        .select("activityType description createdAt"),
    ]);

    const questionAttempts = attempts.filter((attempt) => !attempt.testId);
    const questionCount = questionAttempts.reduce((sum, attempt) => sum + attempt.totalQuestions, 0);
    const correctCount = questionAttempts.reduce((sum, attempt) => sum + attempt.score, 0);
    const mockTests = attempts.filter((attempt) => attempt.testId);
    const averageScore = mockTests.length
      ? Math.round(mockTests.reduce((sum, attempt) => sum + attempt.accuracy, 0) / mockTests.length)
      : 0;
    const categoryProgress = {};
    for (const attempt of questionAttempts) {
      categoryProgress[attempt.category] = (categoryProgress[attempt.category] || 0) + attempt.totalQuestions;
    }

    res.json({
      user: {
        fullName: req.user.fullName,
        email: req.user.email,
      },
      stats: {
        questionsAttempted: questionCount,
        correctAnswers: correctCount,
        mockTestsCompleted: mockTests.length,
        averageMockTestScore: averageScore,
        codingSolutionsSaved: codingCount,
      },
      categoryProgress,
      recentActivities,
    });
  })
);

router.get(
  "/profile",
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id).select(
      "fullName email department college createdAt"
    );
    res.json({ user });
  })
);

router.put(
  "/profile",
  asyncHandler(async (req, res) => {
    const { fullName, department, college } = req.body;
    if (typeof fullName !== "string" || fullName.trim().length < 2) {
      return res.status(400).json({ message: "Name must contain at least two characters" });
    }
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { fullName: fullName.trim(), department, college },
      { new: true, runValidators: true }
    ).select("fullName email department college");
    res.json({ message: "Profile updated", user });
  })
);

module.exports = router;
