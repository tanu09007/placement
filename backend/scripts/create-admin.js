require("dotenv").config();

const readline = require("readline");
const bcrypt = require("bcryptjs");
const connectDB = require("../config/db");
const User = require("../models/User");

function ask(question) {
  const terminal = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => terminal.question(question, (answer) => {
    terminal.close();
    resolve(answer.trim());
  }));
}

function askHidden(question) {
  return new Promise((resolve, reject) => {
    const input = process.stdin;
    if (!input.isTTY || typeof input.setRawMode !== "function") {
      ask(question).then(resolve, reject);
      return;
    }

    process.stdout.write(question);
    input.setEncoding("utf8");
    input.setRawMode(true);
    input.resume();
    let value = "";
    const onData = (key) => {
      if (key === "\u0003") {
        input.setRawMode(false);
        input.pause();
        input.removeListener("data", onData);
        reject(new Error("Admin setup cancelled"));
      } else if (key === "\r" || key === "\n") {
        input.setRawMode(false);
        input.pause();
        input.removeListener("data", onData);
        process.stdout.write("\n");
        resolve(value);
      } else if (key === "\u007f" || key === "\b") {
        value = value.slice(0, -1);
      } else {
        value += key;
      }
    };
    input.on("data", onData);
  });
}

async function main() {
  const fullName = await ask("Admin full name: ");
  const email = (await ask("Admin email: ")).toLowerCase();
  const password = await askHidden("Admin password (minimum 8 characters): ");

  if (fullName.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Enter a valid name and email address");
  }
  if (password.length < 8 || password.length > 128) {
    throw new Error("Password must be between 8 and 128 characters");
  }

  await connectDB();
  const existing = await User.findOne({ email });
  if (existing) {
    throw new Error("An account already uses this email; no account was changed");
  }
  const passwordHash = await bcrypt.hash(password, 12);
  await User.create({ fullName, email, password: passwordHash, role: "admin" });
  console.log("Admin account created. Sign in through the portal login page.");
}

main()
  .catch((error) => {
    console.error("Could not create admin:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    const mongoose = require("mongoose");
    await mongoose.disconnect();
  });
