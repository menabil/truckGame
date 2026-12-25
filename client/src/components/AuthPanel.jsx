"use client";

import { useEffect, useState } from "react";
import { LogIn, LogOut, UserPlus } from "lucide-react";
import { clearAuth, fetchMe, getStoredAuth, loginUser, registerUser } from "@/lib/authApi";

const INPUT_CLASS =
  "mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950/80 px-2.5 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 outline-none transition focus:border-amber-400/70";

export default function AuthPanel() {
  const [user, setUser] = useState(null);
  const [mode, setMode] = useState("login");
  const [identifier, setIdentifier] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const stored = getStoredAuth();
    setUser(stored.user);
    fetchMe().then((profile) => {
      if (profile) setUser(profile);
    });

    const handleAuth = (event) => {
      setUser(event.detail || null);
    };
    window.addEventListener("truck-game:auth", handleAuth);
    return () => window.removeEventListener("truck-game:auth", handleAuth);
  }, []);

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError("");
    setNotice("");
    setPassword("");
    setConfirmPassword("");
  };

  const handleLogin = async (event) => {
    event.preventDefault();
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const data = await loginUser({ identifier: identifier.trim(), password });
      setUser(data.user);
      setNotice(`Welcome back, ${data.user.username}!`);
      setPassword("");
    } catch (loginError) {
      setError(loginError.message);
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async (event) => {
    event.preventDefault();
    setError("");
    setNotice("");
    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    setBusy(true);
    try {
      const data = await registerUser({
        username: username.trim(),
        email: email.trim(),
        password,
      });
      setUser(data.user);
      setNotice(`Account created for ${data.user.username}!`);
      setPassword("");
      setConfirmPassword("");
    } catch (registerError) {
      setError(registerError.message);
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = () => {
    clearAuth();
    setUser(null);
    setNotice("Logged out");
  };

  return (
    <section
      className="shrink-0 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-3.5"
      aria-label="Account"
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-400">
            Driver Account
          </p>
          <p className="mt-0.5 text-[11px] text-zinc-500">Save your scores with MongoDB</p>
        </div>
        {user ? (
          <span className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
            Logged in
          </span>
        ) : null}
      </div>

      {user ? (
        <div className="mt-3">
          <div className="flex items-center gap-2.5 rounded-xl border border-zinc-800 bg-zinc-950/70 p-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-500/15 text-sm font-bold text-amber-300">
              {String(user.username || "D").slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-zinc-100">{user.username}</p>
              <p className="truncate text-[10px] text-zinc-500">{user.email}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-800/70 px-2 py-1.5 text-[11px] font-semibold text-zinc-200 transition hover:bg-zinc-700"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
          {notice ? <p className="mt-2 text-[11px] text-emerald-300">{notice}</p> : null}
        </div>
      ) : (
        <div className="mt-3">
          <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-zinc-800 bg-zinc-950/70 p-1">
            <button
              type="button"
              onClick={() => switchMode("login")}
              className={`flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-[11px] font-semibold transition ${
                mode === "login"
                  ? "bg-amber-500 text-zinc-950"
                  : "text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
              }`}
            >
              <LogIn className="h-3.5 w-3.5" />
              Login
            </button>
            <button
              type="button"
              onClick={() => switchMode("register")}
              className={`flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-[11px] font-semibold transition ${
                mode === "register"
                  ? "bg-amber-500 text-zinc-950"
                  : "text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" />
              Register
            </button>
          </div>

          {mode === "login" ? (
            <form onSubmit={handleLogin} className="mt-2.5 space-y-2">
              <label className="block">
                <span className="text-[11px] font-medium text-zinc-400">Username or Email</span>
                <input
                  type="text"
                  value={identifier}
                  onChange={(event) => setIdentifier(event.target.value)}
                  placeholder="driver@example.com"
                  autoComplete="username"
                  required
                  className={INPUT_CLASS}
                />
              </label>
              <label className="block">
                <span className="text-[11px] font-medium text-zinc-400">Password</span>
                <input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="••••••"
                  autoComplete="current-password"
                  required
                  className={INPUT_CLASS}
                />
              </label>
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-lg bg-amber-500 px-3 py-2 text-xs font-bold text-zinc-950 transition hover:bg-amber-400 disabled:opacity-60"
              >
                {busy ? "Signing in..." : "Login"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="mt-2.5 space-y-2">
              <label className="block">
                <span className="text-[11px] font-medium text-zinc-400">Username</span>
                <input
                  type="text"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  placeholder="driver_name"
                  autoComplete="username"
                  required
                  className={INPUT_CLASS}
                />
              </label>
              <label className="block">
                <span className="text-[11px] font-medium text-zinc-400">Email</span>
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="driver@example.com"
                  autoComplete="email"
                  required
                  className={INPUT_CLASS}
                />
              </label>
              <label className="block">
                <span className="text-[11px] font-medium text-zinc-400">Password</span>
                <input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="At least 6 characters"
                  autoComplete="new-password"
                  required
                  className={INPUT_CLASS}
                />
              </label>
              <label className="block">
                <span className="text-[11px] font-medium text-zinc-400">Confirm Password</span>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  placeholder="Repeat password"
                  autoComplete="new-password"
                  required
                  className={INPUT_CLASS}
                />
              </label>
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-lg bg-amber-500 px-3 py-2 text-xs font-bold text-zinc-950 transition hover:bg-amber-400 disabled:opacity-60"
              >
                {busy ? "Creating account..." : "Create Account"}
              </button>
            </form>
          )}

          {error ? <p className="mt-2 text-[11px] text-rose-400">{error}</p> : null}
          {notice ? <p className="mt-2 text-[11px] text-emerald-300">{notice}</p> : null}
        </div>
      )}
    </section>
  );
}
