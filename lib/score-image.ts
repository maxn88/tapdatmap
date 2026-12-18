import { maxPossibleScore, scoreHue, SCORE_TIME_ZONE } from "./scoring";

type ScoreTile = { roundNumber: number; score: number } & ({ distanceMiles: number; distanceCapped?: boolean } | { caption: string });
export interface ScoreImage { title: string; date: string; attempt?: number; binary?: boolean; totalScore: number; tiles: ScoreTile[] }

export function scoreDate(puzzleDate?: string) {
  if (puzzleDate && /^\d{4}-\d{2}-\d{2}$/.test(puzzleDate)) {
    const date = new Date(puzzleDate + "T12:00:00Z");
    if (!Number.isNaN(date.valueOf())) return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", dateStyle: "medium" }).format(date);
  }
  return new Intl.DateTimeFormat("en-US", { timeZone: SCORE_TIME_ZONE, dateStyle: "medium" }).format(new Date());
}

export function tileDistance(miles: number, distanceCapped = false) {
  if (distanceCapped) return "500+ mi";
  if (miles === 0) return "0 mi";
  if (miles < 1) return "<1 mi";
  return `${Math.round(miles).toLocaleString("en-US")} mi`;
}

export function tileCaption(tile: ScoreTile) {
  return "caption" in tile ? tile.caption : tileDistance(tile.distanceMiles, tile.distanceCapped);
}

export function drawScoreImage(canvas: HTMLCanvasElement, { title, date, attempt, totalScore, tiles, binary }: ScoreImage) {
  const rows = Math.max(1, Math.ceil(tiles.length / 5));
  canvas.width=1080; canvas.height=632+(rows-1)*164;
  const c=canvas.getContext("2d");
  if (!c) throw new Error("Image rendering is unavailable");
  const pill=(x:number,y:number,w:number,h:number,r:number,color:string,stroke?:string)=>{
    c.beginPath(); c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill();
    if(stroke){c.strokeStyle=stroke;c.lineWidth=2;c.stroke();}
  };
  const text=(x:number,y:number,s:string,size:number,color:string,bold=false,right=false)=>{
    c.fillStyle=color;c.font=`${bold?750:500} ${size}px system-ui, sans-serif`;c.textBaseline="top";c.textAlign=right?"right":"left";c.fillText(s,x,y);
  };
  const fmt=(n:number)=>n.toLocaleString("en-US");
  const plus=(rows-1)*164;
  c.fillStyle="#0b1322";c.fillRect(0,0,1080,canvas.height);
  pill(27,27,1026,577+plus,32,"#111c30","#344259");
  c.save();c.beginPath();c.rect(728,49,286,175);c.clip();
  for(let i=0;i<7;i++){c.beginPath();c.ellipse(823+i*43,127,78,84,0,.79,2.69);c.strokeStyle="#1d2b42";c.lineWidth=2;c.stroke();}
  c.restore();
  pill(64,64,48,48,12,"#f9ce59");
  c.beginPath();c.arc(88,83,10,0,Math.PI*2);c.fillStyle="#152039";c.fill();
  c.beginPath();c.moveTo(80,88);c.lineTo(96,88);c.lineTo(88,102);c.closePath();c.fill();
  c.beginPath();c.arc(88,83,3,0,Math.PI*2);c.fillStyle="#f9ce59";c.fill();
  text(126,70,"TapDatMap",34,"#e9eff8",true);
  text(1015,80,date,22,"#b9c7d8",true,true);
  if (attempt) text(1015,109,`Attempt #${attempt}`,19,"#b9c7d8",false,true);
  const heading=`${title.toUpperCase()}  •  ${tiles.length} ROUNDS`;
  text(64,152,heading.length>65 ? heading.slice(0,62)+"…" : heading,21,"#b9c7d8",true);
  const total=fmt(totalScore);
  text(60,192,total,110,"#fff",true);
  const offset=60+c.measureText(total).width+28;
  text(offset,246,"/ "+fmt(maxPossibleScore(tiles.length)),39,"#bac8de",true);
  tiles.forEach((tile,i)=>{
    const x=64+(i%5)*193,y=344+Math.floor(i/5)*164;
    const accent=`hsl(${scoreHue(tile.score)} 85% 67%)`;
    pill(x,y,180,152,17,"#182740","#354664");
    pill(x+11,y+11,158,12,6,accent);
    text(x+16,y+39,`ROUND ${tile.roundNumber}`,16,"#b8c8dc",true);
    text(x+15,y+65,fmt(tile.score),35,accent,true);
    text(x+16,y+113,tileCaption(tile),19,"#c5d3e6");
  });
  c.strokeStyle="#334259";c.beginPath();c.moveTo(64,529+plus);c.lineTo(1016,529+plus);c.stroke();
  text(66,550+plus,"TAPDATMAP.COM",19,"#f9ce59",true);
  text(1013,550+plus,binary ? "Can you name the place?" : "How close can you get?",21,"#c5d3e6",false,true);
}

export function createScoreImage(data: ScoreImage): Promise<File> {
  const c=document.createElement("canvas");
  drawScoreImage(c,data);
  return new Promise((resolve,reject)=>c.toBlob(blob=>{
    if (!blob) { reject(new Error("Could not export the score image"));return; }
    resolve(new File([blob], "tapdatmap-score.png", {type:"image/png"}));
  },"image/png"));
}
