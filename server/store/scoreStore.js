const mongoose = require("mongoose");
const Score = require("../models/Score");

function normalizeLimit(limit) {
  return Math.max(1, Math.min(100, Number(limit) || 10));
}

async function getLeaderboard(limit = 10) {
  const docs = await Score.find()
    .sort({ distance: -1, coins: -1, createdAt: -1 })
    .limit(normalizeLimit(limit))
    .lean();

  return docs.map((doc) => ({
    id: String(doc._id),
    playerName: doc.playerName,
    distance: doc.distance,
    coins: doc.coins,
    createdAt: new Date(doc.createdAt).toISOString(),
  }));
}

async function addScore({ playerName, distance, coins = 0, userId = null }) {
  const cleanEntry = {
    playerName: String(playerName).trim().slice(0, 32),
    distance: Math.round(Number(distance)),
    coins: Math.round(Number(coins)),
  };

  const doc = await Score.create({
    ...cleanEntry,
    userId: mongoose.isValidObjectId(userId) ? userId : null,
  });

  return {
    id: String(doc._id),
    playerName: doc.playerName,
    distance: doc.distance,
    coins: doc.coins,
    createdAt: doc.createdAt.toISOString(),
  };
}

module.exports = { getLeaderboard, addScore };
