export const dailyLevels = ["easy", "medium", "hard"] as const;
export type DailyLevel = (typeof dailyLevels)[number];
export const levelLabel: Record<DailyLevel, string> = { easy: "Easy", medium: "Medium", hard: "Hard" };
export function isDailyLevel(value: unknown): value is DailyLevel {
  return typeof value === "string" && dailyLevels.some(level => level === value);
}
export function dailyLevelPath(level: DailyLevel) {
  return level === "medium" ? "/" : "/?level=" + level;
}
