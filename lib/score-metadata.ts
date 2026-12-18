import type { Metadata } from "next";
import { headers } from "next/headers";
import { parseScoreShare, scorePlayPath } from "./share-score";
import { maxPossibleScore } from "./scoring";

async function siteOrigin() {
  const h=await headers();
  const host=h.get("host")??"";
  if (/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)) return "http://"+host;
  if (/^[a-z0-9-]+\.vercel\.app$/.test(host)) return "https://"+host;
  return "https://www.tapdatmap.com";
}

export async function scoreMetadata(q: URLSearchParams): Promise<Metadata> {
  const s=parseScoreShare(q);
  if(!s)return {};
  const origin=await siteOrigin(), imageParams=new URLSearchParams(q);
  imageParams.delete("r");
  const image=`${origin}/score/card?${imageParams.toString()}`;
  const title=`TapDatMap · ${s.totalScore.toLocaleString("en-US")} / ${maxPossibleScore(s.tiles.length).toLocaleString("en-US")}`;
  const description=`${s.title} · ${s.date}${s.attempt ? ` · Attempt #${s.attempt}` : ""} · ${s.binary ? "Can you name the place?" : "How close can you get?"} Play TapDatMap.`;
  return {title,description,robots:{index:false,follow:true},
    openGraph:{type:"website",siteName:"TapDatMap",title,description,url:origin+scorePlayPath(q),images:[{url:image,width:1080,height:632,alt:`TapDatMap scorecard for ${s.title}`}]},
    twitter:{card:"summary_large_image",title,description,images:[image]},
  };
}

