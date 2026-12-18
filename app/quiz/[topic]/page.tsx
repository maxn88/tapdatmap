import { notFound } from "next/navigation";
import { readFileSync } from "fs";
import { join } from "path";
import statesEasy from "@/data/quizzes/states-easy.json";
import type { Quiz } from "@/lib/types";
import GameEngine from "@/components/GameEngine";
import QuizMenu from "@/components/QuizMenu";

interface Props {
  params: Promise<{ topic: string }>;
}

const ROUNDS_PER_GAME = 5;

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function getQuiz(topic: string): Quiz | null {
  try {
    const quiz = (topic === "states-easy" ? statesEasy : JSON.parse(
      readFileSync(join(process.cwd(), "data", "quizzes", `${topic}.json`), "utf-8")
    )) as Quiz;
    const picked = shuffle(quiz.rounds).slice(0, ROUNDS_PER_GAME).map((r, i) => ({ ...r, id: i + 1 }));
    return { ...quiz, rounds: picked };
  } catch {
    return null;
  }
}

export default async function QuizPage({ params }: Props) {
  const { topic } = await params;
  const quiz = getQuiz(topic);
  if (!quiz) notFound();

  return (
    <main className="fixed inset-0 grid grid-rows-[auto_minmax(0,1fr)] overflow-hidden bg-gray-950 pb-[env(safe-area-inset-bottom)] text-white">
      <QuizMenu topic={topic} />
      <div className="relative min-h-0 overflow-hidden">
        <div className="absolute inset-0">
          <GameEngine puzzle={quiz} mode="quiz" />
        </div>
      </div>
    </main>
  );
}
