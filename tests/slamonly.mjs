// How far do slams alone get you? A bot that never attacks, picks up or throws: it hides in a corner
// and slams windows into each other. Real mouse and keyboard. run: node tests/slamonly.mjs [lives=4] [levels]
import fs from 'node:fs';
import {launch,sleep,PORT} from './lib.mjs';
const lives=+(process.argv[2]||4),levels=(process.argv[3]||'1,2,3,4,5').split(',').map(n=>+n-1),LIMIT=90e3;
const BRAIN=fs.readFileSync(new URL('./brain.js',import.meta.url),'utf8');
// the best door to slam: one on my side, with the most enemies near it
const PICK=`(()=>{const s=forceQuit.s,me=s.me,r=document.querySelector('#desk').getBoundingClientRect(),scr=(x,y)=>[r.left+s.camx+x*s.scale,r.top+s.camy+y*s.scale];
 const o=s.doors.filter(d=>!(d.a.pin&&d.b.pin)).map(d=>{const cx=(d.x0+d.x1)/2,cy=(d.y0+d.y1)/2,q=e=>d.v?Math.hypot(Math.max(0,Math.abs(e.x-cx)-66),e.y-cy):Math.hypot(e.x-cx,Math.max(0,Math.abs(e.y-cy)-66));const near=s.ens.filter(e=>(e.w===d.a||e.w===d.b)&&q(e)<(e.k==='sys'?999:88)).length,some=s.ens.some(e=>e.w===d.a||e.w===d.b);return{d,cx,cy,near,some}}).filter(o=>o.some).sort((a,b)=>b.near-a.near)[0];
 const far=w=>{const cs=[[18,18],[w.w-18,18],[18,w.h-18],[w.w-18,w.h-18]].map(c=>[w.x+c[0],w.y+c[1]]);const ds=s.doors.filter(d=>d.a===w||d.b===w);return cs.sort((a,b)=>Math.min(9999,...ds.map(d=>Math.hypot((d.x0+d.x1)/2-b[0],(d.y0+d.y1)/2-b[1])))-Math.min(9999,...ds.map(d=>Math.hypot((d.x0+d.x1)/2-a[0],(d.y0+d.y1)/2-a[1])))).find(c=>forceQuit.ok(c[0],c[1],13))};
 const out={st:s.st,n:s.ens.length,hide:far(me.w),grip:me.grip};if(!o)return out;out.near=o.near;
 const{d}=o;let w=d.a===me.w?d.b:d.b===me.w?d.a:!d.a.pin?d.a:d.b,t=w===d.a?d.b:d.a;if(w.pin)[w,t]=[t,w];const k=d.v?[0,w.y<t.y?-1:1]:[w.x<t.x?-1:1,0];
 for(let x=w.x+16;x<w.x+w.w-14;x+=12){const y=w.y-13;if(s.doors.some(q=>x>=q.x0-4&&x<=q.x1+4&&y>=q.y0-6&&y<=q.y1+6)||s.ens.some(e=>Math.hypot(e.x-x,e.y-y)<60))continue;out.g=scr(x,y);out.off=scr(x+k[0]*92,y+k[1]*92);out.past=scr(x-k[0]*30,y-k[1]*30);break}return out})()`;
async function dodge(b,hide){const p=await b.call(o=>fqBrain.think(o),{hide});await b.kb.set(p.keys);return p}
async function life(b,li){await b.start(li);await b.ev('fqBrain.forget()');const t0=Date.now();const total=await b.ev('forceQuit.s.ens.length');let dry=0,slams=0,lo=100,n=total;
  while(Date.now()-t0<LIMIT){const q=await b.ev(PICK);lo=Math.min(lo,q.grip??100);n=q.n??n;if(q.st==='dead')return{end:'died',n,total,t:(Date.now()-t0)/1e3,slams,dry,lo};if(q.st!=='play')return{end:'CLEARED',n:0,total,t:(Date.now()-t0)/1e3,slams,dry,lo};
    const p=await dodge(b,q.hide);
    if(q.g&&q.near){if(q.grip<15){dry++;await b.frames(1);continue}await b.mouse.move(...q.g);await b.frames(1);await b.mouse.down();await b.mouse.move(...q.off);for(let i=0;i<7;i++){await dodge(b,q.hide);await b.frames(1)}await b.mouse.move(...q.past);for(let i=0;i<8;i++)await b.frames(1);await b.mouse.up();slams++;await b.frames(4)}
    else if(p.drag&&p.grip>p.drag.cost*.07+20){await b.mouse.move(...p.drag.grab);await b.frames(1);await b.mouse.down();for(const pt of p.drag.pts){await b.mouse.move(...pt);await b.frames(1)}await b.frames(5);await b.mouse.up()}
    else if(q.g&&Date.now()%1500<150&&q.grip>40){await b.mouse.move(...q.g);await b.frames(1);await b.mouse.down();await b.mouse.move(...q.off);await sleep(160);await b.mouse.move(...q.past);await sleep(160);await b.mouse.up();slams++}
    await b.frames(1)}
  return{end:'time out',n,total,t:LIMIT/1e3,slams,dry,lo}}
await Promise.all(levels.map(async(li,k)=>{const b=await launch({port:PORT+k});try{await b.nav();await b.ev(BRAIN);for(let i=0;i<lives;i++){const r=await life(b,li);console.log(`level ${li+1} life ${i+1}: ${r.end} after ${r.t.toFixed(0)} s, closed ${r.total-r.n} of ${r.total}, ${r.slams} slams, waited for grip ${r.dry} times, lowest grip ${r.lo.toFixed(0)}`);if(b.mouse.isDown)await b.mouse.up();await b.kb.clear();await b.nav();await b.ev(BRAIN)}}catch(e){console.log(li+1,e.stack)}finally{await b.close()}}));
process.exit();
