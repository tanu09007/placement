const express = require("express");
const User = require("../models/User");
const Question = require("../models/Question");
const CodingProblem = require("../models/CodingProblem");
const InterviewQuestion = require("../models/InterviewQuestion");
const MockTest = require("../models/MockTest");
const Attempt = require("../models/Attempt");
const Activity = require("../models/Activity");
const { requireAuth, requireRole } = require("../middleware/auth");
const asyncHandler = require("../utils/asyncHandler");

const router = express.Router();
router.use(requireAuth, requireRole("admin"));

router.get(
  "/dashboard",
  asyncHandler(async (req, res) => {
    const [students, questions, codingProblems, interviewQuestions, mockTests, attempts, recentActivity] =
      await Promise.all([
        User.countDocuments({ role: "student" }),
        Question.countDocuments(),
        CodingProblem.countDocuments(),
        InterviewQuestion.countDocuments(),
        MockTest.countDocuments(),
        Attempt.countDocuments(),
        Activity.find()
          .sort({ createdAt: -1 })
          .limit(10)
          .populate("userId", "fullName email")
          .select("activityType description createdAt userId"),
      ]);
    res.json({
      stats: { students, questions, codingProblems, interviewQuestions, mockTests, attempts },
      recentActivity,
    });
  })
);

router.get(
  "/students",
  asyncHandler(async (req, res) => {
    const students = await User.find({ role: "student" })
      .select("fullName email department college createdAt")
      .sort({ createdAt: -1 })
      .limit(500)
      .lean();
    res.json({ students });
  })
);

router.get(
  "/attempts",
  asyncHandler(async (req, res) => {
    const attempts = await Attempt.find()
      .sort({ submittedAt: -1 })
      .limit(200)
      .populate("userId", "fullName email")
      .populate("testId", "title")
      .lean();
    res.json({ attempts });
  })
);

module.exports = router;
