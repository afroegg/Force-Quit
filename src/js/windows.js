// ---------- geometry: walkable = window bodies + doors - blocks ----------
function link(){
  const old=doors,same=(o,d)=>o.a===d.a&&o.b===d.b&&o.v===d.v,pair=d=>pkey(d.a,d.b);doors=[];
  for(const a of wins)for(const b of wins){if(a===b||a.mz>0||b.mz>0||spent.has(pkey(a,b)))continue;
    if(abs(a.x+a.w-b.x)<1.5){const y0=max(a.y,b.y),y1=min(a.y+a.h,b.y+b.h);if(y1-y0>=52){const m=(y0+y1)/2,h=min(66,(y1-y0)/2);doors.push({a,b,v:0,x0:b.x-5,x1:b.x+5,y0:m-h,y1:m+h})}}
    if(abs(a.y+a.h-(b.y-TB))<1.5){const x0=max(a.x,b.x),x1=min(a.x+a.w,b.x+b.w);if(x1-x0>=52){const m=(x0+x1)/2,h=min(66,(x1-x0)/2);doors.push({a,b,v:1,x0:m-h,x1:m+h,y0:b.y-TB-4,y1:b.y+1})}}}
  for(const d of doors){const o=old.find(o=>same(o,d));d.fresh=!o;d.d=o?o.d:el('door','',world);d.d.style.width=d.x1-d.x0+'px';d.d.style.height=d.y1-d.y0+'px';put(d.d,d.x0,d.y0)}
  for(const o of old)if(!doors.some(d=>d.d===o.d)){o.d.remove();if(st==='play'&&!autoMv&&!doors.some(d=>pair(d)===pair(o)))spent.add(pair(o))} // two windows connect once
}
const inW=(w,x,y,r)=>x>=w.x+r&&x<=w.x+w.w-r&&y>=w.y+r&&y<=w.y+w.h-r;
function ok(x,y,r){
  let f=false;
  for(const w of wins)if(!(w.mz>0)&&inW(w,x,y,r)){for(const b of w.bk){const bx=w.x+b[0],by=w.y+b[1];if(x>bx-r&&x<bx+b[2]+r&&y>by-r&&y<by+b[3]+r)return false}f=true;break}
  if(f)return true;
  for(const d of doors)if(d.v?(x>=d.x0+r&&x<=d.x1-r&&y>=d.y0-r&&y<=d.y1+r):(y>=d.y0+r&&y<=d.y1-r&&x>=d.x0-r&&x<=d.x1+r))return true;
  return false;
}
function los(ax,ay,bx,by,r=2){const l=hypot(bx-ax,by-ay),n=Math.ceil(l/min(7,r*1.9));for(let i=1;i<n;i++)if(!ok(ax+(bx-ax)*i/n,ay+(by-ay)*i/n,r))return false;return true}
function step(o,dx,dy,r){let m=false;if(dx&&ok(o.x+dx,o.y,r)){o.x+=dx;m=true}if(dy&&ok(o.x,o.y+dy,r)){o.y+=dy;m=true}own(o);return m}
function own(o){if(inW(o.w,o.x,o.y,0))return;for(const w of wins)if(w!==o.w&&!(w.mz>0)&&inW(w,o.x,o.y,0)){o.w=w;return}}
function tuck(o,r){if(ok(o.x,o.y,r))return;o.x=clamp(o.x,o.w.x+r+.5,o.w.x+o.w.w-r-.5);o.y=clamp(o.y,o.w.y+r+.5,o.w.y+o.w.h-r-.5);
  for(let q=6;q<140&&!ok(o.x,o.y,r);q+=6)for(let a=0;a<6.2;a+=.4)if(inW(o.w,o.x+cos(a)*q,o.y+sin(a)*q,r)&&ok(o.x+cos(a)*q,o.y+sin(a)*q,r)){o.x+=cos(a)*q;o.y+=sin(a)*q;return}}
