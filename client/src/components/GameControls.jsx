"use client";

import {
  ArrowDown,
  ArrowUp,
  Keyboard,
  Pause,
  Play,
  RotateCcw,
  Zap,
} from "lucide-react";

export default function GameControls({
  telemetry = {},
  onThrottleChange,
  onBrakeChange,
  onReset,
  onTogglePause,
  onStart,
}) {
  const { status = "ready" } = telemetry;
  const isPaused = status === "paused";
  const isReady = status === "ready";
  const isGameOver = status === "gameOver";

  const emitStart = () => {
    if (onStart) onStart();
    else window.dispatchEvent(new CustomEvent("truck-game:start"));
  };

  return (
    <section
      className="shrink-0 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-3"
      aria-label="Game controls"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
          <Zap className="h-3.5 w-3.5 text-amber-400" />
          <span>Controls</span>
        </div>
        <span className="hidden items-center gap-1.5 text-[11px] text-zinc-500 sm:inline-flex">
          <Keyboard className="h-3.5 w-3.5" />
          Right / D to gas, Left / A to brake, Down / S to reverse, R to restart
        </span>
      </div>

      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-stretch">
        <button
          type="button"
          onPointerDown={() => onThrottleChange?.(true)}
          onPointerUp={() => onThrottleChange?.(false)}
          onPointerLeave={() => onThrottleChange?.(false)}
          onPointerCancel={() => onThrottleChange?.(false)}
          className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-3 text-sm font-semibold text-amber-300 transition hover:bg-amber-500/25 active:bg-amber-500/35 select-none"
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
          className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-zinc-700 bg-zinc-800/80 px-3 py-3 text-sm font-semibold text-zinc-200 transition hover:bg-zinc-700 active:bg-zinc-600 select-none"
        >
          <ArrowDown className="h-4 w-4" />
          Brake
        </button>

        <button
          type="button"
          onClick={isReady ? emitStart : onTogglePause}
          disabled={isGameOver}
          className="flex items-center justify-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800/60 px-3 py-2.5 text-xs font-semibold text-zinc-200 transition hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-50 sm:min-w-[92px]"
        >
          {isPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
          {isReady ? "Start" : isPaused ? "Resume" : isGameOver ? "Game Over" : "Pause"}
        </button>

        <button
          type="button"
          onClick={onReset}
          className="flex items-center justify-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800/60 px-3 py-2.5 text-xs font-semibold text-zinc-200 transition hover:bg-zinc-700 sm:min-w-[92px]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Restart
        </button>
      </div>

      <p className="mt-2 text-[11px] text-zinc-500 sm:hidden">
        Right / D to gas, Left / A to brake, Down / S to reverse, R to restart
      </p>
    </section>
  );
}
