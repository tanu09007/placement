const app = require("../backend/server");
const connectDB = require("../backend/config/db");
const mongoose = require("mongoose");

let connectionPromise;

async function ensureDatabaseConnection() {
  if (mongoose.connection.readyState === 1) return;
  if (!connectionPromise) {
    connectionPromise = connectDB().catch((error) => {
      connectionPromise = null;
      throw error;
    });
  }
  await connectionPromise;
}

module.exports = async function handler(req, res) {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    return res.status(500).json({ message: "Server authentication is not configured" });
  }

  try {
    await ensureDatabaseConnection();
  } catch (error) {
    console.error(`MongoDB connection failed in serverless function: ${error.name}`);
    return res.status(503).json({ message: "Database unavailable" });
  }

  const requestUrl = new URL(req.url, "http://localhost");
  const apiPath = requestUrl.searchParams.get("__path");
  if (apiPath) {
    requestUrl.searchParams.delete("__path");
    const query = requestUrl.searchParams.toString();
    req.url = `${apiPath}${query ? `?${query}` : ""}`;
  }

  return app(req, res);
};
