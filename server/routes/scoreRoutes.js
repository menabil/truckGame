const express = require("express");
const { getLeaderboard, addScore } = require("../store/memoryStore");

const router = express.Router();

// GET /api/leaderboard?limit=10
router.get("/leaderboard", (req, res) => {
  const scores = getLeaderboard(req.query.limit);
  res.status(200).json({ count: scores.length, scores });
});

// POST /api/scores { playerName, distance, coins }
router.post("/scores", (req, res) => {
  const { playerName, distance, coins = 0 } = req.body ?? {};

  if (typeof playerName !== "string" || playerName.trim().length === 0) {
    return res.status(400).json({ error: "playerName is required and must be a non-empty string" });
  }

  if (typeof distance !== "number" || !Number.isFinite(distance) || distance < 0) {
    return res.status(400).json({ error: "distance is required and must be a non-negative number" });
  }

  if (typeof coins !== "number" || !Number.isFinite(coins) || coins < 0) {
    return res.status(400).json({ error: "coins must be a non-negative number" });
  }

  const entry = addScore({ playerName, distance, coins });
  return res.status(201).json(entry);
});

module.exports = router;
