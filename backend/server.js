
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const mongoose = require("mongoose");
const connectDB = require("./config/db");

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const CLIENT_URL = process.env.CLIENT_URL || "http://127.0.0.1:5500";
const CLIENT_URLS = [...new Set(
  [
    CLIENT_URL,
    "https://placement-ecniebj8e-tanu09007.vercel.app",
    "https://placement-tanu09007.vercel.app",
  ]
    .flatMap((value) => value.split(","))
    .map((value) => value.trim().replace(/\/$/, ""))
    .filter(Boolean),
)];

app.disable("x-powered-by");
if (!process.env.VERCEL) {
  app.use(cors({
    origin(origin, callback) {
      if (!origin || CLIENT_URLS.includes(origin.replace(/\/$/, ""))) {
        callback(null, true);
        return;
      }
      callback(new Error("Origin is not allowed by CORS"));
    },
    credentials: true,
  }));
}
app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: false, limit: "100kb" }));
app.use((req, res, next) => {
  if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
    req.body = {};
  }
  next();
});
app.use(cookieParser());
app.get("/", (req, res) => {
  res.json({ status: "API running" });
});
app.get("/api/health", (req, res) => {
  const connected = mongoose.connection.readyState === 1;
  res.status(connected ? 200 : 503).json({
    status: connected ? "ok" : "database unavailable",
    database: connected ? "connected" : "not connected",
  });
});

app.use("/api/auth", require("./routes/auth"));
app.use("/api/questions", require("./routes/questions"));
app.use("/api/coding", require("./routes/coding"));
app.use("/api/interviews", require("./routes/interviews"));
app.use("/api/mock-tests", require("./routes/mockTests"));
app.use("/api/students", require("./routes/students"));
app.use("/api/progress", require("./routes/progress"));
app.use("/api/admin", require("./routes/admin"));

app.use("/api", (req, res) => {
  res.status(404).json({ message: "API route not found" });
});

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Request body must be valid JSON" });
  }
  if (error.type === "entity.too.large") {
    return res.status(413).json({ message: "Request body is too large" });
  }
  if (error.name === "ValidationError") {
    return res.status(400).json({
      message: Object.values(error.errors).map((item) => item.message).join(". "),
    });
  }
  if (error.name === "CastError") return res.status(400).json({ message: "Invalid record ID" });
  if (error.code === 11000) {
    return res.status(409).json({ message: "A record with that value already exists" });
  }

  console.error(`Unhandled ${error.name || "error"} on ${req.method} ${req.path}`);
  return res.status(error.status || 500).json({
    message: error.status ? error.message : "Something went wrong on the server",
  });
});

async function startServer() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error("Set JWT_SECRET to a random value at least 32 characters long");
  }
  await connectDB();
  app.listen(PORT, () => {
    console.log(`Portal is running at http://127.0.0.1:${PORT}`);
    console.log(`Frontend origin: ${CLIENT_URL}`);
  });
}

if (require.main === module) {
  startServer().catch((error) => {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  });
}

module.exports = app;
