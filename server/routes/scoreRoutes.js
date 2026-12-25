const express = require("express");
const { getLeaderboard, addScore } = require("../store/scoreStore");
const { verifyToken } = require("../lib/auth");

const router = express.Router();

// GET /api/leaderboard?limit=10
router.get("/leaderboard", async (req, res) => {
  const scores = await getLeaderboard(req.query.limit);
  res.status(200).json({ count: scores.length, scores });
});

// POST /api/scores { playerName, distance, coins }
router.post("/scores", async (req, res) => {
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

  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  const auth = verifyToken(token);

  const entry = await addScore({ playerName, distance, coins, userId: auth ? auth.id : null });
  return res.status(201).json(entry);
});

module.exports = router;
