import { dailyLevelPath, isDailyLevel } from "@/lib/difficulty";
import Link from "next/link";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { parseScoreShare, scoreSearchParams, shareQuiz } from "@/lib/share-score";
import { maxPossibleScore } from "@/lib/scoring";

interface Props {searchParams:Promise<Record<string,string|string[]|undefined>>}

async function siteOrigin() {
  const h=await headers();
  const host=h.get("host")??"";
  if (/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)) return "http://"+host;
  if (/^[a-z0-9-]+\.vercel\.app$/.test(host)) return "https://"+host;
  return "https://www.tapdatmap.com";
}

export async function generateMetadata({searchParams}:Props):Promise<Metadata> {
  const q=scoreSearchParams(await searchParams);
  const s=parseScoreShare(q);
  if(!s)return {title:"TapDatMap score"};
  const origin=await siteOrigin(), image=`${origin}/score/card?${q.toString()}`;
  const title=`TapDatMap · ${s.totalScore.toLocaleString("en-US")} / ${maxPossibleScore(s.tiles.length).toLocaleString("en-US")}`;
  const description=`${s.title} · ${s.date}${s.attempt ? ` · Attempt #${s.attempt}` : ""} · How close can you get? Play TapDatMap.`;
  return {title,description,robots:{index:false,follow:true},
    openGraph:{type:"website",siteName:"TapDatMap",title,description,url:`${origin}/score?${q.toString()}`,images:[{url:image,width:1080,height:632,alt:`TapDatMap scorecard for ${s.title}`}]},
    twitter:{card:"summary_large_image",title,description,images:[image]},
  };
}

export default async function ScorePage({searchParams}:Props) {
  const q=scoreSearchParams(await searchParams);
  const s=parseScoreShare(q);
  if(!s)notFound();
  const level=q.get("l");
  const playHref=shareQuiz(q.get("q"))?.href ?? (isDailyLevel(level)?dailyLevelPath(level):"/");
  return (
    <main className="min-h-dvh overflow-y-auto bg-gray-950 px-4 py-6 text-slate-100">
      <div className="mx-auto flex max-w-2xl flex-col gap-5">
        <Link href={playHref} className="block rounded-3xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-yellow-400">
          {/* This is a self-rendered OG PNG. The preview itself links to the game. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img alt={`${s.title}, ${s.date}.${s.attempt ? ` Attempt #${s.attempt}.` : ""} ${s.totalScore.toLocaleString("en-US")} out of ${maxPossibleScore(s.tiles.length).toLocaleString("en-US")} points. Play TapDatMap.`} width={1080} height={632} src={"/score/card?"+q.toString()} className="h-auto w-full rounded-3xl"/>
        </Link>
        <Link href={playHref} className="rounded-2xl bg-yellow-400 px-5 py-3 text-center font-bold text-slate-950">Play TapDatMap →</Link>
      </div>
    </main>
  );
}
