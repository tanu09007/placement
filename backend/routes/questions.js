const express = require("express");
const Question = require("../models/Question");
const MockTest = require("../models/MockTest");
const Attempt = require("../models/Attempt");
const { requireAuth, requireRole } = require("../middleware/auth");
const asyncHandler = require("../utils/asyncHandler");
const recordActivity = require("../utils/activity");

const router = express.Router();
router.use(requireAuth);

function publicQuestion(question) {
  const item = question.toObject ? question.toObject() : question;
  delete item.correctAnswer;
  return item;
}

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const filter = {};
    if (req.query.category) filter.category = req.query.category;
    if (req.query.difficulty) filter.difficulty = req.query.difficulty;
    const limit = req.user.role === "admin" ? 500 : 100;
    const questions = await Question.find(filter).sort({ createdAt: -1 }).limit(limit);
    res.json({
      questions: questions.map((question) =>
        req.user.role === "admin" ? question.toObject() : publicQuestion(question)
      ),
    });
  })
);

router.get(
  "/attempts",
  requireRole("student"),
  asyncHandler(async (req, res) => {
    const attempts = await Attempt.find({ userId: req.user._id, testId: null })
      .sort({ submittedAt: -1 })
      .limit(30)
      .lean();
    res.json({ attempts });
  })
);

router.post(
  "/attempts",
  requireRole("student"),
  asyncHandler(async (req, res) => {
    const { answers } = req.body;
    if (!Array.isArray(answers) || answers.length < 1 || answers.length > 100) {
      return res.status(400).json({ message: "Submit between 1 and 100 answers" });
    }
    if (
      answers.some(
        (answer) =>
          !answer ||
          typeof answer.questionId !== "string" ||
          !/^[a-f\d]{24}$/i.test(answer.questionId)
      )
    ) {
      return res.status(400).json({ message: "Each answer must include a valid question ID" });
    }

    const ids = answers.map((answer) => answer.questionId);
    if (new Set(ids).size !== ids.length) {
      return res.status(400).json({ message: "Each question can be answered only once" });
    }
    const questions = await Question.find({ _id: { $in: ids } });
    if (questions.length !== ids.length) {
      return res.status(400).json({ message: "One or more questions are no longer available" });
    }
    const questionMap = new Map(questions.map((question) => [question._id.toString(), question]));
    const results = answers.map((answer) => {
      const question = questionMap.get(String(answer.questionId));
      const selected = answer.selectedAnswer;
      if (
        selected !== null &&
        (!Number.isInteger(selected) || selected < 0 || selected > 3)
      ) {
        const error = new Error("Answers must be an option number from 0 to 3, or left blank");
        error.status = 400;
        throw error;
      }
      return {
        questionId: question._id,
        questionText: question.questionText,
        options: question.options,
        selectedAnswer: selected,
        correctAnswer: question.correctAnswer,
        explanation: question.explanation,
        isCorrect: selected === question.correctAnswer,
        category: question.category,
      };
    });

    const correct = results.filter((result) => result.isCorrect).length;
    const categories = [...new Set(results.map((result) => result.category))];
    const category = categories.length === 1 ? categories[0] : "Mixed practice";
    const attempt = await Attempt.create({
      userId: req.user._id,
      category,
      answers: results.map(({ questionId, selectedAnswer, isCorrect }) => ({
        questionId,
        selectedAnswer,
        isCorrect,
      })),
      score: correct,
      totalQuestions: results.length,
      accuracy: Math.round((correct / results.length) * 100),
    });
    await recordActivity(
      req.user._id,
      "practice_completed",
      `Completed ${category} practice with ${correct}/${results.length} correct`
    );
    res.status(201).json({
      message: "Practice submitted",
      result: { score: correct, totalQuestions: results.length, accuracy: attempt.accuracy, results },
    });
  })
);

router.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const question = await Question.findById(req.params.id);
    if (!question) return res.status(404).json({ message: "Question not found" });
    res.json({ question: publicQuestion(question) });
  })
);

router.post(
  "/",
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    const question = await Question.create(req.body);
    res.status(201).json({ question: publicQuestion(question) });
  })
);

router.put(
  "/:id",
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    const question = await Question.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!question) return res.status(404).json({ message: "Question not found" });
    res.json({ question: publicQuestion(question) });
  })
);

router.delete(
  "/:id",
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    const referenced = await MockTest.exists({ questionIds: req.params.id });
    if (referenced) {
      return res.status(409).json({
        message: "This question is used by a mock test. Remove it from the test before deleting it.",
      });
    }
    const question = await Question.findByIdAndDelete(req.params.id);
    if (!question) return res.status(404).json({ message: "Question not found" });
    res.json({ message: "Question deleted" });
  })
);

module.exports = router;
