import { ImageResponse } from "next/og";
import { parseScoreShare } from "@/lib/share-score";
import { tileCaption } from "@/lib/score-image";
import { maxPossibleScore, scoreHue } from "@/lib/scoring";

export const runtime = "nodejs";

export function GET(req:Request) {
  const s=parseScoreShare(new URL(req.url).searchParams);
  if(!s)return new Response("Invalid scorecard",{status:404});
  const fmt=(n:number)=>n.toLocaleString("en-US");
  return new ImageResponse(
    <div style={{width:1080,height:632,display:"flex",padding:27,background:"#0b1322",color:"#e9eff8"}}>
      <div style={{width:"100%",height:"100%",display:"flex",flexDirection:"column",padding:"33px 35px 30px",background:"#111c30",border:"2px solid #344259",borderRadius:32}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
          <div style={{display:"flex",alignItems:"center",fontSize:34,fontWeight:700,gap:14}}>
            <div style={{display:"flex",justifyContent:"center",alignItems:"center",width:48,height:48,borderRadius:12,background:"#f9ce59",color:"#152039"}}><svg width="25" height="29" viewBox="0 0 24 28"><path d="M12 1a10 10 0 0 0-10 10c0 7 10 16 10 16s10-9 10-16A10 10 0 0 0 12 1z" fill="#152039"/><circle cx="12" cy="11" r="3.5" fill="#f9ce59"/></svg></div>TapDatMap
          </div>
          <div style={{display:"flex",flexDirection:"column",alignItems:"flex-end",fontSize:22,fontWeight:700,color:"#b9c7d8"}}>
            <span>{s.date}</span>
            {s.attempt && <span style={{fontSize:19,fontWeight:500}}>Attempt #{s.attempt}</span>}
          </div>
        </div>
        <div style={{display:"flex",fontSize:21,fontWeight:700,color:"#b9c7d8",marginTop:30}}>{s.title.toUpperCase()} · {s.tiles.length} ROUNDS</div>
        <div style={{display:"flex",alignItems:"baseline",marginTop:3,fontSize:100,fontWeight:700,color:"#ffffff"}}>
          {fmt(s.totalScore)}<span style={{fontSize:40,color:"#bac8de",marginLeft:24}}>/ {fmt(maxPossibleScore(s.tiles.length))}</span>
        </div>
        <div style={{display:"flex",gap:13,marginTop:17}}>
          {s.tiles.map(t=>{
            const accent=`hsl(${scoreHue(t.score)},85%,67%)`;
            return <div key={t.roundNumber} style={{width:180,height:152,display:"flex",flexDirection:"column",border:"1px solid #354664",borderRadius:17,padding:"10px 12px",background:"#182740"}}>
              <div style={{height:12,borderRadius:6,background:accent}}/>
              <div style={{display:"flex",fontSize:16,color:"#b8c8dc",marginTop:12,fontWeight:700}}>ROUND {t.roundNumber}</div>
              <div style={{display:"flex",fontSize:36,color:accent,fontWeight:700}}>{fmt(t.score)}</div>
              <div style={{display:"flex",fontSize:19,color:"#c5d3e6"}}>{tileCaption(t)}</div>
            </div>
          })}
        </div>
        <div style={{display:"flex",justifyContent:"space-between",borderTop:"2px solid #334259",marginTop:28,paddingTop:16,fontSize:19,color:"#c5d3e6"}}>
          <span style={{color:"#f9ce59",fontWeight:700}}>TAPDATMAP.COM</span><span>{s.binary ? "Can you name the place?" : "How close can you get?"}</span>
        </div>
      </div>
    </div>,
    {width:1080,height:632,headers:{"Cache-Control":"public, max-age=86400, s-maxage=604800","X-Content-Type-Options":"nosniff"}},
  );
}
