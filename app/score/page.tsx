import { notFound, redirect } from "next/navigation";
import { parseScoreShare, scorePlayPath, scoreSearchParams } from "@/lib/share-score";

interface Props {searchParams:Promise<Record<string,string|string[]|undefined>>}

export default async function LegacyScorePage({searchParams}:Props) {
  const q=scoreSearchParams(await searchParams);
  if (!parseScoreShare(q)) notFound();
  redirect(scorePlayPath(q));
}
