import { dailyLevelPath, isDailyLevel, levelLabel, type DailyLevel } from "./difficulty";
import { calculateRoundScore, MAX_POINTS_PER_ROUND, SCORE_TIME_ZONE, ZERO_SCORE_MILES } from "./scoring";
import { scoreDate, type ScoreImage } from "./score-image";

type DistanceRow = { distanceMiles: number };
// Just above half the Earth’s circumference; rejects impossible client input.
const MAX_SHARE_DISTANCE_MILES = 12_500;

const shareQuizzes = {
  "zoom-in": { title: "Zoom In", href: "/quiz/zoom-in" },
  "states": { title: "States · Standard", href: "/quiz/states" },
  "states-easy": { title: "States · Easy", href: "/quiz/states?level=easy" },
  "national-parks": { title: "National Parks", href: "/quiz/national-parks" },
  "monuments": { title: "Monuments", href: "/quiz/monuments" },
  "universities": { title: "Universities", href: "/quiz/universities" },
  "state-capitals": { title: "State Capitals", href: "/quiz/state-capitals" },
} as const;

export function shareQuiz(id?: string | null) {
  return id && Object.hasOwn(shareQuizzes, id)
    ? shareQuizzes[id as keyof typeof shareQuizzes]
    : undefined;
}

export function sharedRoundIds(value?: string | null): number[] | undefined {
  if (!value || !/^\d{1,6}(,\d{1,6}){4}$/.test(value)) return undefined;
  const ids = value.split(",").map(Number);
  return ids.every(id => id > 0) && new Set(ids).size === ids.length ? ids : undefined;
}

/** Serve the preview image as metadata on the actual playable URL. */
export function scorePlayPath(q: URLSearchParams): string {
  const level = q.get("l");
  const destination = shareQuiz(q.get("q"))?.href ?? dailyLevelPath(isDailyLevel(level) ? level : "medium");
  const url = new URL(destination, "https://www.tapdatmap.com");
  q.forEach((value, key) => url.searchParams.set(key, value));
  return url.pathname + url.search;
}

export function directScoreSharePath(results: DistanceRow[], puzzleDate?: string, title?: string, attempt?: number, difficulty?: DailyLevel, quizId?: string, ids?: number[]): string {
  const q = new URLSearchParams(scoreSharePath(results, puzzleDate, title, attempt, difficulty, quizId).split("?")[1]);
  const selection = ids?.join(",");
  if (q.has("q") && selection && sharedRoundIds(selection)) q.set("r", selection);
  return scorePlayPath(q);
}

export function scoreSharePath(results: DistanceRow[], puzzleDate?: string, title?: string, attempt?: number, difficulty?: DailyLevel, quizId?: string): string {
  const date = puzzleDate ?? new Intl.DateTimeFormat("en-CA", {
    timeZone: SCORE_TIME_ZONE, year:"numeric", month:"2-digit", day:"2-digit",
  }).format(new Date());
  const puzzle = title?.match(/^Puzzle #(\d{1,5})$/)?.[1];
  const q = new URLSearchParams({
    d:date,
    v:"2",
    m:results.map(r=>String(r.distanceMiles)).join(","),
  });
  if (puzzle && puzzleDate) {
    q.set("p",puzzle);
    if (difficulty) q.set("l", difficulty);
    if (attempt !== undefined && validAttempt(String(attempt))) q.set("a",String(attempt));
  } else if (quizId && shareQuiz(quizId)) {
    q.set("q", quizId);
  }
  return "/score?"+q.toString();
}

export function zoomScoreSharePath(correct: boolean[]): string {
  const date = new Intl.DateTimeFormat("en-CA", {
    timeZone: SCORE_TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit",
  }).format(new Date());
  return scorePlayPath(new URLSearchParams({q:"zoom-in", d:date, c:correct.map(x => x ? "1" : "0").join("")}));
}

const validAttempt = (raw: string) => /^[1-9]\d{0,5}$/.test(raw);

export function parseScoreShare(q: URLSearchParams): ScoreImage | null {
  const raw = q.get("m"), d = q.get("d"), p = q.get("p"), v = q.get("v");
  if (v !== null && v !== "2") return null;
  const a = q.get("a"), level = q.get("l"), quizId = q.get("q");
  const quiz = shareQuiz(quizId);
  if (quizId === "zoom-in") {
    const choices = q.get("c");
    if (p || level || a || raw || !d || !/^\d{4}-\d{2}-\d{2}$/.test(d) ||
        new Date(d+"T00:00:00Z").toJSON()?.slice(0,10) !== d || !choices || !/^[01]{5}$/.test(choices)) return null;
    const tiles = choices.split("").map((value,i) => ({
      roundNumber:i+1, score:value === "1" ? MAX_POINTS_PER_ROUND : 0, caption:value === "1" ? "Correct" : "Missed",
    }));
    return {title:"Zoom In",date:scoreDate(d),totalScore:tiles.reduce((sum,tile)=>sum+tile.score,0),tiles,binary:true};
  }
  if (quizId !== null && (!quiz || p)) return null;
  if (level !== null && (!p || !isDailyLevel(level))) return null;
  const legacy = v === null;
  const maxDistance = legacy ? ZERO_SCORE_MILES : MAX_SHARE_DISTANCE_MILES;
  if (!d || !/^\d{4}-\d{2}-\d{2}$/.test(d) || new Date(d+"T00:00:00Z").toJSON()?.slice(0,10)!==d ||
      !raw || raw.length>160 || (p && !/^\d{1,5}$/.test(p))) return null;
  const values=raw.split(",");
  if(values.length<1||values.length>5||!values.every(s=>/^\d{1,5}(?:\.\d{1,19})?(?:e-\d{1,2})?$/.test(s) && Number(s)<=maxDistance)) return null;
  const tiles=values.map((value,i)=>{
    const distanceMiles=Number(value);
    return {distanceMiles,roundNumber:i+1,score:calculateRoundScore(distanceMiles),distanceCapped:legacy && distanceMiles===ZERO_SCORE_MILES};
  });
  return {title:p?"Daily Challenge"+(isDailyLevel(level)?" · "+levelLabel[level]:""):(quiz?.title ?? "Quiz"),date:scoreDate(d),attempt:!legacy && p && a && validAttempt(a) ? Number(a) : undefined,totalScore:tiles.reduce((s,x)=>s+x.score,0),tiles};
}

export function scoreSearchParams(input:Record<string,string|string[]|undefined>): URLSearchParams {
  const q=new URLSearchParams;
  for (const k of ["d","m","p","v","a","l","q","r","c"]){const v=input[k];if(typeof v==="string")q.set(k,v);}
  return q;
}
