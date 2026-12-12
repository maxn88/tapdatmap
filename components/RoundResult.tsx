"use client";

import type { GuessResult } from "@/lib/types";
import { boundaryKind } from "@/lib/boundaries";
import { formatDistance } from "@/lib/geo";

interface Props {
  result: GuessResult;
  roundNumber: number;
  totalRounds: number;
  onNext: () => void;
}

export default function RoundResult({ result, roundNumber, totalRounds, onNext }: Props) {
  const isLast = roundNumber === totalRounds;
  const proximity = result.hitBoundary
    ? "Inside the boundary · Full points"
    : formatDistance(result.distanceMiles) + (boundaryKind(result.round) ? " outside the boundary" : " from the target");

  return (
    <div className="flex min-h-0 flex-col bg-gray-900 md:flex-1">
      <div role="status" aria-atomic="true" className="animate-fade-in min-h-0 overflow-y-auto px-4 pt-3 md:p-5">
        <div className="flex items-start justify-between gap-3 md:flex-col-reverse">
          <div className="min-w-0">
            <h2 className="break-words text-lg font-bold leading-tight tracking-tight text-white md:text-2xl">{result.round.answer}</h2>
            <p className={result.hitBoundary ? "mt-1 text-sm text-emerald-300" : "mt-1 text-sm text-gray-300"}>{proximity}</p>
          </div>
          <p className="shrink-0 text-right tabular-nums md:text-left">
            <span className="text-2xl font-black leading-none tracking-tight text-yellow-400 md:text-4xl">{result.score.toLocaleString("en-US")}</span>
            <span className="block text-xs text-gray-300 md:inline"> / 1,000 pts</span>
          </p>
        </div>
      </div>
      <div className="sticky bottom-0 mt-auto shrink-0 bg-gray-900 px-4 py-3 md:p-5">
        <button type="button" onClick={onNext}
          className="min-h-12 w-full rounded-xl bg-yellow-400 px-4 text-base font-bold text-gray-950 transition-colors hover:bg-yellow-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:bg-yellow-500">
          {isLast ? "See results" : "Next round →"}
        </button>
      </div>
    </div>
  );
}
