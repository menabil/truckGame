const mongoose = require("mongoose");
const Score = require("../models/Score");
const memoryStore = require("./memoryStore");

function normalizeLimit(limit) {
  return Math.max(1, Math.min(100, Number(limit) || 10));
}

async function getLeaderboard(limit = 10) {
  try {
    if (mongoose.connection.readyState !== 1) {
      return memoryStore.getLeaderboard(limit);
    }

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
  } catch (error) {
    console.error("Leaderboard read failed:", error.message);
    return memoryStore.getLeaderboard(limit);
  }
}

async function addScore({ playerName, distance, coins = 0, userId = null }) {
  const cleanEntry = {
    playerName: String(playerName).trim().slice(0, 32),
    distance: Math.round(Number(distance)),
    coins: Math.round(Number(coins)),
  };

  try {
    if (mongoose.connection.readyState !== 1) {
      return memoryStore.addScore(cleanEntry);
    }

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
  } catch (error) {
    console.error("Score save failed:", error.message);
    return memoryStore.addScore(cleanEntry);
  }
}

module.exports = { getLeaderboard, addScore };
