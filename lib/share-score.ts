import { isDailyLevel, levelLabel, type DailyLevel } from "./difficulty";
import { calculateRoundScore, SCORE_TIME_ZONE, ZERO_SCORE_MILES } from "./scoring";
import { scoreDate, type ScoreImage } from "./score-image";

type DistanceRow = { distanceMiles: number };
// Just above half the Earth’s circumference; rejects impossible client input.
const MAX_SHARE_DISTANCE_MILES = 12_500;

const shareQuizzes = {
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

const validAttempt = (raw: string) => /^[1-9]\d{0,5}$/.test(raw);

export function parseScoreShare(q: URLSearchParams): ScoreImage | null {
  const raw = q.get("m"), d = q.get("d"), p = q.get("p"), v = q.get("v");
  if (v !== null && v !== "2") return null;
  const a = q.get("a"), level = q.get("l"), quizId = q.get("q");
  const quiz = shareQuiz(quizId);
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
  for (const k of ["d","m","p","v","a","l","q"]){const v=input[k];if(typeof v==="string")q.set(k,v);}
  return q;
}
