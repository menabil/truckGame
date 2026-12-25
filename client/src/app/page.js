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
  const [controls, setControls] = useState({ throttle: false, brake: false });
  const [paused, setPaused] = useState(false);
  const [resetToken, setResetToken] = useState(0);

  const handleStateChange = useCallback((snapshot) => {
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

  const handleThrottleChange = useCallback((pressed) => {
    setControls((current) => ({ ...current, throttle: Boolean(pressed) }));
  }, []);

  const handleBrakeChange = useCallback((pressed) => {
    setControls((current) => ({ ...current, brake: Boolean(pressed) }));
  }, []);

  const handleTogglePause = useCallback(() => {
    setPaused((current) => !current);
  }, []);

  const handleReset = useCallback(() => {
    setPaused(false);
    setControls({ throttle: false, brake: false });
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

  return (
    <>
      <style>{`
        @media (min-width: 1024px) {
          html, body { height: 100vh; overflow: hidden; }
          body > main { flex: 1 1 auto; min-height: 0; overflow: hidden; }
        }
      `}</style>
      <div className="mx-auto flex h-full min-h-0 w-full max-w-[1600px] flex-col overflow-hidden px-4 py-4 sm:px-6 lg:px-6">
        <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="flex min-h-0 flex-col gap-3">
            <div className="flex min-h-0 flex-1 flex-col">
              <TruckCanvas
                onStateChange={handleStateChange}
                onStart={handleStart}
                onResume={handleResume}
                onRestart={handleReset}
                input={controls}
                resetToken={resetToken}
                paused={paused}
                status={telemetry.status}
                fuel={telemetry.fuel}
                health={telemetry.health}
              />
            </div>

            <GameControls
              telemetry={telemetry}
              onThrottleChange={handleThrottleChange}
              onBrakeChange={handleBrakeChange}
              onReset={handleReset}
              onTogglePause={handleTogglePause}
              onStart={handleStart}
            />
          </div>

          <div className="flex min-h-0 flex-col gap-3 lg:h-full">
            <Link
              href="/login"
              className="flex shrink-0 items-center justify-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm font-bold text-amber-300 transition hover:bg-amber-500/20"
            >
              <LogIn className="h-4 w-4" />
              Login / Register
            </Link>

            <div className="min-h-0 flex-1">
              <HudControls
                telemetry={telemetry}
                onThrottleChange={handleThrottleChange}
                onBrakeChange={handleBrakeChange}
                onReset={handleReset}
                onTogglePause={handleTogglePause}
                onStart={handleStart}
              />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
