const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Enter a valid email address"],
    },
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ["student", "admin"], default: "student", required: true },
    department: { type: String, trim: true, maxlength: 100, default: "" },
    college: { type: String, trim: true, maxlength: 150, default: "" },
  },
  { timestamps: true, collection: "users" }
);

module.exports = mongoose.model("User", userSchema);
