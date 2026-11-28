const express = require("express");
const Attempt = require("../models/Attempt");
const Activity = require("../models/Activity");
const CodingSubmission = require("../models/CodingSubmission");
const { requireAuth, requireRole } = require("../middleware/auth");
const asyncHandler = require("../utils/asyncHandler");

const router = express.Router();
router.get(
  "/",
  requireAuth,
  requireRole("student"),
  asyncHandler(async (req, res) => {
    const [attempts, submissions, preparedQuestions, recentActivities] = await Promise.all([
      Attempt.find({ userId: req.user._id }).sort({ submittedAt: -1 }).limit(50).lean(),
      CodingSubmission.countDocuments({ userId: req.user._id }),
      Activity.countDocuments({
        userId: req.user._id,
        activityType: /^interview_saved:/,
      }),
      Activity.find({ userId: req.user._id })
        .sort({ createdAt: -1 })
        .limit(10)
        .select("activityType description createdAt"),
    ]);
    const questionAttempts = attempts.filter((attempt) => !attempt.testId);
    const questionCount = questionAttempts.reduce((sum, attempt) => sum + attempt.totalQuestions, 0);
    const correctCount = questionAttempts.reduce((sum, attempt) => sum + attempt.score, 0);
    const categories = {};
    for (const attempt of questionAttempts) {
      const entry = categories[attempt.category] || { attempted: 0, correct: 0 };
      entry.attempted += attempt.totalQuestions;
      entry.correct += attempt.score;
      categories[attempt.category] = entry;
    }
    for (const entry of Object.values(categories)) {
      entry.accuracy = entry.attempted ? Math.round((entry.correct / entry.attempted) * 100) : 0;
    }

    res.json({
      summary: {
        questionsAttempted: questionCount,
        correctAnswers: correctCount,
        incorrectAnswers: questionCount - correctCount,
        accuracy: questionCount ? Math.round((correctCount / questionCount) * 100) : 0,
        mockTestsCompleted: attempts.filter((attempt) => attempt.testId).length,
        codingSolutionsSaved: submissions,
        interviewQuestionsPrepared: preparedQuestions,
      },
      categories,
      attempts,
      recentActivities,
    });
  })
);

module.exports = router;
