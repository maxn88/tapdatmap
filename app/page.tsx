export const revalidate = 0; // never cache — puzzle must be fresh each request

import Link from "next/link";
import { dailyLevelPath, dailyLevels, isDailyLevel, levelLabel } from "@/lib/difficulty";
import { Suspense } from "react";
import GameEngine from "@/components/GameEngine";
import QuizMenu from "@/components/QuizMenu";
import { parseScoreShare, scoreSearchParams } from "@/lib/share-score";
import { scoreMetadata } from "@/lib/score-metadata";
import { getDailyPuzzle, getPuzzleDateKey } from "@/lib/puzzles";

interface Props { searchParams: Promise<Record<string,string|string[]|undefined>> }

export async function generateMetadata({searchParams}: Props) {
  const q=scoreSearchParams(await searchParams);
  return q.has("q") ? {} : scoreMetadata(q);
}

export default async function HomePage({ searchParams }: Props) {
  const params = await searchParams;
  const { level } = params;
  const selected = isDailyLevel(level) ? level : "medium";
  const now = new Date();
  const q = scoreSearchParams(params);
  const sharedDate = q.get("d");
  const sharedLevel = q.get("l") ?? "medium";
  // A shared Daily remains playable after midnight. Only honor an archived date
  // when it resolves to the original shared puzzle number and difficulty.
  const shared = !q.has("q") && sharedDate && q.has("p") && sharedLevel === selected
    && sharedDate <= getPuzzleDateKey(now) && parseScoreShare(q)
    ? getDailyPuzzle(new Date(sharedDate + "T18:00:00Z"), selected)
    : null;
  const puzzle = shared && String(shared.puzzleNumber) === q.get("p") ? shared : getDailyPuzzle(now, selected);

  return (
    <main className="fixed inset-0 grid grid-rows-[auto_auto_minmax(0,1fr)] overflow-hidden bg-gray-950 pb-[env(safe-area-inset-bottom)] text-white">
      <QuizMenu />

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
