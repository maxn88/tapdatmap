"use client";

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { zoomRounds } from "@/lib/zoom-rounds";
import { MAX_POINTS_PER_ROUND, scoreHue } from "@/lib/scoring";
import { zoomScoreSharePath } from "@/lib/share-score";

const SatelliteMap = dynamic(() => import("./Map3D"), { ssr: false, loading: () =>
  <div className="grid h-full place-items-center text-sm text-slate-300" role="status">Loading globe…</div> });
const noMapGuess = () => {};

export default function ZoomQuiz() {
  const [answers, setAnswers] = useState<string[]>([]);
  const [index, setIndex] = useState(0);
  const [notice, setNotice] = useState("");
  const [game, setGame] = useState(0);
  const round = zoomRounds[Math.min(index, zoomRounds.length - 1)];
  const quizView = useMemo(() => ({ zoom: round.viewZoom, still: `/zoom-in/${round.id}.webp` }), [round]);
  const complete = index === zoomRounds.length;
  const selected = answers[index];
  const correct = answers.map((answer, i) => answer === zoomRounds[i].answer);
  const count = correct.filter(Boolean).length;
  const max = zoomRounds.length * MAX_POINTS_PER_ROUND;

  async function share() {
    const url = new URL(zoomScoreSharePath(correct), window.location.origin).href;
    if (navigator.share) {
      try { await navigator.share({ title: "TapDatMap · Zoom In", url }); return; }
      catch (error) { if (error instanceof DOMException && error.name === "AbortError") return; }
    }
    try { await navigator.clipboard.writeText(url); setNotice("Scorecard link copied."); }
    catch { setNotice(url); }
  }

  if (complete) return <div className="min-h-0 overflow-y-auto px-4 py-5">
    <section className="mx-auto flex max-w-md flex-col gap-4 rounded-2xl border border-slate-700 bg-slate-900 p-5">
      <p className="text-center text-xs font-bold uppercase tracking-[.22em] text-yellow-300">Zoom In · Results</p>
      <h1 className="text-center text-5xl font-black tabular-nums">{(count * MAX_POINTS_PER_ROUND).toLocaleString()}</h1>
      <p className="text-center text-sm text-slate-300">out of {max.toLocaleString()} · {count} of {zoomRounds.length} correct</p>
      <ol className="divide-y divide-slate-700">
        {zoomRounds.map((question, i) => <li key={question.id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
          <span>{i + 1}. {question.answer}</span>
          <span style={{ color: `hsl(${scoreHue(correct[i] ? MAX_POINTS_PER_ROUND : 0)} 85% 67%)` }}>{correct[i] ? "Correct" : "Missed"}</span>
        </li>)}
      </ol>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className="min-h-11 rounded-xl bg-yellow-400 px-3 font-bold text-slate-950 hover:bg-yellow-300" onClick={share}>Share Score</button>
        <button type="button" className="min-h-11 rounded-xl bg-slate-800 px-3 font-bold hover:bg-slate-700" onClick={() => {
          setAnswers([]); setIndex(0); setNotice(""); setGame(g => g + 1);
        }}>Play Again</button>
      </div>
      {notice && <p role="status" className="break-all text-center text-xs text-slate-300">{notice}</p>}
    </section>
  </div>;

  return <div className="min-h-0 overflow-y-auto">
    <div className="mx-auto grid min-h-full max-w-[1500px] grid-rows-[minmax(245px,1fr)_auto] md:grid-cols-[minmax(0,1fr)_minmax(320px,410px)] md:grid-rows-1">
      <div className="relative min-h-0 overflow-hidden bg-[#070c18]" aria-label="Unlabeled satellite clue">
        <div className="absolute inset-0">
          <SatelliteMap key={game} round={round} phase={selected ? "result" : "guessing"} onGuess={noMapGuess} guessPin={null} boundary={null} quizView={quizView} />
        </div>
      </div>
      <section className="flex min-w-0 flex-col justify-center gap-3 border-t border-white/10 bg-slate-950 p-4 md:border-t-0 md:border-l md:p-6" aria-labelledby="zoom-clue">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-bold uppercase tracking-[.14em] text-yellow-300">Round {index + 1} of {zoomRounds.length}</p>
          <div className="flex gap-1.5" aria-label={`${count} correct so far`}>
            {zoomRounds.map((q, i) => <span key={q.id} aria-hidden="true" className={`h-2 w-6 rounded-full ${i >= answers.length ? i === index ? "bg-yellow-300" : "bg-slate-700" : correct[i] ? "bg-emerald-400" : "bg-rose-400"}`} />)}
          </div>
        </div>
        <h1 id="zoom-clue" className="text-lg leading-snug font-bold md:text-2xl">{round.clue}</h1>
        {!selected && <div className="grid grid-cols-2 gap-2 md:grid-cols-1">
          {round.choices.map((option, i) => <button key={option} type="button" className="flex min-h-12 items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-2.5 py-2 text-left text-sm font-semibold leading-tight hover:border-yellow-300 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-yellow-300 md:min-h-14 md:text-base"
            onClick={() => setAnswers(prev => prev.length === index ? [...prev, option] : prev)}>
            <span aria-hidden="true" className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-slate-800 text-xs text-yellow-300">{String.fromCharCode(65 + i)}</span>{option}
          </button>)}
        </div>}
        {selected && <>
          <div role="status" className={`rounded-xl border px-3 py-2.5 ${correct[index] ? "border-emerald-700/60 bg-emerald-950/50" : "border-rose-800/60 bg-rose-950/40"}`}>
            <p className="font-bold">{correct[index] ? `Correct · +${MAX_POINTS_PER_ROUND.toLocaleString()}` : `Not quite · ${round.answer}`}</p>
            <p className="mt-0.5 text-sm text-slate-200">{round.fact}</p>
          </div>
          <button type="button" className="min-h-11 rounded-xl bg-yellow-400 px-4 font-bold text-slate-950 hover:bg-yellow-300 focus-visible:outline-2 focus-visible:outline-white"
            onClick={() => setIndex(index + 1)}>{index + 1 === zoomRounds.length ? "See Results" : "Next Round"}</button>
        </>}
      </section>
    </div>
  </div>;
}
