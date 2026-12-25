const express = require("express");
const mongoose = require("mongoose");
const User = require("../models/User");
const { hashPassword, verifyPassword, signToken, authMiddleware } = require("../lib/auth");

const router = express.Router();
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function publicUser(user) {
  return {
    id: String(user._id),
    username: user.username,
    email: user.email,
  };
}

function ensureDatabase(res) {
  if (mongoose.connection.readyState !== 1) {
    res.status(503).json({ error: "Database is not connected" });
    return false;
  }
  return true;
}

// POST /api/auth/register { username, email, password }
router.post("/register", async (req, res) => {
  if (!ensureDatabase(res)) return;

  const { username, email, password } = req.body ?? {};
  const cleanUsername = typeof username === "string" ? username.trim() : "";
  const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";

  if (cleanUsername.length < 3 || cleanUsername.length > 32) {
    return res.status(400).json({ error: "Username must be 3–32 characters" });
  }
  if (!EMAIL_PATTERN.test(cleanEmail)) {
    return res.status(400).json({ error: "Please enter a valid email address" });
  }
  if (typeof password !== "string" || password.length < 6) {
    return res.status(400).json({ error: "Password must be at least 6 characters" });
  }

  try {
    const existing = await User.findOne({ $or: [{ username: cleanUsername }, { email: cleanEmail }] });
    if (existing) {
      return res.status(409).json({ error: "Username or email is already registered" });
    }

    const user = await User.create({
      username: cleanUsername,
      email: cleanEmail,
      passwordHash: hashPassword(password),
    });

    return res.status(201).json({ token: signToken(user), user: publicUser(user) });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ error: "Username or email is already registered" });
    }
    console.error("Register error:", error.message);
    return res.status(500).json({ error: "Could not register user" });
  }
});

// POST /api/auth/login { identifier, password } (identifier = username or email)
router.post("/login", async (req, res) => {
  if (!ensureDatabase(res)) return;

  const { identifier, username, email, password } = req.body ?? {};
  const login = String(identifier || username || email || "").trim();
  if (!login || typeof password !== "string") {
    return res.status(400).json({ error: "Username/email and password are required" });
  }

  try {
    const query = EMAIL_PATTERN.test(login)
      ? { email: login.toLowerCase() }
      : { username: login };
    const user = await User.findOne(query);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ error: "Invalid username/email or password" });
    }

    return res.status(200).json({ token: signToken(user), user: publicUser(user) });
  } catch (error) {
    console.error("Login error:", error.message);
    return res.status(500).json({ error: "Could not log in" });
  }
});

// GET /api/auth/me
router.get("/me", authMiddleware, async (req, res) => {
  if (!ensureDatabase(res)) return;

  try {
    const user = await User.findById(req.auth.id);
    if (!user) return res.status(401).json({ error: "User not found" });
    return res.status(200).json({ user: publicUser(user) });
  } catch (error) {
    console.error("Me error:", error.message);
    return res.status(500).json({ error: "Could not load profile" });
  }
});

module.exports = router;
