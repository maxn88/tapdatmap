"use client";

import { boundaryKind } from "@/lib/boundaries";
import type { Round, RoundType } from "@/lib/types";

const TYPE_LABELS: Record<RoundType, string> = {
  city: "City",
  landmark: "Landmark",
  national_park: "National Park",
  county: "County",
  state_capital: "State Capital",
  state: "State",
  capital: "State Capital",
  monument: "Landmark",
  university: "University",
};

const TYPE_EMOJI: Record<RoundType, string> = {
  city: "🏙️",
  landmark: "🗿",
  national_park: "🏔️",
  county: "📍",
  state_capital: "🏛️",
  state: "🗺️",
  capital: "🏛️",
  monument: "🗿",
  university: "🎓",
};

export default function CluePanel({ round }: { round: Round }) {
  const isArea = Boolean(boundaryKind(round));
  return (
    <div className="flex flex-col gap-2 px-4 py-3 md:gap-4 md:p-5">
      <div className="flex items-center gap-2">
        <span className="text-lg" aria-hidden="true">{TYPE_EMOJI[round.type]}</span>
        <span className="text-xs font-semibold uppercase tracking-wider text-yellow-300">{TYPE_LABELS[round.type]}</span>
      </div>
      <p className="text-sm font-medium leading-snug text-white md:text-lg md:leading-relaxed">{round.clue}</p>
      <details className="text-xs leading-relaxed text-gray-300">
        <summary className="min-h-7 cursor-pointer py-1 font-semibold text-gray-300">How scoring works</summary>
        <p>{isArea ? "Inside the target area earns 1,000. Outside, distance is measured to its nearest edge." : "Distance is measured from the target pin. An exact hit earns 1,000."} Lose 2 points per mile, down to zero at 500 miles.</p>
      </details>
    </div>
  );
}
