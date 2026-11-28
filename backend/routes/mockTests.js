const express = require("express");
const MockTest = require("../models/MockTest");
const Question = require("../models/Question");
const Attempt = require("../models/Attempt");
const { requireAuth, requireRole } = require("../middleware/auth");
const asyncHandler = require("../utils/asyncHandler");
const recordActivity = require("../utils/activity");

const router = express.Router();
router.use(requireAuth);

function publicQuestion(question) {
  const result = question.toObject ? question.toObject() : question;
  delete result.correctAnswer;
  delete result.explanation;
  return result;
}

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const filter = req.user.role === "admin" ? {} : { isActive: true };
    const tests = await MockTest.find(filter)
      .select("title description duration totalMarks questionIds")
      .sort({ createdAt: -1 })
      .lean();
    res.json({
      tests: tests.map((test) => ({ ...test, questionCount: test.questionIds.length })),
    });
  })
);

router.get(
  "/attempts",
  requireRole("student"),
  asyncHandler(async (req, res) => {
    const attempts = await Attempt.find({ userId: req.user._id, testId: { $ne: null } })
      .sort({ submittedAt: -1 })
      .limit(50)
      .populate("testId", "title")
      .lean();
    res.json({ attempts });
  })
);

router.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const test = await MockTest.findOne({ _id: req.params.id, isActive: true }).populate(
      "questionIds"
    );
    if (!test) return res.status(404).json({ message: "Mock test not found" });
    if (test.questionIds.some((question) => !question)) {
      return res.status(409).json({
        message: "This test contains a missing question. Please contact an administrator.",
      });
    }
    res.json({
      test: {
        id: test._id,
        title: test.title,
        description: test.description,
        duration: test.duration,
        totalMarks: test.totalMarks,
        questions: test.questionIds.map(publicQuestion),
      },
    });
  })
);

router.post(
  "/:id/submit",
  requireRole("student"),
  asyncHandler(async (req, res) => {
    const test = await MockTest.findOne({ _id: req.params.id, isActive: true }).populate(
      "questionIds"
    );
    if (!test) return res.status(404).json({ message: "Mock test not found" });
    if (test.questionIds.some((question) => !question)) {
      return res.status(409).json({
        message: "This test contains a missing question. Please contact an administrator.",
      });
    }

    const answers = req.body.answers;
    if (!Array.isArray(answers) || answers.length !== test.questionIds.length) {
      return res.status(400).json({ message: "Submit an answer or leave blank for every test question" });
    }

    const answerMap = new Map();
    for (const answer of answers) {
      if (!answer || typeof answer.questionId !== "string" || answerMap.has(answer.questionId)) {
        return res.status(400).json({ message: "Invalid or duplicate test answer" });
      }
      if (
        answer.selectedAnswer !== null &&
        (!Number.isInteger(answer.selectedAnswer) ||
          answer.selectedAnswer < 0 ||
          answer.selectedAnswer > 3)
      ) {
        return res.status(400).json({ message: "Answer options must be 0 to 3, or left blank" });
      }
      answerMap.set(answer.questionId, answer.selectedAnswer);
    }

    const results = test.questionIds.map((question) => {
      const questionId = question._id.toString();
      if (!answerMap.has(questionId)) {
        const error = new Error("Answers must match the questions in this test");
        error.status = 400;
        throw error;
      }
      const selectedAnswer = answerMap.get(questionId);
      return {
        questionId: question._id,
        selectedAnswer,
        isCorrect: selectedAnswer === question.correctAnswer,
        questionText: question.questionText,
        options: question.options,
        correctAnswer: question.correctAnswer,
        explanation: question.explanation,
      };
    });
    const score = results.filter((result) => result.isCorrect).length;
    const attempt = await Attempt.create({
      userId: req.user._id,
      testId: test._id,
      category: "Mock test",
      answers: results.map(({ questionId, selectedAnswer, isCorrect }) => ({
        questionId,
        selectedAnswer,
        isCorrect,
      })),
      score,
      totalQuestions: results.length,
      accuracy: Math.round((score / results.length) * 100),
    });
    await recordActivity(
      req.user._id,
      "mock_test_completed",
      `Completed ${test.title} with ${score}/${results.length} correct`
    );
    res.status(201).json({
      message: "Mock test submitted",
      result: {
        score,
        totalQuestions: results.length,
        accuracy: attempt.accuracy,
        results,
      },
    });
  })
);

router.post(
  "/",
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    const { questionIds, duration } = req.body;
    if (!Array.isArray(questionIds) || questionIds.length === 0 || questionIds.length > 100) {
      return res.status(400).json({ message: "A mock test needs 1 to 100 questions" });
    }
    const uniqueIds = [...new Set(questionIds.map(String))];
    if (uniqueIds.length !== questionIds.length) {
      return res.status(400).json({ message: "A mock test cannot contain duplicate questions" });
    }
    const found = await Question.countDocuments({ _id: { $in: uniqueIds } });
    if (found !== uniqueIds.length) {
      return res.status(400).json({ message: "One or more selected questions do not exist" });
    }
    const test = await MockTest.create({
      ...req.body,
      totalMarks: questionIds.length,
    });
    res.status(201).json({ test });
  })
);

router.put(
  "/:id",
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    if (req.body.questionIds) {
      if (!Array.isArray(req.body.questionIds) || req.body.questionIds.length === 0) {
        return res.status(400).json({ message: "A mock test needs at least one question" });
      }
      const ids = [...new Set(req.body.questionIds.map(String))];
      if (ids.length !== req.body.questionIds.length) {
        return res.status(400).json({ message: "A mock test cannot contain duplicate questions" });
      }
      const found = await Question.countDocuments({ _id: { $in: ids } });
      if (found !== ids.length) {
        return res.status(400).json({ message: "One or more selected questions do not exist" });
      }
      req.body.questionIds = ids;
      req.body.totalMarks = ids.length;
    }
    const test = await MockTest.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!test) return res.status(404).json({ message: "Mock test not found" });
    res.json({ test });
  })
);

router.delete(
  "/:id",
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    const test = await MockTest.findByIdAndDelete(req.params.id);
    if (!test) return res.status(404).json({ message: "Mock test not found" });
    res.json({ message: "Mock test deleted" });
  })
);

module.exports = router;
