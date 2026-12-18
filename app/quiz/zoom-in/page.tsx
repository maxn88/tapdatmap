import type { Metadata } from "next";
import QuizMenu from "@/components/QuizMenu";
import ZoomQuiz from "@/components/ZoomQuiz";
import { scoreSearchParams } from "@/lib/share-score";
import { scoreMetadata } from "@/lib/score-metadata";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const query = scoreSearchParams(await searchParams);
  const score = query.get("q") === "zoom-in" ? await scoreMetadata(query) : {};
  return { title: "Zoom In · TapDatMap", description: "Read the clue, study the satellite view, and pick the place.", ...score };
}

export default function ZoomInPage() {
  return <main className="fixed inset-0 grid grid-rows-[auto_minmax(0,1fr)] overflow-hidden bg-gray-950 pb-[env(safe-area-inset-bottom)] text-white">
    <QuizMenu topic="zoom-in" />
    <ZoomQuiz />
  </main>;
}
