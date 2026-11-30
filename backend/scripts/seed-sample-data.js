require("dotenv").config({ path: require("path").resolve(__dirname, "../.env") });

const mongoose = require("mongoose");
const connectDB = require("../config/db");
const Question = require("../models/Question");
const CodingProblem = require("../models/CodingProblem");
const InterviewQuestion = require("../models/InterviewQuestion");
const MockTest = require("../models/MockTest");

const questions = [
  {
    questionText: "A can complete a task in 12 days and B can complete it in 18 days. How long will they take working together?",
    options: ["6 days", "7.2 days", "8 days", "9 days"],
    correctAnswer: 1,
    explanation: "Their combined daily rate is 1/12 + 1/18 = 5/36 of the task, so the time is 36/5 = 7.2 days.",
    category: "Quantitative aptitude",
    difficulty: "Medium",
  },
  {
    questionText: "A product marked at Rs. 1,500 is sold at a 20% discount. What is its sale price?",
    options: ["Rs. 1,150", "Rs. 1,180", "Rs. 1,200", "Rs. 1,250"],
    correctAnswer: 2,
    explanation: "The discount is 20% of Rs. 1,500, or Rs. 300. The sale price is Rs. 1,500 - Rs. 300 = Rs. 1,200.",
    category: "Quantitative aptitude",
    difficulty: "Easy",
  },
  {
    questionText: "What simple interest is earned on Rs. 8,000 at 7.5% per year for 2 years?",
    options: ["Rs. 900", "Rs. 1,000", "Rs. 1,200", "Rs. 1,500"],
    correctAnswer: 2,
    explanation: "Simple interest = principal x rate x time / 100 = 8,000 x 7.5 x 2 / 100 = Rs. 1,200.",
    category: "Quantitative aptitude",
    difficulty: "Easy",
  },
  {
    questionText: "Find the next number in the sequence: 2, 6, 12, 20, 30, __.",
    options: ["36", "40", "42", "44"],
    correctAnswer: 2,
    explanation: "The differences are 4, 6, 8, and 10. The next difference is 12, so the next number is 42.",
    category: "Logical reasoning",
    difficulty: "Easy",
  },
  {
    questionText: "All analysts use spreadsheets. Some interns are analysts. Which conclusion must be true?",
    options: [
      "All interns use spreadsheets.",
      "Some interns use spreadsheets.",
      "No interns use spreadsheets.",
      "All spreadsheet users are analysts.",
    ],
    correctAnswer: 1,
    explanation: "The interns who are analysts must use spreadsheets, so some interns use spreadsheets.",
    category: "Logical reasoning",
    difficulty: "Medium",
  },
  {
    questionText: "Choose the correct verb: Neither the manager nor the employees ___ aware of the schedule change.",
    options: ["is", "was", "are", "has been"],
    correctAnswer: 2,
    explanation: "With neither/nor, the verb agrees with the nearer subject. Employees is plural, so use 'are'.",
    category: "Verbal ability",
    difficulty: "Medium",
  },
  {
    questionText: "Choose the correct verb: Each of the proposals ___ reviewed before the meeting.",
    options: ["were", "have been", "has been", "are"],
    correctAnswer: 2,
    explanation: "'Each' is singular, so it takes the singular verb phrase 'has been'.",
    category: "Verbal ability",
    difficulty: "Easy",
  },
  {
    questionText: "A class has 64 students. If the ratio of first-year to second-year students is 3:5, how many are first-year students?",
    options: ["20", "24", "32", "40"],
    correctAnswer: 1,
    explanation: "There are 8 equal parts, so each part is 64/8 = 8 students. First-years make up 3 parts: 3 x 8 = 24.",
    category: "Quantitative aptitude",
    difficulty: "Easy",
  },
  {
    questionText: "Choose the word closest in meaning to 'abundant'.",
    options: ["Scarce", "Plentiful", "Fragile", "Brief"],
    correctAnswer: 1,
    explanation: "'Abundant' means existing in large quantities; 'plentiful' is the closest synonym.",
    category: "Verbal ability",
    difficulty: "Easy",
  },
];

const codingProblems = [
  {
    title: "Pair Sum Indices",
    description: "Given an array of integers and a target value, return the indices of two distinct elements whose values add up to the target. Exactly one solution exists.",
    inputFormat: "The first line contains n and target. The second line contains n space-separated integers.",
    outputFormat: "Print the two zero-based indices in ascending order.",
    constraints: "2 <= n <= 100,000; array values and target fit in a signed 32-bit integer.",
    sampleInput: "4 9\n2 7 11 15",
    sampleOutput: "0 1",
    difficulty: "Easy",
    topic: "Arrays and Hash Maps",
  },
  {
    title: "First Non-Repeating Character",
    description: "Given a lowercase string, find the first character that occurs exactly once. Print -1 if every character repeats.",
    inputFormat: "A single line containing a non-empty lowercase string.",
    outputFormat: "Print the first non-repeating character, or -1.",
    constraints: "1 <= string length <= 200,000.",
    sampleInput: "swiss",
    sampleOutput: "w",
    difficulty: "Easy",
    topic: "Strings and Frequency Counting",
  },
  {
    title: "Balanced Brackets",
    description: "Given a string containing only (), {}, and [], determine whether every opening bracket is closed by the matching type in the correct order.",
    inputFormat: "A single line containing a bracket string.",
    outputFormat: "Print YES if the brackets are balanced; otherwise print NO.",
    constraints: "0 <= string length <= 100,000.",
    sampleInput: "{[()]}",
    sampleOutput: "YES",
    difficulty: "Easy",
    topic: "Stacks",
  },
  {
    title: "Merge Two Sorted Arrays",
    description: "Given two arrays sorted in non-decreasing order, merge them into one sorted array without using a general-purpose sort.",
    inputFormat: "The first line contains n and m. The next two lines contain the arrays.",
    outputFormat: "Print all n + m values in non-decreasing order on one line.",
    constraints: "0 <= n, m <= 100,000; values fit in a signed 32-bit integer.",
    sampleInput: "4 3\n1 4 7 9\n2 4 8",
    sampleOutput: "1 2 4 4 7 8 9",
    difficulty: "Medium",
    topic: "Two Pointers",
  },
];

