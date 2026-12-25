const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
const TOKEN_KEY = "truck-game-token";
const USER_KEY = "truck-game-user";

function emitAuth(user) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("truck-game:auth", { detail: user }));
}

export function getStoredAuth() {
  if (typeof window === "undefined") return { token: null, user: null };
  try {
    const token = window.localStorage.getItem(TOKEN_KEY);
    const rawUser = window.localStorage.getItem(USER_KEY);
    const user = rawUser ? JSON.parse(rawUser) : null;
    return { token, user };
  } catch {
    return { token: null, user: null };
  }
}

export function saveAuth({ token, user }) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(TOKEN_KEY, token);
    window.localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch {
    // Storage unavailable — keep session-only auth.
  }
  emitAuth(user);
}

export function clearAuth() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(TOKEN_KEY);
    window.localStorage.removeItem(USER_KEY);
  } catch {
    // Ignore unavailable storage.
  }
  emitAuth(null);
}

export function getAuthHeaders() {
  const { token } = getStoredAuth();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export function getPlayerName() {
  const { user } = getStoredAuth();
  return user?.username || "Driver";
}

async function requestAuth(path, body) {
  const response = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(4000),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || "Request failed");
  }
  saveAuth(data);
  return data;
}

export function registerUser({ username, email, password }) {
  return requestAuth("/api/auth/register", { username, email, password });
}

export function loginUser({ identifier, password }) {
  return requestAuth("/api/auth/login", { identifier, password });
}

export async function fetchMe() {
  const { token } = getStoredAuth();
  if (!token) return null;

  try {
    const response = await fetch(`${API_BASE}/api/auth/me`, {
      headers: getAuthHeaders(),
      signal: AbortSignal.timeout(3000),
    });
    if (response.status === 401) {
      clearAuth();
      return null;
    }
    if (!response.ok) return getStoredAuth().user;
    const data = await response.json();
    if (data.user) saveAuth({ token, user: data.user });
    return data.user || null;
  } catch {
    return getStoredAuth().user;
  }
}
