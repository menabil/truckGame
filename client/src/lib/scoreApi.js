import { getAuthHeaders } from "./authApi";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

function encodeInputs(inputs) {
  let binary = "";
  for (let offset = 0; offset < inputs.length; offset += 0x8000) {
    binary += String.fromCharCode(...inputs.subarray(offset, offset + 0x8000));
  }
  return btoa(binary);
}

/**
 * Posts a finished run for server-side replay verification.
 */
export async function postScore({ replay }) {
  if (!replay?.complete || !(replay.inputs instanceof Uint8Array)) {
    throw new Error("This run exceeded the replay verification limit and cannot be submitted.");
  }

  const response = await fetch(`${API_BASE}/api/scores`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify({
      replay: { ...replay, inputs: encodeInputs(replay.inputs) },
    }),
    signal: AbortSignal.timeout(15000),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.error || `Score submission failed (${response.status}).`);
  }
  return data;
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
