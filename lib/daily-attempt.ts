import type { DailyLevel } from "./difficulty";
import type { GuessResult, Round } from "./types";

export type DailyRun = {
  attempt: number;
  phase: "guessing" | "result" | "complete";
  results: GuessResult[];
};

export const emptyDailyRun: DailyRun = { attempt: 0, phase: "guessing", results: [] };

export function dailyAttemptKey(date: string, number: number, difficulty: DailyLevel = "medium") {
  return `tapdatmap:daily:v1:${date}:${number}` + (difficulty === "medium" ? "" : ":" + difficulty);
}

export function readDailyRun(raw: string | null, rounds: Round[]): DailyRun {
  try {
    if (!raw) return emptyDailyRun;
    const { attempt, phase, results } = JSON.parse(raw) as DailyRun;
    if (!Number.isSafeInteger(attempt) || attempt < 0 || !Array.isArray(results) ||
        results.length > rounds.length ||
        !["guessing", "result", "complete"].includes(phase) ||
        (phase === "result" && !results.length) ||
        (phase === "guessing" && results.length >= rounds.length) ||
        (phase === "complete" && results.length !== rounds.length) ||
        (results.length > 0 && attempt === 0)) return emptyDailyRun;
    if (results.some((r, i) => r.round?.id !== rounds[i].id || r.roundNumber !== i + 1 ||
        ![r.guessLat, r.guessLng, r.distanceMiles, r.score].every(Number.isFinite) ||
        r.score < 0 || r.score > 1000 || r.distanceMiles < 0)) return emptyDailyRun;
    return { attempt, phase, results: results.map((r, i) => ({ ...r, round: rounds[i] })) };
  } catch {
    return emptyDailyRun;
  }
}

export function recordDailyGuess(run: DailyRun, result: GuessResult, lastAttempt: number): DailyRun {
  if (run.phase !== "guessing") return run;
  return {
    attempt: run.results.length ? run.attempt : Math.max(run.attempt, lastAttempt) + 1,
    phase: "result",
    results: [...run.results, result],
  };
}
