"use client";

import Link from "next/link";
import { useRef } from "react";

const quizzes = [
  { id: null, label: "Daily challenge", emoji: "📅" },
  { id: "states", label: "States", emoji: "🗺️" },
  { id: "states-easy", label: "States · Easy", emoji: "🗺️" },
  { id: "national-parks", label: "National Parks", emoji: "🏔️" },
  { id: "monuments", label: "Monuments", emoji: "🗽" },
  { id: "universities", label: "Universities", emoji: "🎓" },
  { id: "state-capitals", label: "State Capitals", emoji: "🏛️" },
];

export default function QuizMenu({ topic = null }: { topic?: string | null }) {
  const menu = useRef<HTMLDetailsElement>(null);
  const summary = useRef<HTMLElement>(null);
  const current = quizzes.find(quiz => quiz.id === topic);
  return (
    <details ref={menu} className="relative z-30 shrink-0 border-b border-white/10 bg-gray-950"
      onKeyDown={event => {
        if (event.key === "Escape" && menu.current?.open) {
          menu.current.open = false;
          summary.current?.focus();
        }
      }}>
      <summary ref={summary} className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-4 text-sm font-semibold focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-yellow-300 [&::-webkit-details-marker]:hidden">
        <span>{current?.label ?? "Map quiz"}</span>
        <span className="text-yellow-400">Choose a quiz <span aria-hidden="true">▾</span></span>
      </summary>
      <nav aria-label="Quiz topics" className="absolute inset-x-0 top-full flex max-h-[60dvh] flex-wrap gap-2 overflow-y-auto border-b border-white/10 bg-gray-950 p-3 shadow-xl">
        {quizzes.map(q => (
          <Link key={q.id ?? "daily"} href={q.id ? `/quiz/${q.id}` : "/"} scroll={false}
            aria-current={q.id === topic ? "page" : undefined}
            className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-gray-800 px-3 py-1 text-sm text-white transition-colors hover:bg-gray-700 aria-[current=page]:bg-yellow-400 aria-[current=page]:text-gray-950"
            onClick={() => { if (menu.current) menu.current.open = false; }}>
            <span aria-hidden="true">{q.emoji}</span>
            <span>{q.label}</span>
          </Link>
        ))}
      </nav>
    </details>
  );
}
