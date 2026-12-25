import Link from "next/link";
import { ArrowLeft, Code2, Download, Globe, MessageCircle, Share2 } from "lucide-react";

const APK_URL = process.env.NEXT_PUBLIC_APK_URL || "/downloads/hill-truck.apk";
// Placeholder social links — replace with your own profiles.
const FACEBOOK_URL = "https://www.facebook.com/";
const LINKEDIN_URL = "https://www.linkedin.com/";
const GITHUB_URL = "https://github.com/";
const X_URL = "https://x.com/";

export default function AboutPage() {
  return (
    <div className="mx-auto flex min-h-[calc(100vh-8rem)] w-full max-w-2xl flex-col justify-center px-4 py-10 sm:px-6">
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-6 shadow-2xl shadow-black/40 sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-400">
          About
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-zinc-100">
          2D Hill-Climb Truck
        </h1>

        <p className="mt-5 text-sm leading-relaxed text-zinc-300">
          এটি একটি ২ডি হিল-ক্লাইম্ব ট্রাক ওয়েব গেম। এখানে আপনি তিনটি ফ্রি ট্রাকের
          মধ্যে যেকোনো একটি বেছে নিয়ে উঠানামা করা পাহাড়ি রাস্তা পার হতে পারবেন।
          রাস্তায় পাওয়া কয়েন ও জ্বালানি সংগ্রহ করুন, ট্রাক উল্টে না ফেলে যত দূর
          সম্ভব চালিয়ে যান এবং নিজের সেরা দূরত্ব গড়ে তুলুন।
        </p>

        <div className="mt-5 space-y-1.5 rounded-xl border border-zinc-800 bg-zinc-950/70 p-4 text-xs text-zinc-400">
          <p>three FREE trucks in the garage</p>
          <p>coin &amp; fuel pickups along the climb</p>
          <p>local leaderboard with silent offline fallback</p>
        </div>

        <a
          href={APK_URL}
          download="hill-truck.apk"
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 py-3 text-sm font-bold text-zinc-950 transition hover:bg-amber-400"
        >
          <Download className="h-4 w-4" />
          Download APK
        </a>

        <p className="mt-7 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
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

        <Link
          href="/"
          className="mt-7 inline-flex items-center justify-center gap-2 rounded-lg border border-zinc-700 bg-zinc-800/60 px-4 py-2.5 text-sm font-semibold text-zinc-200 transition hover:border-amber-400/60 hover:text-amber-300"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Game
        </Link>
      </div>
    </div>
  );
}
