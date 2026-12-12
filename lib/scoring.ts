export const MAX_POINTS_PER_ROUND = 1000;
export const ZERO_SCORE_MILES = 500;
export const SCORE_TIME_ZONE = "America/Chicago";

export function calculateRoundScore(distanceMiles: number): number {
  if (!Number.isFinite(distanceMiles) || distanceMiles >= ZERO_SCORE_MILES) return 0;
  if (distanceMiles <= 0) return MAX_POINTS_PER_ROUND;
  return Math.max(1, Math.min(MAX_POINTS_PER_ROUND - 1,
    Math.round(MAX_POINTS_PER_ROUND * (1 - distanceMiles / ZERO_SCORE_MILES))));
}

export function maxPossibleScore(rounds = 5): number {
  return MAX_POINTS_PER_ROUND * rounds;
}

export function scoreLabel(total: number, rounds = 5): string {
  const max = maxPossibleScore(rounds);
  const pct = max ? total / max : 0;
  if (pct >= 1) return "Perfect!";
  if (pct >= .80) return "Excellent";
  if (pct >= .60) return "Good";
  if (pct >= .40) return "Fair";
  return "Keep Practicing";
}

export function scoreHue(points: number): number {
  const x = Math.min(1, Math.max(0, points / MAX_POINTS_PER_ROUND));
  const anchors = [0, 24, 44, 82, 149];
  const xs = [0, .34, .7, .92, 1];
  const i = xs.findIndex((n,j) => j > 0 && x <= n);
  const t = (x-xs[i-1])/(xs[i]-xs[i-1]);
  return Math.round(anchors[i-1]+t*(anchors[i]-anchors[i-1]));
}
