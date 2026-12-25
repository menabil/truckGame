"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Info, Play, RotateCcw } from "lucide-react";
import { GameEngine } from "@/game/engine";
import { CAMERA, COLORS, DEFAULT_VEHICLE_ID } from "@/game/constants";
import { getLeaderboard, postScore } from "@/lib/scoreApi";

function drawRoundedRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function drawMountainLayer(ctx, offsetX, width, height, color, baselineRatio, amplitude, frequency) {
  const baseline = height * baselineRatio;
  ctx.beginPath();
  ctx.moveTo(0, height);

  for (let x = 0; x <= width + 24; x += 24) {
    const worldX = x + offsetX;
    const ridge =
      Math.abs(Math.sin(worldX * frequency)) * amplitude +
      Math.sin(worldX * frequency * 2.7) * amplitude * 0.25;
    ctx.lineTo(x, baseline - ridge);
  }

  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function drawTerrain(ctx, drawPoints, camera, height) {
  if (drawPoints.length < 2) return;

  const bottomY = camera.y + height + 400;
  ctx.beginPath();
  ctx.moveTo(drawPoints[0].x, drawPoints[0].y);
  for (let i = 1; i < drawPoints.length; i += 1) {
    ctx.lineTo(drawPoints[i].x, drawPoints[i].y);
  }
  ctx.lineTo(drawPoints[drawPoints.length - 1].x, bottomY);
  ctx.lineTo(drawPoints[0].x, bottomY);
  ctx.closePath();

  const groundGradient = ctx.createLinearGradient(0, camera.y, 0, bottomY);
  groundGradient.addColorStop(0, COLORS.GROUND_FILL);
  groundGradient.addColorStop(1, COLORS.GROUND_DEEP);
  ctx.fillStyle = groundGradient;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(drawPoints[0].x, drawPoints[0].y);
  for (let i = 1; i < drawPoints.length; i += 1) {
    ctx.lineTo(drawPoints[i].x, drawPoints[i].y);
  }
  ctx.strokeStyle = COLORS.GROUND_EDGE;
  ctx.lineWidth = 3;
  ctx.stroke();
}

function drawPickups(ctx, pickups, time) {
  for (const pickup of pickups) {
    const bob = Math.sin(time * 0.004 + pickup.index) * 4;
    ctx.save();
    ctx.translate(pickup.x, pickup.y + bob);

    if (pickup.type === "coin") {
      ctx.beginPath();
      ctx.arc(0, 0, pickup.radius, 0, Math.PI * 2);
      ctx.fillStyle = "#facc15";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#ca8a04";
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, pickup.radius * 0.55, 0, Math.PI * 2);
      ctx.strokeStyle = "#fef08a";
      ctx.lineWidth = 2;
      ctx.stroke();
    } else {
      drawRoundedRect(ctx, -12, -15, 24, 30, 4);
      ctx.fillStyle = "#ef4444";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#fca5a5";
      ctx.stroke();

      drawRoundedRect(ctx, -5, -20, 10, 5, 2);
      ctx.fillStyle = "#fca5a5";
      ctx.fill();

      ctx.fillStyle = "#fff7ed";
      ctx.font = "bold 13px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("F", 0, 2);
    }

    ctx.restore();
  }
}

