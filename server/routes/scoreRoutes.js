const express = require("express");
const { getLeaderboard, addScore } = require("../store/scoreStore");
const { authMiddleware } = require("../lib/auth");
const ensureDatabase = require("../lib/ensureDatabase");
const { InvalidScoreReplayError, validateScoreReplay } = require("../lib/scoreReplay");

const router = express.Router();

// GET /api/leaderboard?limit=10
router.get("/leaderboard", async (req, res) => {
  if (!ensureDatabase(res)) return;
  const scores = await getLeaderboard(req.query.limit);
  res.status(200).json({ count: scores.length, scores });
});

// POST /api/scores { replay }
router.post("/scores", authMiddleware, async (req, res) => {
  if (!ensureDatabase(res)) return;

  const { replay } = req.body ?? {};
  const playerName = req.auth.username;

  if (typeof playerName !== "string" || playerName.trim().length === 0) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  let verifiedScore;
  try {
    verifiedScore = await validateScoreReplay(replay);
  } catch (error) {
    if (error instanceof InvalidScoreReplayError) {
      return res.status(400).json({ error: error.message });
    }
    throw error;
  }

  const entry = await addScore({
    playerName,
    distance: verifiedScore.distance,
    coins: verifiedScore.coins,
    userId: req.auth.id,
  });
  return res.status(201).json(entry);
});

module.exports = router;
