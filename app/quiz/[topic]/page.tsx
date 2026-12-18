import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { readFileSync } from "fs";
import { join } from "path";
import statesEasy from "@/data/quizzes/states-easy.json";
import type { Quiz } from "@/lib/types";
import GameEngine from "@/components/GameEngine";
import QuizMenu from "@/components/QuizMenu";
import { scoreSearchParams, shareQuiz, sharedRoundIds } from "@/lib/share-score";
import { scoreMetadata } from "@/lib/score-metadata";

interface Props {
  params: Promise<{ topic: string }>;
  searchParams: Promise<Record<string,string|string[]|undefined>>;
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

function getQuiz(topic: string, ids?: number[]): Quiz | null {
  try {
    const quiz = (topic === "states-easy" ? statesEasy : JSON.parse(
      readFileSync(join(process.cwd(), "data", "quizzes", `${topic}.json`), "utf-8")
    )) as Quiz;
    const byId = new Map(quiz.rounds.map(round => [round.id, round] as const));
    const shared = ids?.map(id => byId.get(id));
    // Retain original, stable IDs rather than assigning IDs by round position.
    const picked = shared?.every(round => round !== undefined) ? shared : shuffle(quiz.rounds).slice(0, ROUNDS_PER_GAME);
    return { ...quiz, rounds: picked };
  } catch {
    return null;
  }
}

function quizId(topic: string, level: unknown) {
  return topic === "states" && level === "easy" ? "states-easy" : topic;
}

export async function generateMetadata({params,searchParams}: Props) {
  const {topic}=await params;
  const search=await searchParams;
  const q=scoreSearchParams(search);
  return q.get("q") === quizId(topic,search.level) ? scoreMetadata(q) : {};
}

export default async function QuizPage({ params, searchParams }: Props) {
  const { topic } = await params;
  if (topic === "states-easy") redirect("/quiz/states?level=easy");
  const search = await searchParams;
  const { level } = search;
  const isStates = topic === "states";
  const isEasy = isStates && level === "easy";
  const id = quizId(topic,level);
  if (!shareQuiz(id)) notFound();
  const q = scoreSearchParams(search);
  const quiz = getQuiz(id,q.get("q") === id ? sharedRoundIds(q.get("r")) : undefined);
  if (!quiz) notFound();

  return (
    <main className="fixed inset-0 grid grid-rows-[auto_minmax(0,1fr)] overflow-hidden bg-gray-950 pb-[env(safe-area-inset-bottom)] text-white">
      <div className="relative z-30">
        <QuizMenu topic={topic} />
        {isStates && (
          <nav aria-label="States difficulty" className="flex min-h-11 items-center gap-2 border-b border-white/10 bg-gray-950 px-4 py-1.5 text-sm">
            <span className="mr-1 text-xs font-semibold text-slate-300">Difficulty</span>
            {[
              { label: "Easy", href: "/quiz/states?level=easy", active: isEasy },
              { label: "Standard", href: "/quiz/states", active: !isEasy },
            ].map(({ label, href, active }) => (
              <Link key={label} href={href} scroll={false} aria-current={active ? "page" : undefined}
                className="flex min-h-9 items-center rounded-full bg-gray-800 px-3 font-semibold text-white focus-visible:outline-2 focus-visible:outline-yellow-300 aria-[current=page]:bg-yellow-400 aria-[current=page]:text-gray-950">
                {label}
              </Link>
            ))}
          </nav>
        )}
      </div>
      <div className="relative min-h-0 overflow-hidden">
        <div className="absolute inset-0">
          <GameEngine puzzle={quiz} mode="quiz" />
        </div>
      </div>
    </main>
  );
}
