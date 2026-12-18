"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import type { Boundary } from "@/lib/boundaries";
import type { Round } from "@/lib/types";

type XY = [number,number];
type Region = {id:string; x:number;y:number; w:number;h:number; left:number;right:number;low:number;high:number};
const R:Region[]=[
  {id:"contiguous",x:22,y:23,w:956,h:421,left:-126,right:-65,low:23.2,high:50.2},
  {id:"alaska",x:22,y:470,w:300,h:150,left:-190,right:-128,low:50,high:72.7},
  {id:"hawaii",x:346,y:470,w:221,h:150,left:-161,right:-154.2,low:18.6,high:22.8},
];
const W=1000,H=646; const full=[0,0,W,H] as const;
const regionFor=(lat:number,lng:number)=>lat>=50&&(lng< -126||lng>160)?R[1]:lng< -145&&lng> -165&&lat<23?R[2]:R[0];
function proj(q:Region,lng:number,lat:number):XY {
  const normalized=q.id==="alaska"&&lng>0?lng-360:lng;
  return [q.x+(normalized-q.left)/(q.right-q.left)*q.w,q.y+(q.high-lat)/(q.high-q.low)*q.h];
}
function unproj(x:number,y:number):XY|null{
  const r=R.find(q=>x>=q.x&&x<=q.x+q.w&&y>=q.y&&y<=q.y+q.h);
  if(!r) return null;
  const lng=r.left+(x-r.x)/r.w*(r.right-r.left);
  return [((lng+180)%360+360)%360-180,r.high-(y-r.y)/r.h*(r.high-r.low)];
}
type Outline = Record<string,XY[][][]>;
function pathFor(polys:XY[][][],r:Region) {
  return polys.map(p=>p.map(ring=>ring.map(([lng,lat],i)=>{
    const [x,y]=proj(r,lng,lat);return (i?"L":"M")+x.toFixed(2)+","+y.toFixed(2);
  }).join("")+"Z").join("")).join("");
}
const longitudeBins=(q:Region)=>Array.from({length:5},(_,i)=>q.left+(q.right-q.left)*(i+1)/6);
const latitudeBins=(q:Region)=>Array.from({length:3},(_,i)=>q.low+(q.high-q.low)*(i+1)/4);
type Props = {
 round:Round|null;phase:string;onGuess:(lat:number,lng:number)=>void;
 guessPin:{lat:number;lng:number}|null;boundary:Boundary|null;boundaryTarget?:XY;showInsetLabels?:boolean;
};
export default function OutlineMap({round,phase,onGuess,guessPin,boundary,boundaryTarget,showInsetLabels=true}:Props){
  const [out,setOut]=useState<Outline|null>(null),[failed,setFailed]=useState(false);
  const [view,setView]=useState<readonly [number,number,number,number]>(full);
  const [retry,setRetry]=useState(0);
  const svg=useRef<SVGSVGElement|null>(null);
  const drag=useRef<{id:number;clientX:number;clientY:number;scale:number;vx:number;vy:number;moved:boolean}|null>(null);
  useEffect(()=>{
    const a=new AbortController();
    fetch("/map-outline.json",{signal:a.signal}).then(r=>{if(!r.ok)throw Error("map outline");return r.json();})
      .then(d=>{if(!a.signal.aborted)setOut(d)}).catch(()=>{if(!a.signal.aborted)setFailed(true)});
    return ()=>a.abort();
  },[retry]);
  function limit(x:number,y:number,w:number,h:number):readonly [number,number,number,number]{
    return [Math.max(0,Math.min(W-w,x)),Math.max(0,Math.min(H-h,y)),w,h];
  }
  function zoom(by:number,center?:XY){
    setView(([x,y,w,h])=>{
      const nextW=Math.min(W,Math.max(W/13,w/by)),nextH=nextW*H/W;
      const [cx,cy]=center??[x+w/2,y+h/2];
      return limit(cx-(cx-x)*nextW/w,cy-(cy-y)*nextH/h,nextW,nextH);
    });
  }
  function local(clientX:number,clientY:number):XY|null{
    const matrix=svg.current?.getScreenCTM()?.inverse();if(!matrix)return null;
    const p=new DOMPoint(clientX,clientY).matrixTransform(matrix);return [p.x,p.y];
  }
  function start(e:PointerEvent<SVGSVGElement>){
    if(e.button!==0||drag.current)return;
    const a=svg.current?.getScreenCTM()?.a;
    if(!a)return;
    drag.current={id:e.pointerId,clientX:e.clientX,clientY:e.clientY,scale:a,vx:view[0],vy:view[1],moved:false};
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e:PointerEvent<SVGSVGElement>){
    const p=drag.current;if(!p||p.id!==e.pointerId)return;
    const dx=e.clientX-p.clientX,dy=e.clientY-p.clientY;
    if(!p.moved&&Math.hypot(dx,dy)<7)return;
    p.moved=true;
    setView(limit(p.vx-dx/p.scale,p.vy-dy/p.scale,view[2],view[3]));
  }
  function end(e:PointerEvent<SVGSVGElement>){
    const p=drag.current;if(!p||p.id!==e.pointerId)return;
    drag.current=null;
    if(!out||p.moved||phase!=="guessing")return;
    const at=local(e.clientX,e.clientY);const hit=at&&unproj(...at);if(hit)onGuess(hit[1],hit[0]);
  }
  const revealed=phase==="result"&&round;
  const target= revealed&&(boundary?boundaryTarget:[round.lng,round.lat] as XY);
  const pGuess=guessPin&&proj(regionFor(guessPin.lat,guessPin.lng),guessPin.lng,guessPin.lat);
  const pTarget=target&&proj(regionFor(target[1],target[0]),target[0],target[1]);
  const ans=round&&regionFor(round.lat,round.lng);
  const size=view[2]/W;
  return <div className="relative flex h-full min-h-0 w-full bg-[#0a192b]">
    <svg ref={svg} viewBox={view.join(" ")} aria-label={`U.S. ${showInsetLabels ? "map" : "map with state outlines"}. Tap a location to guess, or focus the map and use the arrow keys and Enter.`}
      role="group" tabIndex={0} className="h-full w-full touch-none focus-visible:outline-2 focus-visible:outline-yellow-300"
      style={{cursor:phase==="guessing"?"crosshair":"grab"}}
      onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={()=>{drag.current=null}}
      onKeyDown={e=>{
        const [x,y,w,h]=view;
        if(e.key==="+"||e.key==="="){e.preventDefault();zoom(1.7);}
        else if(e.key==="-"){e.preventDefault();zoom(1/1.7);}
        else if(e.key.toLowerCase()==="r"){e.preventDefault();setView(full);}
        else if(e.key==="Enter"&&phase==="guessing"&&out){e.preventDefault();const hit=unproj(x+w/2,y+h/2);if(hit)onGuess(hit[1],hit[0]);}
        else if(e.key.startsWith("Arrow")){
          e.preventDefault();
          setView(limit(x+(e.key==="ArrowLeft"?-w*.12:e.key==="ArrowRight"?w*.12:0),y+(e.key==="ArrowUp"?-h*.12:e.key==="ArrowDown"?h*.12:0),w,h));
        }
      }}>
      <defs>
        {R.map(r=><clipPath key={r.id} id={"outline-"+r.id}><rect x={r.x} y={r.y} width={r.w} height={r.h}/></clipPath>)}
      </defs>
      {R.map(r=><g key={r.id} clipPath={`url(#outline-${r.id})`}>
        <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={r.id==="contiguous"?0:10} fill={r.id==="contiguous"?"#11263d":"#162c42"}/>
        {longitudeBins(r).map(l=>{const [x]=proj(r,l,r.low);return <path key={l} d={`M${x},${r.y}v${r.h}`} stroke="#213c53" strokeWidth=".9"/>})}
        {latitudeBins(r).map(l=>{const [,y]=proj(r,r.left,l);return <path key={l} d={`M${r.x},${y}h${r.w}`} stroke="#213c53" strokeWidth=".9"/>})}
        {out&&Object.entries(out).filter(([id])=>r.id==="alaska"?id==="02":r.id==="hawaii"?id==="15":id!=="02"&&id!=="15")
          .map(([id,coords])=><path key={id} data-state-outline={id} d={pathFor(coords,r)} fill="#314e51" fillRule="evenodd" stroke="#819991" strokeWidth="1.25" vectorEffect="non-scaling-stroke"/>)}
        {revealed&&boundary&&ans?.id===r.id&&<path d={pathFor((boundary.type==="Polygon"?[boundary.coordinates]:boundary.coordinates) as XY[][][],r)} fill="#59e29070" fillRule="evenodd" stroke="#72f0a5" strokeWidth="2.3" vectorEffect="non-scaling-stroke"/>}
        {showInsetLabels&&r.id!=="contiguous"&&<text x={r.x+10} y={r.y+18} fontSize="13" fontWeight="700" fill="#c3d0dd">{r.id==="alaska"?"ALASKA":"HAWAII"}</text>}
      </g>)}
      {pGuess&&pTarget&&<line x1={pGuess[0]} y1={pGuess[1]} x2={pTarget[0]} y2={pTarget[1]} stroke="#ffda69" strokeDasharray="4 3" vectorEffect="non-scaling-stroke" strokeWidth="2"/>}
      {pTarget&&<circle cx={pTarget[0]} cy={pTarget[1]} r={7*size} fill="#60e7a0" stroke="#fff" vectorEffect="non-scaling-stroke"/>}
      {pGuess&&<circle cx={pGuess[0]} cy={pGuess[1]} r={7*size} fill="#67c7ff" stroke="#fff" vectorEffect="non-scaling-stroke"/>}
      {!pGuess&&phase==="guessing"&&<g className="hidden [svg:focus_&]:block" stroke="#fdd467" strokeWidth={2*size} pointerEvents="none">
        <line x1={view[0]+view[2]/2-9*size} x2={view[0]+view[2]/2+9*size} y1={view[1]+view[3]/2} y2={view[1]+view[3]/2}/>
        <line x1={view[0]+view[2]/2} x2={view[0]+view[2]/2} y1={view[1]+view[3]/2-9*size} y2={view[1]+view[3]/2+9*size}/>
      </g>}
    </svg>
    {!out&&<div className="absolute inset-0 flex items-center justify-center" role="status">
      {failed?<button className="rounded-lg bg-yellow-300 px-4 py-2 text-slate-950" onClick={()=>{setFailed(false);setRetry(n=>n+1)}}>Retry loading map</button>:<span className="rounded bg-slate-900 px-4 py-2">Loading map…</span>}
    </div>}
    {out&&<><div className="absolute bottom-2 left-2 rounded-md bg-slate-950/80 px-2 py-1 text-[10px] text-slate-200">Outline map · U.S. Census TIGERweb</div>
      <div className="absolute right-2 top-2 flex gap-1">
        <button type="button" aria-label="Zoom in" onClick={()=>zoom(1.7)} className="min-h-10 min-w-10 rounded-lg bg-slate-950/90 text-xl font-semibold text-white">+</button>
        <button type="button" aria-label="Zoom out" onClick={()=>zoom(1/1.7)} className="min-h-10 min-w-10 rounded-lg bg-slate-950/90 text-xl font-semibold text-white">−</button>
        <button type="button" aria-label="Reset map" onClick={()=>setView(full)} className="min-h-10 rounded-lg bg-slate-950/90 px-2 text-xs font-semibold text-white">Reset</button>
      </div></>}
  </div>;
}
