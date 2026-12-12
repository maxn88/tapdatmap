export const revalidate = 0; // never cache — puzzle must be fresh each request

import { Suspense } from "react";
import GameEngine from "@/components/GameEngine";
import QuizMenu from "@/components/QuizMenu";
import AdBanner from "@/components/AdBanner";
import { getDailyPuzzle } from "@/lib/puzzles";

export default function HomePage() {
  const puzzle = getDailyPuzzle();

  return (
    <main className="fixed inset-0 grid grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden bg-gray-950 text-white">
      <details className="relative z-30 shrink-0 border-b border-white/10 bg-gray-950">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-4 text-sm font-semibold [&::-webkit-details-marker]:hidden">
          <span>Daily challenge</span>
          <span className="text-yellow-400">Choose a quiz ▾</span>
        </summary>
        <nav aria-label="Quiz topics" className="absolute inset-x-0 top-full max-h-[60dvh] overflow-y-auto border-b border-white/10 bg-gray-950 p-3 shadow-xl [&>div]:flex-wrap [&_a]:min-h-11">
          <QuizMenu />
        </nav>
      </details>

      {/* Game */}
      <div className="relative min-h-0 overflow-hidden">
        <div className="absolute inset-0">
        <Suspense fallback={<LoadingScreen />}>
          <GameEngine puzzle={puzzle} mode="daily" />
        </Suspense>
        </div>
      </div>

      {/* Ad banner */}
      <div className="h-[calc(70px+env(safe-area-inset-bottom,0px))] overflow-hidden pb-[env(safe-area-inset-bottom)]"><AdBanner /></div>
    </main>
  );
}

function LoadingScreen() {
  return (
    <div className="flex-1 flex items-center justify-center text-gray-400">
      Loading puzzle…
    </div>
  );
}