function place(){for(const w of wins)put(w.d,w.x,w.y-TB)}
function moveWin(w,tx,ty,gx=tx,gy=ty){ // gx,gy: where the mover wants to end up; the magnet lets go when that is out of its reach
  const ox=w.x,oy=w.y,F=o=>[o.x,o.y-TB,o.x+o.w,o.y+o.h];
  const sweep=(ax)=>{let to=ax?ty:tx;to=ax?clamp(to,TB+3,H-w.h-3):clamp(to,3,W-w.w-3);const from=ax?w.y:w.x;
    for(const o of wins){if(o===w)continue;const a=F(w),b=F(o);
      if(!ax&&a[1]<b[3]-.01&&a[3]>b[1]+.01){if(to>from&&from+w.w<=b[0]+1)to=min(to,b[0]-w.w);if(to<from&&from>=b[2]-1)to=max(to,b[2])}
      if(ax&&a[0]<b[2]-.01&&a[2]>b[0]+.01){if(to>from&&from+w.h<=b[1]+1)to=min(to,b[1]-w.h);if(to<from&&from-TB>=b[3]-1)to=max(to,b[3]+TB)}}
    if(ax)w.y=to;else w.x=to};
  const xf=abs(tx-ox)>abs(ty-oy);sweep(!xf);sweep(xf);
  // magnet: close small gaps
  for(const o of wins){if(o===w||o.mz>0||spent.has(pkey(o,w)))continue;const a=F(w),b=F(o),oy2=min(w.y+w.h,o.y+o.h)-max(w.y,o.y),ox2=min(a[2],b[2])-max(a[0],b[0]);let dx=0,dy=0;
    if(oy2>50){const g1=b[0]-a[2],g2=a[0]-b[2];if(g1>0&&g1<=14&&b[0]-gx-w.w<=14)dx=g1;else if(g2>0&&g2<=14&&gx-b[2]<=14)dx=-g2}
    if(!dx&&ox2>50){const g1=b[1]-a[3],g2=a[1]-b[3];if(g1>0&&g1<=14&&b[1]-gy-w.h<=14)dy=g1;else if(g2>0&&g2<=14&&gy-TB-b[3]<=14)dy=-g2}
    if(dx||dy){const n=[a[0]+dx,a[1]+dy,a[2]+dx,a[3]+dy];if(!wins.some(p=>p!==w&&(q=>n[0]<q[2]-.01&&n[2]>q[0]+.01&&n[1]<q[3]-.01&&n[3]>q[1]+.01)(F(p)))){w.x+=dx;w.y+=dy;break}}}
  const dx=w.x-ox,dy=w.y-oy;if(hypot(dx,dy)<1e-6){w.x=ox;w.y=oy;return 0}
  for(const o of [me,...ens,...items,...debs])if(o.w===w){o.x+=dx;o.y+=dy}
  link();tuck(me,R);for(const e of ens)tuck(e,min(R,EN[e.k].rad));for(const i of items)tuck(i,8);place();flowT=0;
  return hypot(dx,dy);
}
// slam: a fast new dock. Right at the door, popups close and tougher things are stunned. Further out, popups only fall over. Bosses ignore it.
function docked(w,v){let any=false;
  for(const d of doors)if(d.fresh&&(d.a===w||d.b===w)){d.fresh=false;any=true;const cx=(d.x0+d.x1)/2,cy=(d.y0+d.y1)/2,hard=v>SLAM.v;
    sfx(hard?'slam':'dock');fly(cx,cy-14,hard?'SLAM':'Linked');if(!hard)continue;shake=max(shake,min(16,v/70));done.slam=1;run.slam=1;ring(cx,cy);
    for(const e of [...ens]){if(e.w!==d.a&&e.w!==d.b)continue;const q=hypot(max(0,d.x0-e.x,e.x-d.x1),max(0,d.y0-e.y,e.y-d.y1)),k=EN[e.k];
      if(k.boss)wake(e);
      else if(q<=SLAM.close){if(k.grunt&&(v>SLAM.kill||cur()==='hand'))kill(e,'slam',atan2(e.y-cy,e.x-cx));else knock(e,k.grunt?DOWN.slam:DOWN.stun,!k.grunt)}
      else if(k.grunt&&q<SLAM.far)knock(e,DOWN.slam);
      else if(e.s==='idle')wake(e)}}
  return any}
// jiggling a window stuns whoever is inside. It never kills.
function jiggle(w,dx,dy,dt){const g=grab;g.jt=(g.jt||0)-dt;if(g.jt<=0)g.jn=0;const l=hypot(g.jx||0,g.jy||0);
  if(dx*(g.jx||0)+dy*(g.jy||0)<0){if(l>=14){g.jn=(g.jn||0)+1;g.jt=.45}g.jx=dx;g.jy=dy}else{g.jx=(g.jx||0)+dx;g.jy=(g.jy||0)+dy}
  if((g.jn||0)<4)return;g.jn=0;const t=ens.filter(e=>e.w===w&&!EN[e.k].boss&&!(e.dn>0)&&T>(e.jim||0));if(!t.length)return;
  run.jig=1;me.grip=max(0,me.grip-30);sfx('slam');shake=max(shake,8);fly(w.x+w.w/2,w.y+20,'SHAKEN');for(const e of t){e.jim=T+8;knock(e,DOWN.jiggle,true)}}
