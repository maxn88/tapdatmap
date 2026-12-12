import { calculateRoundScore, SCORE_TIME_ZONE } from "./scoring";
import { scoreDate, type ScoreImage } from "./score-image";

type DistanceRow = { distanceMiles: number };

export function scoreSharePath(results: DistanceRow[], puzzleDate?: string, title?: string): string {
  const date = puzzleDate ?? new Intl.DateTimeFormat("en-CA", {
    timeZone: SCORE_TIME_ZONE, year:"numeric", month:"2-digit", day:"2-digit",
  }).format(new Date());
  const puzzle = title?.match(/^Puzzle #(\d{1,5})$/)?.[1];
  const q = new URLSearchParams({
    d:date,
    m:results.map(r=>String(Math.min(500,Math.max(0,r.distanceMiles)))).join(","),
  });
  if (puzzle && puzzleDate) q.set("p",puzzle);
  return "/score?"+q.toString();
}

export function parseScoreShare(q: URLSearchParams): ScoreImage | null {
  const raw = q.get("m"), d = q.get("d"), p = q.get("p");
  if (!d || !/^\d{4}-\d{2}-\d{2}$/.test(d) || new Date(d+"T00:00:00Z").toJSON()?.slice(0,10)!==d ||
      !raw || raw.length>130 || (p && !/^\d{1,5}$/.test(p))) return null;
  const values=raw.split(",");
  if(values.length<1||values.length>5||!values.every(s=>/^\d{1,3}(?:\.\d{1,19})?(?:e-\d{1,2})?$/.test(s) && Number(s)<=500)) return null;
  const tiles=values.map((value,i)=>{
    const distanceMiles=Number(value);
    return {distanceMiles,roundNumber:i+1,score:calculateRoundScore(distanceMiles)};
  });
  return {title:p?"Daily Puzzle #"+p:"Quiz",date:scoreDate(d),totalScore:tiles.reduce((s,x)=>s+x.score,0),tiles};
}

export function scoreSearchParams(input:Record<string,string|string[]|undefined>): URLSearchParams {
  const q=new URLSearchParams;
  for (const k of ["d","m","p"]){const v=input[k];if(typeof v==="string")q.set(k,v);}
  return q;
}
