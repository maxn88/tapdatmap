import puzzles from "@/data/daily-puzzles.json";
import clues from "@/data/daily-level-clues.json";
import { type DailyLevel } from "@/lib/difficulty";
import type { Puzzle, Round } from "@/lib/types";

const PUZZLE_TIME_ZONE = "America/Chicago";

function getPuzzleEntries(): [string, Puzzle][] {
  return Object.entries(puzzles as Record<string, Puzzle>).sort(([a], [b]) =>
    a.localeCompare(b)
  );
}

export function getPuzzleDateKey(date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: PUZZLE_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function getOriginalPuzzle(date: Date): Puzzle {
  const entries = getPuzzleEntries();
  const todayKey = getPuzzleDateKey(date);

  const exactMatch = entries.find(([key]) => key === todayKey);
  if (exactMatch) {
    return { ...exactMatch[1], puzzleDate: exactMatch[0] };
  }

  const nearestPrevious = [...entries].reverse().find(([key]) => key <= todayKey);
  if (nearestPrevious) {
    return { ...nearestPrevious[1], puzzleDate: nearestPrevious[0] };
  }

  const [lastDate, lastPuzzle] = entries[entries.length - 1];
  return { ...lastPuzzle, puzzleDate: lastDate };
}

const archive = new Map<string, Round>();
for (const [, puzzle] of getPuzzleEntries()) {
  for (const round of puzzle.rounds) if (!archive.has(round.answer)) archive.set(round.answer, round);
}
function knownRound(answer: string): Round {
  const round = archive.get(answer);
  if (!round) throw new Error("Daily difficulty clue has no matching map target: " + answer);
  return round;
}
const easyRounds = Object.entries(clues.easy).map(([answer, clue]) => ({ ...knownRound(answer), clue }));
const hardRounds = clues.hard.map(knownRound);
const sameArea = (a: Round, b: Round) => Math.abs(a.lat - b.lat) < 0.3 && Math.abs(a.lng - b.lng) < 0.36;
function pickRounds(pool: Round[], index: number, excluded: Round[]) {
  const offset = ((index * 5) % pool.length + pool.length) % pool.length;
  const result: Round[] = [];
  for (let i = 0; i < pool.length && result.length < 5; i++) {
    const round = pool[(offset + i) % pool.length];
    if (![...excluded, ...result].some(other => other.answer === round.answer || sameArea(other, round))) {
      result.push({ ...round, id: result.length + 1 });
    }
  }
  if (result.length !== 5) throw new Error("Daily difficulty pool has fewer than five available targets.");
  return result;
}

export function getDailyPuzzle(date = new Date(), difficulty: DailyLevel = "medium"): Puzzle {
  const original = getOriginalPuzzle(date);
  // Leave the original puzzle and its save key untouched.
  if (difficulty === "medium") return original;
  const easy = pickRounds(easyRounds, original.puzzleNumber, original.rounds);
  return { ...original, difficulty,
    rounds: difficulty === "easy" ? easy : pickRounds(hardRounds, original.puzzleNumber, [...original.rounds, ...easy]),
  };
}
