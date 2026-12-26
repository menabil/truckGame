"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { LogIn } from "lucide-react";
import TruckCanvas from "@/components/TruckCanvas";
import GameControls from "@/components/GameControls";
import HudControls from "@/components/HudControls";

const PLACEHOLDER_TELEMETRY = {
  speedKmh: 0,
  distanceMeters: 0,
  score: 0,
  coins: 0,
  fuel: 100,
  health: 100,
  status: "ready",
  reason: null,
};

export default function HomePage() {
  const [telemetry, setTelemetry] = useState(PLACEHOLDER_TELEMETRY);
  const [paused, setPaused] = useState(false);
  const [resetToken, setResetToken] = useState(0);

  const handleStateChange = useCallback((snapshot) => {
    setPaused(snapshot.status === "paused");
    setTelemetry((previous) => {
      if (
        previous.speedKmh === snapshot.speedKmh &&
        previous.distanceMeters === snapshot.distanceMeters &&
        previous.score === snapshot.score &&
        previous.coins === snapshot.coins &&
        previous.fuel === snapshot.fuel &&
        previous.health === snapshot.health &&
        previous.status === snapshot.status &&
        previous.reason === snapshot.reason
      ) {
        return previous;
      }

      return {
        speedKmh: snapshot.speedKmh,
        distanceMeters: snapshot.distanceMeters,
        score: snapshot.score,
        coins: snapshot.coins,
        fuel: snapshot.fuel,
        health: snapshot.health,
        status: snapshot.status,
        reason: snapshot.reason,
      };
    });
  }, []);

  const handleReset = useCallback(() => {
    setPaused(false);
    setTelemetry(PLACEHOLDER_TELEMETRY);
    setResetToken((current) => current + 1);
  }, []);

  const handleStart = useCallback(() => {
    setPaused(false);
    window.dispatchEvent(new CustomEvent("truck-game:start"));
  }, []);

  const handleResume = useCallback(() => {
    setPaused(false);
  }, []);

  const handleTogglePause = useCallback(() => {
    if (telemetry.status === "running") setPaused(true);
    else if (telemetry.status === "paused") setPaused(false);
  }, [telemetry.status]);

  const handlePointerInput = useCallback((flag, pressed) => {
    window.dispatchEvent(
      new CustomEvent("truck-game:pointer", { detail: { flag, pressed } })
    );
  }, []);
  const handleThrottleChange = useCallback(
    (pressed) => handlePointerInput("gas", pressed),
    [handlePointerInput]
  );
  const handleBrakeChange = useCallback(
    (pressed) => handlePointerInput("brake", pressed),
    [handlePointerInput]
  );

  return (
    <>
      <style>{`
        @media (min-width: 1024px) {
          html, body { height: 100vh; height: 100dvh; overflow: hidden; }
          body > main { flex: 1 1 auto; min-height: 0; overflow: hidden; }
        }
      `}</style>
      <div className="mx-auto flex w-full max-w-7xl flex-col px-3 py-3 sm:px-6 lg:h-full lg:min-h-0 lg:px-8 lg:py-4">
        <div className="flex min-w-0 flex-col gap-4 lg:grid lg:min-h-0 lg:flex-1 lg:grid-rows-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_360px]">
          <section className="flex min-w-0 flex-col gap-3 lg:min-h-0">
            <div className="relative aspect-[16/10] min-h-[260px] w-full sm:aspect-[16/9] lg:aspect-auto lg:min-h-0 lg:flex-1">
              <TruckCanvas
                onStateChange={handleStateChange}
                onStart={handleStart}
                onResume={handleResume}
                onRestart={handleReset}
                resetToken={resetToken}
                paused={paused}
                status={telemetry.status}
                fuel={telemetry.fuel}
                health={telemetry.health}
              />
            </div>
          </section>

          <aside className="flex w-full min-w-0 flex-col gap-3 lg:h-full lg:min-h-0 lg:w-[320px] xl:w-[360px]">
            <GameControls
              telemetry={telemetry}
              onThrottleChange={handleThrottleChange}
              onBrakeChange={handleBrakeChange}
              onReset={handleReset}
              onTogglePause={handleTogglePause}
              onStart={handleStart}
            />
            <div className="min-h-0 min-w-0 lg:flex-1 lg:overflow-y-auto">
              <HudControls telemetry={telemetry} />
            </div>
            <div className="mt-auto border-t border-white/10 pt-3">
              <Link
                href="/login"
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm font-bold text-amber-300 transition hover:bg-amber-500/20"
              >
                <LogIn className="h-4 w-4" />
                Login / Register
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}
