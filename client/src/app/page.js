"use client";

import { useCallback, useState } from "react";
import {
  ArrowLeft,
  Code2,
  Download,
  Gamepad2,
  Globe,
  Info,
  MessageCircle,
  Share2,
} from "lucide-react";
import TruckCanvas from "@/components/TruckCanvas";
import HudControls from "@/components/HudControls";

const APK_URL = process.env.NEXT_PUBLIC_APK_URL || "/downloads/hill-truck.apk";
// Placeholder social links — replace with your own profiles.
const FACEBOOK_URL = "https://www.facebook.com/";
const LINKEDIN_URL = "https://www.linkedin.com/";
const GITHUB_URL = "https://github.com/";
const X_URL = "https://x.com/";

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
  const [showAbout, setShowAbout] = useState(false);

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
          <div className="flex min-h-0 flex-col">
            <TruckCanvas
              onStateChange={handleStateChange}
              onStart={handleStart}
              onResume={handleResume}
              onRestart={handleReset}
              onAboutClick={() => setShowAbout(true)}
              input={controls}
              resetToken={resetToken}
              paused={paused}
              status={telemetry.status}
            />
          </div>

          <div className="flex min-h-0 flex-col gap-2 lg:h-full">
            <div className="flex shrink-0 items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900/80 p-1.5">
              <button
                type="button"
                onClick={() => setShowAbout(false)}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                  showAbout
                    ? "text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
                    : "bg-amber-500 text-zinc-950"
                }`}
              >
                <Gamepad2 className="h-4 w-4" />
                Game
              </button>
              <button
                type="button"
                onClick={() => setShowAbout(true)}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                  showAbout
                    ? "bg-amber-500 text-zinc-950"
                    : "text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
                }`}
              >
                <Info className="h-4 w-4" />
                About
              </button>
            </div>

            <div className="relative min-h-0 flex-1">
              <HudControls
                telemetry={telemetry}
                onThrottleChange={handleThrottleChange}
                onBrakeChange={handleBrakeChange}
                onReset={handleReset}
                onTogglePause={handleTogglePause}
                onStart={handleStart}
              />

              {showAbout ? (
                <div className="absolute inset-0 z-30 overflow-y-auto rounded-2xl border border-zinc-800 bg-zinc-900/95 p-5 shadow-2xl backdrop-blur">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-400">
                      About
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowAbout(false)}
                      className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-800/70 px-2.5 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-zinc-700"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      Game
                    </button>
                  </div>

                  <h2 className="mt-3 text-xl font-bold text-zinc-100">
                    2D Hill-Climb Truck
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-zinc-300">
                    এটি একটি ২ডি হিল-ক্লাইম্ব ট্রাক ওয়েব গেম। এখানে আপনি তিনটি ফ্রি ট্রাকের
                    মধ্যে যেকোনো একটি বেছে নিয়ে উঠানামা করা পাহাড়ি রাস্তা পার হতে পারবেন।
                    রাস্তায় পাওয়া কয়েন ও জ্বালানি সংগ্রহ করুন, ট্রাক উল্টে না ফেলে যত দূর
                    সম্ভব চালিয়ে যান এবং নিজের সেরা দূরত্ব গড়ে তুলুন।
                  </p>

                  <div className="mt-4 space-y-1.5 rounded-xl border border-zinc-800 bg-zinc-950/70 p-3 text-xs text-zinc-400">
                    <p>three FREE trucks in the garage</p>
                    <p>coin &amp; fuel pickups along the climb</p>
                    <p>local leaderboard with silent offline fallback</p>
                  </div>

                  <a
                    href={APK_URL}
                    download="hill-truck.apk"
                    className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 py-3 text-sm font-bold text-zinc-950 transition hover:bg-amber-400"
                  >
                    <Download className="h-4 w-4" />
                    Download APK
                  </a>

                  <p className="mt-5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                    Follow &amp; Connect
                  </p>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <a
                      href={FACEBOOK_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800/70 px-3 py-2.5 text-xs font-semibold text-zinc-200 transition hover:border-amber-400/60 hover:text-amber-300"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                      Facebook
                    </a>
                    <a
                      href={LINKEDIN_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800/70 px-3 py-2.5 text-xs font-semibold text-zinc-200 transition hover:border-amber-400/60 hover:text-amber-300"
                    >
                      <Globe className="h-3.5 w-3.5" />
                      LinkedIn
                    </a>
                    <a
                      href={GITHUB_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800/70 px-3 py-2.5 text-xs font-semibold text-zinc-200 transition hover:border-amber-400/60 hover:text-amber-300"
                    >
                      <Code2 className="h-3.5 w-3.5" />
                      GitHub
                    </a>
                    <a
                      href={X_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800/70 px-3 py-2.5 text-xs font-semibold text-zinc-200 transition hover:border-amber-400/60 hover:text-amber-300"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      X
                    </a>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
