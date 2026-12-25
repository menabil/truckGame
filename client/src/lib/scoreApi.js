import { getAuthHeaders, getPlayerName } from "./authApi";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

/**
 * Posts a finished run to the Express API. Silently returns null when offline.
 */
export async function postScore({ playerName, distance, coins }) {
  try {
    const response = await fetch(`${API_BASE}/api/scores`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...getAuthHeaders() },
      body: JSON.stringify({
        playerName: playerName || getPlayerName(),
        distance: Math.max(0, Math.round(Number(distance) || 0)),
        coins: Math.max(0, Math.round(Number(coins) || 0)),
      }),
      signal: AbortSignal.timeout(2500),
    });
    if (!response.ok) return null;
    return await response.json();
  } catch {
    return null;
  }
}

/**
 * Reads the leaderboard. Silently returns an empty list when offline.
 */
export async function getLeaderboard(limit = 10) {
  try {
    const response = await fetch(`${API_BASE}/api/leaderboard?limit=${limit}`, {
      signal: AbortSignal.timeout(2500),
    });
    if (!response.ok) return [];
    const data = await response.json();
    return Array.isArray(data.scores) ? data.scores : [];
  } catch {
    return [];
  }
}
