"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Fuel, Heart, Play, RotateCcw } from "lucide-react";
import { GameEngine } from "@/game/engine";
import { drawTruck } from "@/game/truck";
import { DEFAULT_VEHICLE_ID } from "@/game/constants";
import { getLeaderboard, postScore } from "@/lib/scoreApi";
import { useAuthUser } from "@/lib/useAuthUser";

function drawScene(ctx, engine, width, height) {
  const { camera, truck } = engine.getState();
  engine.drawTerrain(ctx, width, height);

  ctx.save();
  ctx.translate(-camera.x, -camera.y);
  drawTruck(ctx, truck);
  ctx.restore();
}

export default function TruckCanvas({
  onStateChange,
  onGameOver,
  onLeaderboard,
  onStart,
  onResume,
  onRestart,
  resetToken = 0,
  paused = false,
  status = "ready",
  fuel = 100,
  health = 100,
}) {
  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  const onStateChangeRef = useRef(onStateChange);
  const onGameOverRef = useRef(onGameOver);
  const onLeaderboardRef = useRef(onLeaderboard);
  const [overlay, setOverlay] = useState({ reason: null, distanceMeters: 0, coins: 0 });
  const [leaderboard, setLeaderboard] = useState([]);
  const user = useAuthUser();
  const userRef = useRef(user);

  useEffect(() => {
    onStateChangeRef.current = onStateChange;
  }, [onStateChange]);

  useEffect(() => {
    onGameOverRef.current = onGameOver;
  }, [onGameOver]);

  useEffect(() => {
    onLeaderboardRef.current = onLeaderboard;
  }, [onLeaderboard]);

  useEffect(() => {
    userRef.current = user;
    let active = true;
    if (!user) {
      setLeaderboard([]);
    } else {
      getLeaderboard(5).then((scores) => {
        if (!active) return;
        setLeaderboard(scores);
        window.dispatchEvent(new CustomEvent("truck-game:leaderboard", { detail: scores }));
      });
    }

    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    const handleLeaderboardEvent = (event) => {
      const scores = Array.isArray(event.detail) ? event.detail : [];
      setLeaderboard(scores);
    };
    window.addEventListener("truck-game:leaderboard", handleLeaderboardEvent);
    return () => window.removeEventListener("truck-game:leaderboard", handleLeaderboardEvent);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const context = canvas.getContext("2d");
    if (!context) return undefined;

    let active = true;
    const publishLeaderboard = (scores) => {
      if (!active) return;
      setLeaderboard(scores);
      window.dispatchEvent(new CustomEvent("truck-game:leaderboard", { detail: scores }));
      if (onLeaderboardRef.current) onLeaderboardRef.current(scores);
    };

    const engine = new GameEngine({
      canvasWidth: canvas.clientWidth || 800,
      canvasHeight: canvas.clientHeight || 480,
      selectedVehicleId: DEFAULT_VEHICLE_ID,
      onStateChange: (state) => {
        if (onStateChangeRef.current) onStateChangeRef.current(state);
        setOverlay((previous) =>
          previous.reason === state.reason &&
          previous.distanceMeters === state.distanceMeters &&
          previous.coins === state.coins
            ? previous
            : {
                reason: state.reason,
                distanceMeters: state.distanceMeters,
                coins: state.coins,
              }
        );
        window.dispatchEvent(new CustomEvent("truck-game:telemetry", { detail: state }));
      },
      onGameOver: (state) => {
        if (onGameOverRef.current) onGameOverRef.current(state);
        postScore({
          distance: state.distanceMeters,
          coins: state.coins,
        }).then(() => {
          if (active && userRef.current) getLeaderboard(5).then(publishLeaderboard);
        });
      },
    });
    engineRef.current = engine;

    const handleKeyDown = (event) => {
      if (engine.handleKeyDown(event.code)) event.preventDefault();
    };
    const handleKeyUp = (event) => {
      if (engine.handleKeyUp(event.code)) event.preventDefault();
    };
    const handleBlur = () => engine.clearKeyboard();
    const handleStart = () => engine.start();
    const handleVehicleChange = (event) => {
      if (event.detail) engine.setVehicle(event.detail);
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(1, Math.round(rect.width));
      const height = Math.max(1, Math.round(rect.height));
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      engine.setViewport(width, height);
      drawScene(context, engine, width, height);
    };

    resize();
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    window.addEventListener("resize", resize);

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", handleBlur);
    window.addEventListener("truck-game:start", handleStart);
    window.addEventListener("truck-game:vehicle", handleVehicleChange);
    if (userRef.current) getLeaderboard(5).then(publishLeaderboard);

    let animationFrameId = 0;
    let lastTime = 0;

    const frame = (timestamp) => {
      const delta = lastTime === 0 ? 1000 / 60 : timestamp - lastTime;
      lastTime = timestamp;

      engine.step(delta);
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      drawScene(context, engine, width, height);
      animationFrameId = window.requestAnimationFrame(frame);
    };

    animationFrameId = window.requestAnimationFrame(frame);

    return () => {
      active = false;
      window.cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", handleBlur);
      window.removeEventListener("truck-game:start", handleStart);
      window.removeEventListener("truck-game:vehicle", handleVehicleChange);
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!engineRef.current) return;
    if (paused) engineRef.current.pause();
    else engineRef.current.resume();
  }, [paused]);

  useEffect(() => {
    if (resetToken > 0 && engineRef.current) {
      engineRef.current.restart();
    }
  }, [resetToken]);

  const emitStart = () => {
    if (onStart) onStart();
    else window.dispatchEvent(new CustomEvent("truck-game:start"));
  };

  const emitResume = () => {
    if (onResume) onResume();
    engineRef.current?.resume();
  };

  const emitPlayAgain = () => {
    if (onRestart) onRestart();
    else engineRef.current?.restart();
    window.requestAnimationFrame(emitStart);
  };

  const fuelPercent = Math.max(0, Math.min(100, Number(fuel) || 0));
  const healthPercent = Math.max(0, Math.min(100, Number(health) || 0));

  const reasonLabel =
    overlay.reason === "flipped"
      ? "The truck flipped over"
      : overlay.reason === "out_of_fuel"
        ? "Fuel tank ran dry"
        : overlay.reason === "wrecked"
          ? "The hull took too much damage"
          : "Run complete";

  return (
    <div className="absolute inset-0 min-w-0 overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 shadow-2xl shadow-black/60">
      <canvas
        ref={canvasRef}
        aria-label="Truck hill climb game canvas"
        className="block h-full w-full"
      />

      <div className="pointer-events-none absolute inset-x-0 bottom-2 z-10 px-2 text-center text-[10px] leading-4 text-white/75 sm:text-xs sm:leading-5">
        D / ArrowRight: Gas · A / ArrowLeft: Brake &amp; Tilt · R: Restart · Space / P: Pause
      </div>

      <div className="pointer-events-none absolute left-3 top-3 z-30 w-36 rounded-xl border border-zinc-700/70 bg-zinc-950/80 p-2.5 backdrop-blur">
        <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
          <span className="flex items-center gap-1">
            <Fuel className="h-3 w-3 text-amber-400" />
            Fuel
          </span>
          <span className="tabular-nums text-zinc-200">{fuelPercent}%</span>
        </div>
        <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-zinc-800">
          <div
            className="h-full rounded-full bg-amber-500 transition-[width] duration-150"
            style={{ width: `${fuelPercent}%` }}
          />
        </div>
      </div>

      <div className="pointer-events-none absolute right-3 top-3 z-30 w-36 rounded-xl border border-zinc-700/70 bg-zinc-950/80 p-2.5 backdrop-blur">
        <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
          <span className="flex items-center gap-1">
            <Heart className="h-3 w-3 text-rose-400" />
            Hull
          </span>
          <span className="tabular-nums text-zinc-200">{healthPercent}%</span>
        </div>
        <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-zinc-800">
          <div
            className="h-full rounded-full bg-rose-500 transition-[width] duration-150"
            style={{ width: `${healthPercent}%` }}
          />
        </div>
      </div>

      {status === "ready" ? (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-zinc-950/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-zinc-800 bg-zinc-900/95 p-6 text-center shadow-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-400">
              Hill Climb Challenge
            </p>
            <h2 className="mt-2 text-2xl font-bold text-zinc-100">Ready to Roll</h2>
            <p className="mt-2 text-sm text-zinc-400">
              Climb the hills, grab coins and fuel cans, and avoid flipping the truck.
            </p>
            <button
              type="button"
              onClick={emitStart}
              className="mt-6 inline-flex items-center justify-center gap-2 rounded-lg bg-amber-500 px-6 py-3 text-sm font-bold text-zinc-950 transition hover:bg-amber-400"
            >
              <Play className="h-4 w-4" />
              Start Drive
            </button>
          </div>
        </div>
      ) : null}

      {status === "paused" ? (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-zinc-950/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-zinc-800 bg-zinc-900/95 p-6 text-center shadow-2xl">
            <h2 className="text-2xl font-bold text-zinc-100">Paused</h2>
            <p className="mt-2 text-sm text-zinc-400">Take a breather before the next climb.</p>
            <button
              type="button"
              onClick={emitResume}
              className="mt-6 inline-flex items-center justify-center gap-2 rounded-lg bg-amber-500 px-6 py-3 text-sm font-bold text-zinc-950 transition hover:bg-amber-400"
            >
              <Play className="h-4 w-4" />
              Resume
            </button>
          </div>
        </div>
      ) : null}

      {status === "gameOver" ? (
        <div className="absolute inset-0 z-20 flex items-center justify-center overflow-y-auto bg-zinc-950/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-zinc-800 bg-zinc-900/95 p-6 text-center shadow-2xl">
            <AlertTriangle className="mx-auto h-8 w-8 text-amber-400" />
            <h2 className="mt-2 text-2xl font-bold text-zinc-100">Game Over</h2>
            <p className="mt-1 text-sm text-zinc-400">{reasonLabel}</p>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-zinc-800 bg-zinc-950/70 p-3">
                <p className="text-xs uppercase tracking-wider text-zinc-500">Distance</p>
                <p className="mt-1 text-xl font-bold tabular-nums text-zinc-100">
                  {overlay.distanceMeters} m
                </p>
              </div>
              <div className="rounded-lg border border-zinc-800 bg-zinc-950/70 p-3">
                <p className="text-xs uppercase tracking-wider text-zinc-500">Coins</p>
                <p className="mt-1 text-xl font-bold tabular-nums text-yellow-400">
                  {overlay.coins}
                </p>
              </div>
            </div>

            {user ? (
              <div className="mt-4 space-y-1.5 rounded-lg border border-zinc-800 bg-zinc-950/70 p-3 text-left">
                <p className="text-xs font-semibold uppercase tracking-wider text-amber-400">
                  Leaderboard
                </p>
                <div className="flex justify-between text-xs text-zinc-300">
                  <span>1. {leaderboard[0]?.playerName || "—"}</span>
                  <span>{leaderboard[0] ? `${leaderboard[0].distance} m` : ""}</span>
                </div>
                <div className="flex justify-between text-xs text-zinc-400">
                  <span>2. {leaderboard[1]?.playerName || "—"}</span>
                  <span>{leaderboard[1] ? `${leaderboard[1].distance} m` : ""}</span>
                </div>
                <div className="flex justify-between text-xs text-zinc-400">
                  <span>3. {leaderboard[2]?.playerName || "—"}</span>
                  <span>{leaderboard[2] ? `${leaderboard[2].distance} m` : ""}</span>
                </div>
              </div>
            ) : null}

            <button
              type="button"
              onClick={emitPlayAgain}
              className="mt-6 inline-flex items-center justify-center gap-2 rounded-lg bg-amber-500 px-6 py-3 text-sm font-bold text-zinc-950 transition hover:bg-amber-400"
            >
              <RotateCcw className="h-4 w-4" />
              Play Again
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
