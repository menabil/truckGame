const { randomUUID } = require("crypto");

// Placeholder leaderboard data until a persistent database is wired up.
let scores = [
  { id: "seed-1", playerName: "Iron Hauler", distance: 184, coins: 12, createdAt: "2026-01-01T00:00:00.000Z" },
  { id: "seed-2", playerName: "Dirt Runner", distance: 129, coins: 8, createdAt: "2026-01-01T00:00:00.000Z" },
  { id: "seed-3", playerName: "Canyon Climber", distance: 76, coins: 4, createdAt: "2026-01-01T00:00:00.000Z" },
];

function sortScores() {
  scores.sort((a, b) => b.distance - a.distance || b.coins - a.coins);
}

function getLeaderboard(limit = 10) {
  const max = Math.max(1, Math.min(100, Number(limit) || 10));
  sortScores();
  return scores.slice(0, max).map((entry) => ({ ...entry }));
}

function addScore({ playerName, distance, coins = 0 }) {
  const entry = {
    id: randomUUID(),
    playerName: String(playerName).trim().slice(0, 32),
    distance: Math.round(Number(distance)),
    coins: Math.round(Number(coins)),
    createdAt: new Date().toISOString(),
  };

  scores.push(entry);
  sortScores();
  return { ...entry };
}

function clearScores() {
  scores = [];
}

module.exports = {
  getLeaderboard,
  addScore,
  clearScores,
};
