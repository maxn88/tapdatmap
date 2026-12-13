export const revalidate = 0; // never cache — puzzle must be fresh each request

import Link from "next/link";
import { dailyLevelPath, dailyLevels, isDailyLevel, levelLabel } from "@/lib/difficulty";
import { Suspense } from "react";
import GameEngine from "@/components/GameEngine";
import QuizMenu from "@/components/QuizMenu";
import { getDailyPuzzle } from "@/lib/puzzles";

export default async function HomePage({ searchParams }: { searchParams: Promise<{ level?: string | string[] }> }) {
  const { level } = await searchParams;
  const selected = isDailyLevel(level) ? level : "medium";
  const puzzle = getDailyPuzzle(new Date(), selected);

  return (
    <main className="fixed inset-0 grid grid-rows-[auto_auto_minmax(0,1fr)] overflow-hidden bg-gray-950 pb-[env(safe-area-inset-bottom)] text-white">
      <details className="relative z-30 shrink-0 border-b border-white/10 bg-gray-950">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-4 text-sm font-semibold [&::-webkit-details-marker]:hidden">
          <span>Daily challenge</span>
          <span className="text-yellow-400">Choose a quiz ▾</span>
        </summary>
        <nav aria-label="Quiz topics" className="absolute inset-x-0 top-full max-h-[60dvh] overflow-y-auto border-b border-white/10 bg-gray-950 p-3 shadow-xl [&>div]:flex-wrap [&_a]:min-h-11">
          <QuizMenu />
        </nav>
      </details>

      <nav aria-label="Daily difficulty" className="z-20 flex items-center gap-2 border-b border-gray-800 bg-gray-950 px-4 py-1">
        <span className="mr-1 text-xs text-gray-400">Difficulty</span>
        {dailyLevels.map(level => (
          <Link key={level} href={dailyLevelPath(level)} scroll={false} aria-current={selected === level ? "page" : undefined}
            className={`rounded-lg px-3 py-2 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-yellow-300 ${selected === level ? "bg-yellow-400 text-gray-950" : "bg-gray-900 text-gray-200 hover:bg-gray-800"}`}>
            {levelLabel[level]}
          </Link>
        ))}
      </nav>

      {/* Game */}
      <div className="relative min-h-0 overflow-hidden">
        <div className="absolute inset-0">
          <Suspense fallback={<LoadingScreen />}>
            <GameEngine puzzle={puzzle} mode="daily" />
          </Suspense>
        </div>
      </div>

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
