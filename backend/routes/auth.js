const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Activity = require("../models/Activity");
const { requireAuth } = require("../middleware/auth");
const asyncHandler = require("../utils/asyncHandler");

const router = express.Router();
const cookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: "/",
});

router.post(
  "/register",
  asyncHandler(async (req, res) => {
    const { fullName, email, password, department = "", college = "" } = req.body;
    if (typeof fullName !== "string" || fullName.trim().length < 2) {
      return res.status(400).json({ message: "Enter your full name" });
    }
    if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({ message: "Enter a valid email address" });
    }
    if (typeof password !== "string" || password.length < 8 || password.length > 128) {
      return res.status(400).json({ message: "Password must be between 8 and 128 characters" });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({
      fullName: fullName.trim(),
      email: email.trim().toLowerCase(),
      password: passwordHash,
      department,
      college,
      role: "student",
    });
    await Activity.create({
      userId: user._id,
      activityType: "account_created",
      description: "Created a student account",
    });

    return res.status(201).json({
      message: "Account created. You can now log in.",
      user: { id: user._id, fullName: user.fullName, email: user.email, role: user.role },
    });
  })
);

router.post(
  "/login",
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    if (typeof email !== "string" || typeof password !== "string") {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+password");
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: "Email or password is incorrect" });
    }

    const token = jwt.sign({ userId: user._id.toString() }, process.env.JWT_SECRET, {
      expiresIn: "7d",
    });
    res.cookie("portalToken", token, cookieOptions());
    return res.json({
      message: "Logged in successfully",
      user: { id: user._id, fullName: user.fullName, email: user.email, role: user.role },
    });
  })
);

router.post("/logout", (req, res) => {
  res.clearCookie("portalToken", { ...cookieOptions(), maxAge: undefined });
  res.json({ message: "Logged out successfully" });
});

router.get(
  "/me",
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json({
      user: {
        id: req.user._id,
        fullName: req.user.fullName,
        email: req.user.email,
        role: req.user.role,
      },
    });
  })
);

module.exports = router;
