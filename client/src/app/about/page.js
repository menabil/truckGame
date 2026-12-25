import Link from "next/link";
import { ArrowLeft, Download } from "lucide-react";

const APK_URL = process.env.NEXT_PUBLIC_APK_URL || "/downloads/hill-truck.apk";
// Placeholder social links — replace with your own profiles.
const FACEBOOK_URL = "https://www.facebook.com/";
const LINKEDIN_URL = "https://www.linkedin.com/";
const GITHUB_URL = "https://github.com/";
const X_URL = "https://x.com/";

export default function AboutPage() {
  return (
    <div className="mx-auto w-full max-w-7xl px-3 py-6 text-zinc-100 sm:px-6 sm:py-8 lg:px-8 lg:py-10">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-5">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-zinc-300 transition hover:text-amber-300"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Game
        </Link>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-400">
          About the game
        </p>
      </header>

      <section className="grid min-w-0 gap-8 md:grid-cols-[minmax(0,1.35fr)_minmax(250px,0.65fr)] md:gap-0">
        <div className="min-w-0 py-8 sm:py-10 md:py-12 md:pr-10 lg:py-16 lg:pr-16">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">
            A 2D hill-climb adventure
          </p>
          <h1 className="mt-5 max-w-3xl text-4xl font-bold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
            Hill Truck
          </h1>
          <p className="mt-7 max-w-2xl text-base leading-8 text-zinc-300 sm:text-lg">
            Drive a truck, bus, or car across rugged hills. Collect coins and fuel,
            keep your vehicle balanced, and push for a new distance record.
          </p>

          <dl className="mt-9 max-w-2xl sm:mt-12">
            <div className="flex flex-col gap-1 border-b border-zinc-800 py-4 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
              <dt className="text-sm text-zinc-400">Vehicles</dt>
              <dd className="break-words text-sm font-medium text-zinc-100 sm:text-right">Truck · Bus · Car</dd>
            </div>
            <div className="flex flex-col gap-1 border-b border-zinc-800 py-4 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
              <dt className="text-sm text-zinc-400">Controls</dt>
              <dd className="break-words text-sm font-medium text-zinc-100 sm:text-right">D / A or Arrow keys</dd>
            </div>
            <div className="flex flex-col gap-1 border-b border-zinc-800 py-4 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
              <dt className="text-sm text-zinc-400">Goal</dt>
              <dd className="break-words text-sm font-medium text-zinc-100 sm:text-right">Distance, coins, and fuel</dd>
            </div>
          </dl>
        </div>

        <aside className="min-w-0 border-t border-zinc-800 py-8 sm:py-10 md:border-l md:border-t-0 md:py-12 md:pl-8 lg:py-16 lg:pl-12">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">
            Android release
          </p>
          <a
            href={APK_URL}
            download="hill-truck.apk"
            className="mt-5 inline-flex items-center gap-3 text-xl font-semibold text-amber-300 transition hover:text-amber-200 sm:text-2xl"
          >
            Download APK
            <Download className="h-5 w-5" />
          </a>
          <p className="mt-3 text-sm leading-6 text-zinc-400">
            Download the Android version to play on mobile.
          </p>

          <div className="mt-9 border-t border-zinc-800 pt-6 sm:mt-12">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">
              Follow &amp; connect
            </p>
            <nav aria-label="Social links" className="mt-4 flex flex-wrap gap-x-5 gap-y-3">
              <a
                href={FACEBOOK_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-zinc-300 underline decoration-zinc-700 underline-offset-4 transition hover:text-amber-300"
              >
                Facebook
              </a>
              <a
                href={LINKEDIN_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-zinc-300 underline decoration-zinc-700 underline-offset-4 transition hover:text-amber-300"
              >
                LinkedIn
              </a>
              <a
                href={GITHUB_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-zinc-300 underline decoration-zinc-700 underline-offset-4 transition hover:text-amber-300"
              >
                GitHub
              </a>
              <a
                href={X_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-zinc-300 underline decoration-zinc-700 underline-offset-4 transition hover:text-amber-300"
              >
                X
              </a>
            </nav>
          </div>
        </aside>
      </section>
    </div>
  );
}
