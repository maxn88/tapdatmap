"use client";

import { useState, useCallback, useRef, useEffect, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import type { Puzzle, Quiz, GuessResult } from "@/lib/types";
import { distanceMiles } from "@/lib/geo";
import { loadBoundary, scoreBoundary, type Boundary } from "@/lib/boundaries";
import { dailyAttemptKey, emptyDailyRun, readDailyRun, recordDailyGuess, type DailyRun } from "@/lib/daily-attempt";
import { calculateRoundScore, scoreHue } from "@/lib/scoring";
import RoundResult from "./RoundResult";
import ShareCard from "./ShareCard";
import CluePanel from "./CluePanel";

const OutlineMap = dynamic(() => import("./OutlineMap"), { ssr: false });
const Map3D = dynamic(() => import("./Map3D"), { ssr: false });

interface Props {
  puzzle: Puzzle | Quiz;
  mode: "daily" | "quiz";
}

const subscribe = () => () => {};
const clientReady = () => true;
const serverReady = () => false;

function readSaved(key: string, rounds: Puzzle["rounds"]) {
  try { return readDailyRun(window.localStorage.getItem(key), rounds); }
  catch { return emptyDailyRun; }
}

export default function GameEngine(props: Props) {
  const hydrated = useSyncExternalStore(subscribe, clientReady, serverReady);
  const { puzzle, mode } = props;
  const storageKey = mode === "daily" && "puzzleNumber" in puzzle && puzzle.puzzleDate
    ? dailyAttemptKey(puzzle.puzzleDate, puzzle.puzzleNumber, puzzle.difficulty) : undefined;
  if (storageKey && !hydrated) return <div className="p-4 text-sm text-gray-400">Loading puzzle…</div>;
  return <Game key={storageKey ?? puzzle.title} {...props} storageKey={storageKey} />;
}

function Game({ puzzle, mode, storageKey }: Props & { storageKey?: string }) {
  const [run, setRun] = useState<DailyRun>(() => storageKey ? readSaved(storageKey, puzzle.rounds) : emptyDailyRun);
  const { phase, results, attempt } = run;
  const roundIndex = phase === "guessing" ? results.length : results.length - 1;
  const savedGuess = phase === "result" ? results.at(-1) : undefined;
  const [pendingGuess, setPendingGuess] = useState<{ lat: number; lng: number } | null>(null);
  const guessPin = savedGuess ? { lat: savedGuess.guessLat, lng: savedGuess.guessLng } : pendingGuess;
  const [boundary, setBoundary] = useState<Boundary | null>(null);
  const [boundaryTarget, setBoundaryTarget] = useState<[number, number]>();
  const [guessError, setGuessError] = useState(false);
  const guessLockedRef = useRef(false);

  const currentRound = puzzle.rounds[roundIndex];
  const isEasyStates = mode === "quiz" && "id" in puzzle && puzzle.id === "states-easy";
  const totalScore = results.reduce((sum, r) => sum + r.score, 0);

  const saveRun = useCallback((next: DailyRun) => {
    setRun(next);
    if (!storageKey) return;
    try {
      const saved = readSaved(storageKey, puzzle.rounds);
      // A tab on an older attempt should not overwrite a newer one.
      if (next.attempt >= saved.attempt) window.localStorage.setItem(storageKey, JSON.stringify(next));
    } catch { /* the current run still works without browser storage */ }
  }, [storageKey, puzzle.rounds]);

  useEffect(() => {
    if (!savedGuess || boundary) return;
    let active = true;
    loadBoundary(savedGuess.round).then(restored => {
      if (!active || !restored) return;
      setBoundary(restored);
      setBoundaryTarget(scoreBoundary(savedGuess.guessLat, savedGuess.guessLng, restored).nearestBoundaryPoint);
    }).catch(() => {});
    return () => { active = false; };
  }, [savedGuess, boundary]);

  const handleGuess = useCallback(
    async (lat: number, lng: number) => {
      if (phase !== "guessing" || guessLockedRef.current) return;
      guessLockedRef.current = true;
      setPendingGuess({ lat, lng });
      setGuessError(false);

      try {
        const roundNumber = roundIndex + 1;
        const boundary = await loadBoundary(currentRound);
        const distance = boundary ? 0 : distanceMiles(lat, lng, currentRound.lat, currentRound.lng);
        const result = boundary
          ? scoreBoundary(lat, lng, boundary)
          : { distanceMiles: distance, score: calculateRoundScore(distance) };
        setBoundary(boundary);
        setBoundaryTarget("nearestBoundaryPoint" in result ? result.nearestBoundaryPoint : undefined);

        const guess: GuessResult = {
          round: currentRound, guessLat: lat, guessLng: lng, ...result, roundNumber,
        };
        const latest = storageKey ? readSaved(storageKey, puzzle.rounds).attempt : 0;
        saveRun(recordDailyGuess(run, guess, latest));
        setPendingGuess(null);
      } catch (error) {
        guessLockedRef.current = false;
        setPendingGuess(null);
        setGuessError(true);
        console.error("Failed to score guess", error);
      }
    },
    [phase, currentRound, roundIndex, storageKey, puzzle.rounds, run, saveRun]
  );

  const handleNext = useCallback(() => {
    if (run.phase !== "result") return;
    const complete = results.length >= puzzle.rounds.length;
    guessLockedRef.current = false;
    setBoundary(null);
    setBoundaryTarget(undefined);
    saveRun({ ...run, phase: complete ? "complete" : "guessing" });
  }, [run, results.length, puzzle.rounds.length, saveRun]);

  const handleRestart = useCallback(() => {
    guessLockedRef.current = false;
    setPendingGuess(null);
    setBoundary(null);
    setBoundaryTarget(undefined);
    setGuessError(false);
    saveRun({ ...emptyDailyRun, attempt });
  }, [attempt, saveRun]);

  if (phase === "complete") {
    return (
      <div className="flex h-full min-h-0 flex-col bg-gray-950">
        <Header title={mode === "daily" ? undefined : puzzle.title} score={totalScore} results={results} roundIndex={roundIndex} total={puzzle.rounds.length} />
        <div className="flex-1 overflow-y-auto">
          <div className="flex items-center justify-center min-h-full p-4">
            <ShareCard results={results} totalScore={totalScore} mode={mode} title={puzzle.title} puzzleDate={"puzzleDate" in puzzle ? puzzle.puzzleDate : undefined} attempt={storageKey ? attempt : undefined} difficulty={mode === "daily" && "puzzleNumber" in puzzle ? puzzle.difficulty ?? "medium" : undefined} onRestart={handleRestart} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-gray-950">
      <Header
        title={mode === "daily" ? undefined : puzzle.title}
        score={totalScore}
        results={results}
        roundIndex={roundIndex}
        total={puzzle.rounds.length}
      />

      <div className="flex flex-col md:flex-row flex-1 min-h-0 overflow-hidden">
        {/* Map — takes all remaining space on mobile */}
        <div className="flex-1 md:flex-1 relative min-h-0 min-w-0">
          {isEasyStates ? (
            <OutlineMap
              round={currentRound}
              phase={phase}
              onGuess={handleGuess}
              guessPin={guessPin}
              boundary={phase === "result" ? boundary : null}
              boundaryTarget={boundaryTarget}
              showInsetLabels={false}
            />
          ) : <Map3D
            round={currentRound}
            phase={phase}
            onGuess={handleGuess}
            guessPin={guessPin}
            boundary={phase === "result" ? boundary : null}
            boundaryTarget={boundaryTarget}
          />}
        </div>

        {/* Panel — fixed compact height on mobile, sidebar on desktop */}
        <div className="max-h-[min(43dvh,23rem)] md:max-h-none md:w-80 flex flex-col bg-gray-900 border-t md:border-t-0 md:border-l border-gray-800 overflow-y-auto shrink-0">
          {guessError && (
            <p className="px-3 pt-3 text-sm text-amber-300" role="status">
              Couldn’t check that guess. Tap the map to try again.
            </p>
          )}
          {phase === "guessing" && (
            <CluePanel
              round={currentRound}
            />
          )}
          {phase === "result" && results.length > 0 && (
            <RoundResult
              result={results[results.length - 1]}
              roundNumber={roundIndex + 1}
              totalRounds={puzzle.rounds.length}
              onNext={handleNext}
            />
          )}
        </div>
      </div>
    </div>
  );
}

function Header({
  title,
  score,
  results,
  roundIndex,
  total,
}: {
  title?: string;
  score: number;
  results: readonly GuessResult[];
  roundIndex: number;
  total: number;
}) {
  return (
    <header className="flex items-center justify-between px-4 py-2 bg-gray-900 border-b border-gray-800">
      <div className="flex items-center gap-2">
        <span className="text-base font-black tracking-tight text-white">
          Tap<span className="text-yellow-400">Dat</span>Map
        </span>
        {title && <span className="text-xs text-gray-400">{title}</span>}
      </div>
      <div className="flex items-center gap-6">
        <div className="flex gap-1.5" aria-label={`Round ${roundIndex+1} of ${total}`}>
          {Array.from({ length: total }, (_, i) => {
            const result = results[i];
            const active = !result && i === roundIndex;
            return (
              <div
                key={i}
                role="img"
                aria-label={`Round ${i + 1}: ${result ? `${result.score} points` : active ? "current" : "not played"}`}
                className={`w-2 h-2 rounded-full transition-colors ${active ? "bg-yellow-400" : "bg-gray-700"}`}
                style={result ? { backgroundColor: `hsl(${scoreHue(result.score)} 85% 67%)` } : undefined}
              />
            );
          })}
        </div>
        <div className="text-white font-bold tabular-nums">
          {score.toLocaleString()} <span className="text-gray-400 font-normal text-sm">pts</span>
        </div>
      </div>
    </header>
  );
}
