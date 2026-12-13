"use client";

import { useEffect, useState } from "react";
import { createScoreImage, scoreDate, tileDistance } from "@/lib/score-image";
import { levelLabel, type DailyLevel } from "@/lib/difficulty";
import { scoreSharePath } from "@/lib/share-score";
import type { GuessResult } from "@/lib/types";
import { scoreLabel, maxPossibleScore, scoreHue } from "@/lib/scoring";

interface Props {
  results: GuessResult[];
  totalScore: number;
  mode: "daily" | "quiz";
  title: string;
  puzzleDate?: string;
  attempt?: number;
  difficulty?: DailyLevel;
  onRestart: () => void;
}

export default function ShareCard({ results, totalScore, mode, title, puzzleDate, attempt, difficulty, onRestart }: Props) {
  const max = maxPossibleScore(results.length);
  const label = scoreLabel(totalScore, results.length);
  const pct = max ? Math.round(totalScore / max * 100) : 0;
  const date = scoreDate(puzzleDate);
  const heading = (mode === "daily" ? title : "Quiz Complete") + (difficulty ? " · " + levelLabel[difficulty] : "");
  const [image,setImage]=useState<{file:File,url:string} | null>(null);
  const [notice,setNotice]=useState("");

  useEffect(()=>{
    let stale=false;
    let objectUrl:string | undefined;
    createScoreImage({title:mode==="daily" ? "Daily "+heading : title, date, attempt, totalScore, tiles:results}).then(file=>{
      if(stale)return;
      objectUrl=URL.createObjectURL(file);
      setImage({file,url:objectUrl});
    }).catch(()=>{
      if(!stale)setNotice("Couldn’t make a share image on this device.");
    });
    return ()=>{stale=true;if(objectUrl)URL.revokeObjectURL(objectUrl);};
  },[attempt,date,heading,mode,results,title,totalScore]);

  async function handleShare() {
    const url = new URL(scoreSharePath(results,puzzleDate,title,attempt,difficulty), window.location.origin).href;
    if (navigator.share) {
      try {
        await navigator.share({title:"TapDatMap Score",url});
        return;
      } catch(error) {
        if (error instanceof DOMException && error.name==="AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setNotice("Scorecard link copied.");
    } catch {
      setNotice(url);
    }
  }

  return (
    <div className="bg-gray-900 rounded-2xl border border-gray-800 w-full max-w-md p-6 flex flex-col gap-6">
      {/* Header */}
      <div className="text-center">
        <div className="text-3xl font-black text-white">
          Tap<span className="text-yellow-400">Dat</span>Map
        </div>
        <div className="text-gray-400 text-sm mt-1">
          {heading} · {date}{attempt ? ` · Attempt #${attempt}` : ""}
        </div>
      </div>

      {/* Total score */}
      <div className="text-center bg-gray-800 rounded-xl p-5">
        <div className="text-6xl font-black text-white tabular-nums">
          {totalScore.toLocaleString()}
        </div>
        <div className="text-gray-400 mt-1">out of {max.toLocaleString()}</div>
        <div className="mt-2 text-xl font-bold text-yellow-400">{label}</div>
        <div className="mt-1 text-sm text-gray-500">{pct}% of available points</div>
      </div>

      {/* Round breakdown */}
      <div className="flex flex-col gap-2">
        {results.map((r) => (
          <div key={r.roundNumber} className="flex items-center justify-between gap-2 text-sm">
            <span className="min-w-0 text-gray-400">
              <span aria-hidden="true" className="mr-2 inline-block h-2 w-2 rounded-full" style={{backgroundColor:`hsl(${scoreHue(r.score)} 85% 67%)`}} />R{r.roundNumber} · {r.round.answer}
            </span>
            <div className="flex items-center gap-3">
              <span className="text-gray-500">{tileDistance(r.distanceMiles)}</span>
              <span className="text-white font-semibold tabular-nums w-16 text-right">
                +{r.score.toLocaleString()}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Score bar */}
      <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
        <div
          className="h-full bg-yellow-400 rounded-full transition-all duration-1000"
          style={{ width: `${pct}%` }}
        />
      </div>

      {/* Actions */}
      <div className="flex gap-3">
        <button
          onClick={handleShare}
          className="flex-1 py-3 rounded-xl bg-yellow-400 hover:bg-yellow-300 active:scale-95 transition-all text-gray-900 font-bold disabled:opacity-45"
        >
          Share Score
        </button>
          <button
            onClick={onRestart}
            className="flex-1 py-3 rounded-xl bg-gray-800 hover:bg-gray-700 active:scale-95 transition-all text-white font-bold"
          >
            Play Again
          </button>
      </div>
      {image && <a href={image.url} download={image.file.name} className="text-center text-sm font-medium text-yellow-300 underline underline-offset-4">Download PNG</a>}
      <p role="status" className="text-center text-xs text-gray-300">{notice}</p>
    </div>
  );
}