const interviewQuestions = [
  {
    question: "How would you explain time complexity, and what is the time complexity of binary search?",
    answer: "Time complexity describes how an algorithm's running time grows with input size. Binary search takes O(log n) time because it halves the remaining search interval at each step, and it requires sorted input.",
    category: "technical",
    topic: "Data Structures and Algorithms",
    difficulty: "Easy",
  },
  {
    question: "What is the difference between an array and a linked list?",
    answer: "Arrays store elements in contiguous indexed positions and typically provide O(1) index access. Linked lists connect nodes with references, so indexed access is O(n), but inserting or removing a node can be efficient when its position is already known.",
    category: "technical",
    topic: "Data Structures",
    difficulty: "Easy",
  },
  {
    question: "What is the purpose of an index in a relational database?",
    answer: "An index is an auxiliary structure that helps the database find rows without scanning the entire table. It can speed up reads for matching queries, but takes storage and can add work to inserts, updates, and deletes.",
    category: "technical",
    topic: "Databases",
    difficulty: "Medium",
  },
  {
    question: "What is the difference between authentication and authorization?",
    answer: "Authentication establishes who a user is, such as by checking credentials. Authorization determines what that authenticated user is permitted to access or change.",
    category: "technical",
    topic: "Web Fundamentals",
    difficulty: "Easy",
  },
  {
    question: "Tell me about yourself.",
    answer: "Use a concise, role-focused introduction: your current education or experience, one or two relevant skills supported by a project or result, and what kind of opportunity you are seeking. Keep it truthful and tailored to the role.",
    category: "HR",
    topic: "Introduction",
    difficulty: "Easy",
  },
  {
    question: "Describe a time you received difficult feedback. How did you respond?",
    answer: "Choose a real example. Explain the feedback and context, how you listened and clarified expectations, the specific action you took, and what changed afterward. Focus on learning rather than blaming others.",
    category: "HR",
    topic: "Communication and Growth",
    difficulty: "Medium",
  },
  {
    question: "How do you handle a disagreement within a team?",
    answer: "Describe how you first understand the other person's reasoning, bring the discussion back to shared goals and evidence, compare options respectfully, and agree on a next step. Use a genuine example if possible.",
    category: "HR",
    topic: "Teamwork",
    difficulty: "Medium",
  },
  {
    question: "Why are you interested in this role?",
    answer: "Connect specific parts of the role or organization to your skills and interests. Mention how you could contribute and what you hope to learn; avoid relying on generic claims alone.",
    category: "HR",
    topic: "Motivation",
    difficulty: "Easy",
  },
];

async function findOrCreate(Model, filter, data) {
  const existing = await Model.findOne(filter);
  if (existing) return { document: existing, created: false };
  return { document: await Model.create(data), created: true };
}

async function main() {
  await connectDB();

  const questionResults = [];
  for (const question of questions) {
    questionResults.push(await findOrCreate(Question, { questionText: question.questionText }, question));
  }

  let codingAdded = 0;
  for (const problem of codingProblems) {
    const result = await findOrCreate(CodingProblem, { title: problem.title }, problem);
    if (result.created) codingAdded += 1;
  }

  let interviewAdded = 0;
  for (const question of interviewQuestions) {
    const result = await findOrCreate(InterviewQuestion, { question: question.question }, question);
    if (result.created) interviewAdded += 1;
  }

  const testTitle = "CampusReady Placement Basics - Sample Test";
  const existingTest = await MockTest.findOne({ title: testTitle });
  let testAdded = false;
  if (!existingTest) {
    await MockTest.create({
      title: testTitle,
      description: "A short mixed practice test covering quantitative aptitude, logical reasoning, and verbal ability.",
      questionIds: questionResults.slice(0, 6).map(({ document }) => document._id),
      duration: 15,
      totalMarks: 6,
      isActive: true,
    });
    testAdded = true;
  }

  console.log(
    `Sample data complete: ${questionResults.filter(({ created }) => created).length} aptitude questions, ` +
      `${codingAdded} coding problems, ${interviewAdded} interview prompts, ` +
      `${testAdded ? 1 : 0} mock test added. Existing matching records were left unchanged.`
  );
}

main()
  .catch((error) => {
    console.error("Could not seed sample data:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