function drawTruck(ctx, truckState) {
  const { chassis, wheels, vehicle } = truckState;
  const { width: chassisWidth, height: chassisHeight } = vehicle.chassisSize;
  const { width: cabWidth, height: cabHeight } = vehicle.cabSize;
  const cabOffsetX = -chassisWidth * 0.14;
  const cabOffsetY = -(chassisHeight / 2 + cabHeight / 2 - 2);

  for (const wheel of wheels) {
    ctx.save();
    ctx.translate(wheel.x, wheel.y);
    ctx.rotate(wheel.angle);

    ctx.beginPath();
    ctx.arc(0, 0, wheel.radius, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.WHEEL;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = COLORS.WHEEL_RIM;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, wheel.radius * 0.48, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.WHEEL_RIM;
    ctx.fill();

    for (let spoke = 0; spoke < 4; spoke += 1) {
      const angle = (spoke * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(angle) * wheel.radius * 0.8, Math.sin(angle) * wheel.radius * 0.8);
      ctx.strokeStyle = COLORS.WHEEL_HUB;
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.WHEEL_HUB;
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(chassis.x, chassis.y);
  ctx.rotate(chassis.angle);

  drawRoundedRect(
    ctx,
    -chassisWidth / 2,
    -chassisHeight / 2,
    chassisWidth,
    chassisHeight,
    5
  );
  ctx.fillStyle = vehicle.color;
  ctx.fill();
  ctx.strokeStyle = COLORS.CHASSIS_DARK;
  ctx.lineWidth = 2;
  ctx.stroke();

  drawRoundedRect(
    ctx,
    cabOffsetX - cabWidth / 2,
    cabOffsetY - cabHeight / 2,
    cabWidth,
    cabHeight,
    5
  );
  ctx.fillStyle = vehicle.cabColor;
  ctx.fill();

  drawRoundedRect(
    ctx,
    cabOffsetX - cabWidth / 2 + 7,
    cabOffsetY - cabHeight / 2 + 5,
    cabWidth - 14,
    cabHeight - 13,
    3
  );
  ctx.fillStyle = COLORS.WINDOW;
  ctx.fill();

  ctx.fillStyle = COLORS.WHEEL_HUB;
  ctx.fillRect(chassisWidth / 2 - 10, -chassisHeight / 2 - 5, 8, 5);
  ctx.restore();
}

function drawScene(ctx, engine, width, height, time) {
  const { camera, truck } = engine.getState();

  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, COLORS.SKY_TOP);
  sky.addColorStop(1, COLORS.SKY_BOTTOM);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  drawMountainLayer(
    ctx,
    camera.x * CAMERA.PARALLAX_FACTOR,
    width,
    height,
    COLORS.MOUNTAIN_FAR,
    0.46,
    68,
    0.0025
  );
  drawMountainLayer(
    ctx,
    camera.x * CAMERA.PARALLAX_FACTOR * 1.6,
    width,
    height,
    COLORS.MOUNTAIN_NEAR,
    0.62,
    44,
    0.0042
  );

  ctx.save();
  ctx.translate(-camera.x, -camera.y);
  drawTerrain(ctx, engine.getDrawPoints(), camera, height);
  drawPickups(ctx, engine.getPickups(), time);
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
  onAboutClick,
  input,
  resetToken = 0,
  paused = false,
  status = "ready",
}) {
  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  const onStateChangeRef = useRef(onStateChange);
  const onGameOverRef = useRef(onGameOver);
  const onLeaderboardRef = useRef(onLeaderboard);
  const [overlay, setOverlay] = useState({ reason: null, distanceMeters: 0, coins: 0 });
  const [leaderboard, setLeaderboard] = useState([]);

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

    const publishLeaderboard = (scores) => {
      setLeaderboard(scores);
      window.dispatchEvent(new CustomEvent("truck-game:leaderboard", { detail: scores }));
      if (onLeaderboardRef.current) onLeaderboardRef.current(scores);
    };

    const engine = new GameEngine({
      canvasWidth: canvas.clientWidth || 800,
      canvasHeight: canvas.clientHeight || 480,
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
          playerName: "Driver",
          distance: state.distanceMeters,
          coins: state.coins,
        }).then(() => getLeaderboard(5).then(publishLeaderboard));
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
      const width = Math.max(1, rect.width);
      const height = Math.max(1, rect.height);
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      engine.setViewport(width, height);
    };

    resize();
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", handleBlur);
    window.addEventListener("truck-game:start", handleStart);
    window.addEventListener("truck-game:vehicle", handleVehicleChange);
    getLeaderboard(5).then(publishLeaderboard);

    let animationFrameId = 0;
    let lastTime = 0;

    const frame = (timestamp) => {
      const delta = lastTime === 0 ? 1000 / 60 : timestamp - lastTime;
      lastTime = timestamp;

      engine.step(delta);
      drawScene(context, engine, canvas.clientWidth, canvas.clientHeight, timestamp);
      animationFrameId = window.requestAnimationFrame(frame);
    };

    animationFrameId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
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
    engineRef.current.setPointerFlag("gas", Boolean(input?.throttle || input?.gas));
    engineRef.current.setPointerFlag("brake", Boolean(input?.brake));
  }, [input]);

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
    else engineRef.current?.resume();
  };

  const emitPlayAgain = () => {
    if (onRestart) onRestart();
    else engineRef.current?.restart();
    window.requestAnimationFrame(emitStart);
  };

  const reasonLabel =
    overlay.reason === "flipped"
      ? "The truck flipped over"
      : overlay.reason === "out_of_fuel"
        ? "Fuel tank ran dry"
        : overlay.reason === "wrecked"
          ? "The hull took too much damage"
          : "Run complete";

  return (
    <div className="relative h-[420px] w-full overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 shadow-2xl shadow-black/60 lg:h-full lg:min-h-0">
      <canvas
        ref={canvasRef}
        aria-label="Truck hill climb game canvas"
        className="block h-full w-full"
      />

      <button
        type="button"
        onClick={onAboutClick}
        className="absolute right-3 top-3 z-30 inline-flex items-center gap-1.5 rounded-full border border-zinc-700/80 bg-zinc-950/80 px-3 py-1.5 text-xs font-semibold text-zinc-200 backdrop-blur transition hover:border-amber-400/60 hover:text-amber-300"
      >
        <Info className="h-3.5 w-3.5" />
        About
      </button>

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
