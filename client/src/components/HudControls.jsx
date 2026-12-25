"use client";

import { useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Coins,
  Fuel,
  Gauge,
  Heart,
  Keyboard,
  Pause,
  Play,
  RotateCcw,
  Route,
  Server,
  Trophy,
  Zap,
} from "lucide-react";
import { DEFAULT_VEHICLE_ID, VEHICLES } from "@/game/constants";
import { getLeaderboard } from "@/lib/scoreApi";
import { useAuthUser } from "@/lib/useAuthUser";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
const BEST_KEY = "truck-game-best-distance";

export default function HudControls({
  telemetry = {},
  onThrottleChange,
  onBrakeChange,
  onReset,
  onTogglePause,
  onStart,
}) {
  const [extra, setExtra] = useState({
    best: 0,
    backendOnline: false,
    leaderboard: [],
  });
  const [selectedVehicleId, setSelectedVehicleId] = useState(DEFAULT_VEHICLE_ID);
  const user = useAuthUser();

  useEffect(() => {
    const handleTelemetry = (event) => {
      const state = event.detail ?? {};
      if (state.vehicleId) {
        setSelectedVehicleId((current) => (current === state.vehicleId ? current : state.vehicleId));
      }
      if (state.status !== "gameOver") return;
      try {
        const stored = Number(window.localStorage.getItem(BEST_KEY)) || 0;
        const nextBest = Math.max(stored, Number(state.distanceMeters) || 0);
        window.localStorage.setItem(BEST_KEY, String(nextBest));
        setExtra((previous) => ({ ...previous, best: Math.max(previous.best, nextBest) }));
      } catch {
        // Local storage unavailable — keep session-only best.
      }
    };

    window.addEventListener("truck-game:telemetry", handleTelemetry);

    try {
      const stored = Number(window.localStorage.getItem(BEST_KEY)) || 0;
      setExtra((previous) => ({ ...previous, best: stored }));
    } catch {
      // Ignore unavailable storage.
    }

    fetch(`${API_BASE}/health`, { signal: AbortSignal.timeout(1500) })
      .then((response) => {
        if (response.ok) setExtra((previous) => ({ ...previous, backendOnline: true }));
      })
      .catch(() => {
        // Backend offline — silent fallback.
      });

    return () => {
      window.removeEventListener("truck-game:telemetry", handleTelemetry);
    };
  }, []);

  useEffect(() => {
    if (!user) {
      setExtra((previous) => ({ ...previous, leaderboard: [] }));
      return undefined;
    }

    const applyLeaderboard = (scores) => {
      const list = Array.isArray(scores) ? scores : [];
      setExtra((previous) => ({ ...previous, leaderboard: list }));
    };
    const handleLeaderboard = (event) => applyLeaderboard(event.detail);

    window.addEventListener("truck-game:leaderboard", handleLeaderboard);
    getLeaderboard(5).then(applyLeaderboard);

    return () => window.removeEventListener("truck-game:leaderboard", handleLeaderboard);
  }, [user]);

  const {
    speedKmh = 0,
    distanceMeters = 0,
    score = 0,
    coins = 0,
    fuel = 100,
    health = 100,
    status = "ready",
  } = telemetry;

  const { leaderboard, backendOnline } = extra;
  const best = Math.max(
    extra.best,
    user ? Number(leaderboard[0]?.distance) || 0 : 0
  );
  const fuelPercent = Math.max(0, Math.min(100, fuel));
  const healthPercent = Math.max(0, Math.min(100, health));
  const isPaused = status === "paused";
  const isReady = status === "ready";

  const emitStart = () => {
    if (onStart) onStart();
    else window.dispatchEvent(new CustomEvent("truck-game:start"));
  };

  const handleVehicleSelect = (vehicleId) => {
    setSelectedVehicleId(vehicleId);
    window.dispatchEvent(new CustomEvent("truck-game:vehicle", { detail: vehicleId }));
  };

  return (
    <aside
      className="flex flex-col gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-4 lg:h-full lg:min-h-0 lg:overflow-y-auto"
      aria-label="Game dashboard"
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-400">
            Hill Climb
          </p>
          <h2 className="text-lg font-bold text-zinc-100">Dash &amp; Garage</h2>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${
            backendOnline
              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
              : "border-amber-500/40 bg-amber-500/10 text-amber-300"
          }`}
        >
          <Server className="h-3 w-3" />
          {backendOnline ? "API online" : "Offline"}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-zinc-400">
            <Gauge className="h-3.5 w-3.5 text-amber-400" />
            <span>Speed</span>
          </div>
          <p className="mt-1.5 text-xl font-bold tabular-nums text-zinc-100">
            {speedKmh}
            <span className="ml-1 text-xs font-medium text-zinc-500">km/h</span>
          </p>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-zinc-400">
            <Route className="h-3.5 w-3.5 text-sky-400" />
            <span>Distance</span>
          </div>
          <p className="mt-1.5 text-xl font-bold tabular-nums text-zinc-100">
            {distanceMeters}
            <span className="ml-1 text-xs font-medium text-zinc-500">m</span>
          </p>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-zinc-400">
            <Coins className="h-3.5 w-3.5 text-yellow-400" />
            <span>Coins</span>
          </div>
          <p className="mt-1.5 text-xl font-bold tabular-nums text-zinc-100">{coins}</p>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-zinc-400">
            <Trophy className="h-3.5 w-3.5 text-emerald-400" />
            <span>Score</span>
          </div>
          <p className="mt-1.5 text-xl font-bold tabular-nums text-zinc-100">{score}</p>
        </div>

        <div className="col-span-2 rounded-xl border border-zinc-800 bg-zinc-950/70 p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-zinc-400">
            <Trophy className="h-3.5 w-3.5 text-amber-400" />
            <span>Best Distance</span>
          </div>
          <p className="mt-1.5 text-xl font-bold tabular-nums text-amber-300">
            {best}
            <span className="ml-1 text-xs font-medium text-zinc-500">m</span>
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-3">
        <div className="flex items-center justify-between text-[11px] font-medium uppercase tracking-wider text-zinc-400">
          <span className="flex items-center gap-1.5">
            <Fuel className="h-3.5 w-3.5 text-amber-400" />
            Fuel
          </span>
          <span className="tabular-nums text-zinc-300">{fuelPercent}%</span>
        </div>
        <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-zinc-800">
          <div
            className="h-full rounded-full bg-amber-500 transition-[width] duration-150"
            style={{ width: `${fuelPercent}%` }}
          />
        </div>

        <div className="mt-3 flex items-center justify-between text-[11px] font-medium uppercase tracking-wider text-zinc-400">
          <span className="flex items-center gap-1.5">
            <Heart className="h-3.5 w-3.5 text-rose-400" />
            Hull
          </span>
          <span className="tabular-nums text-zinc-300">{healthPercent}%</span>
        </div>
        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-zinc-800">
          <div
            className="h-full rounded-full bg-rose-500 transition-[width] duration-150"
            style={{ width: `${healthPercent}%` }}
          />
        </div>
      </div>

      <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-3">
        <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-zinc-400">
          <Zap className="h-3.5 w-3.5 text-amber-400" />
          <span>Controls</span>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onPointerDown={() => onThrottleChange?.(true)}
            onPointerUp={() => onThrottleChange?.(false)}
            onPointerLeave={() => onThrottleChange?.(false)}
            onPointerCancel={() => onThrottleChange?.(false)}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/15 px-2 py-3 text-sm font-semibold text-amber-300 transition hover:bg-amber-500/25 active:bg-amber-500/35 select-none"
          >
            <ArrowUp className="h-4 w-4" />
            Gas
          </button>

          <button
            type="button"
            onPointerDown={() => onBrakeChange?.(true)}
            onPointerUp={() => onBrakeChange?.(false)}
            onPointerLeave={() => onBrakeChange?.(false)}
            onPointerCancel={() => onBrakeChange?.(false)}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800/80 px-2 py-3 text-sm font-semibold text-zinc-200 transition hover:bg-zinc-700 active:bg-zinc-600 select-none"
          >
            <ArrowDown className="h-4 w-4" />
            Brake
          </button>
        </div>

        <div className="mt-2 grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={isReady ? emitStart : onTogglePause}
            className="flex items-center justify-center gap-1 rounded-lg border border-zinc-700 bg-zinc-800/60 px-2 py-2 text-xs font-medium text-zinc-200 transition hover:bg-zinc-700"
          >
            {isPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            {isReady ? "Start" : isPaused ? "Resume" : "Pause"}
          </button>

          <button
            type="button"
            onClick={onReset}
            className="flex items-center justify-center gap-1 rounded-lg border border-zinc-700 bg-zinc-800/60 px-2 py-2 text-xs font-medium text-zinc-200 transition hover:bg-zinc-700"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restart
          </button>

          <div className="flex items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900/80 px-2 py-2 text-[11px] text-zinc-400">
            R = reset
          </div>
        </div>

        <div className="mt-3 flex items-start gap-2 rounded-lg border border-zinc-800 bg-zinc-900/60 px-2.5 py-2 text-[11px] text-zinc-400">
          <Keyboard className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-500" />
          <span>Right / D to gas, Left / A to brake, R to restart</span>
        </div>
      </div>

      <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-3">
        <div className="flex items-center justify-between">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-400">
            Garage / Vehicles
          </p>
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
            All FREE
          </span>
        </div>

        <div className="mt-2 space-y-2">
          <button
            type="button"
            onClick={() => handleVehicleSelect(VEHICLES[0].id)}
            className={`flex w-full items-center gap-2.5 rounded-lg border px-2.5 py-2 transition ${
              selectedVehicleId === VEHICLES[0].id
                ? "border-amber-500/60 bg-amber-500/10"
                : "border-zinc-800 bg-zinc-900/60 hover:border-zinc-700"
            }`}
          >
            <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: VEHICLES[0].color }} />
            <span className="flex-1 text-left">
              <span className="block text-xs font-semibold text-zinc-100">{VEHICLES[0].name}</span>
              <span className="block text-[10px] text-zinc-400">{VEHICLES[0].tagline}</span>
            </span>
            <span className="rounded border border-emerald-500/40 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
              FREE
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleVehicleSelect(VEHICLES[1].id)}
            className={`flex w-full items-center gap-2.5 rounded-lg border px-2.5 py-2 transition ${
              selectedVehicleId === VEHICLES[1].id
                ? "border-amber-500/60 bg-amber-500/10"
                : "border-zinc-800 bg-zinc-900/60 hover:border-zinc-700"
            }`}
          >
            <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: VEHICLES[1].color }} />
            <span className="flex-1 text-left">
              <span className="block text-xs font-semibold text-zinc-100">{VEHICLES[1].name}</span>
              <span className="block text-[10px] text-zinc-400">{VEHICLES[1].tagline}</span>
            </span>
            <span className="rounded border border-emerald-500/40 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
              FREE
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleVehicleSelect(VEHICLES[2].id)}
            className={`flex w-full items-center gap-2.5 rounded-lg border px-2.5 py-2 transition ${
              selectedVehicleId === VEHICLES[2].id
                ? "border-amber-500/60 bg-amber-500/10"
                : "border-zinc-800 bg-zinc-900/60 hover:border-zinc-700"
            }`}
          >
            <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: VEHICLES[2].color }} />
            <span className="flex-1 text-left">
              <span className="block text-xs font-semibold text-zinc-100">{VEHICLES[2].name}</span>
              <span className="block text-[10px] text-zinc-400">{VEHICLES[2].tagline}</span>
            </span>
            <span className="rounded border border-emerald-500/40 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
              FREE
            </span>
          </button>
        </div>
      </div>

      {user ? (
        <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-400">
            Leaderboard
          </p>

          <div className="mt-2 space-y-1.5">
            <div className="flex justify-between text-xs text-zinc-200">
              <span>1. {leaderboard[0]?.playerName || "—"}</span>
              <span>{leaderboard[0] ? `${leaderboard[0].distance} m · ${leaderboard[0].coins}c` : ""}</span>
            </div>
            <div className="flex justify-between text-xs text-zinc-300">
              <span>2. {leaderboard[1]?.playerName || "—"}</span>
              <span>{leaderboard[1] ? `${leaderboard[1].distance} m · ${leaderboard[1].coins}c` : ""}</span>
            </div>
            <div className="flex justify-between text-xs text-zinc-300">
              <span>3. {leaderboard[2]?.playerName || "—"}</span>
              <span>{leaderboard[2] ? `${leaderboard[2].distance} m · ${leaderboard[2].coins}c` : ""}</span>
            </div>
            <div className="flex justify-between text-xs text-zinc-400">
              <span>4. {leaderboard[3]?.playerName || "—"}</span>
              <span>{leaderboard[3] ? `${leaderboard[3].distance} m · ${leaderboard[3].coins}c` : ""}</span>
            </div>
            <div className="flex justify-between text-xs text-zinc-400">
              <span>5. {leaderboard[4]?.playerName || "—"}</span>
              <span>{leaderboard[4] ? `${leaderboard[4].distance} m · ${leaderboard[4].coins}c` : ""}</span>
            </div>
          </div>
        </div>
      ) : null}
    </aside>
  );
}
