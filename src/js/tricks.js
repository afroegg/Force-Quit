// ---------- window tricks: resize (drag the corner) and minimize (double-click the title bar, or Q) ----------
const SIZE={min:.6,max:1.3,wait:4,cost:25};
// limits: never smaller than its blocks need, never bigger than the desktop
function sizeMin(w){let x=110,y=84;for(const b of w.bk){x=max(x,b[0]+b[2]+30);y=max(y,b[1]+b[3]+30)}return[min(w.w0,max(x,Math.round(w.w0*SIZE.min))),min(w.h0,max(y,Math.round(w.h0*SIZE.min)))]}
const cornerAt=(x,y,p=4)=>wins.find(w=>!w.pin&&!(w.mz>0)&&x>=w.x+w.w-24-p&&x<=w.x+w.w+p&&y>=w.y+w.h-24-p&&y<=w.y+w.h+p&&!doors.some(d=>x>=d.x0&&x<=d.x1&&y>=d.y0-4&&y<=d.y1+4)&&!ens.some(e=>hypot(e.x-x,e.y-y)<EN[e.k].rad+6));
// move the right and bottom walls. They stop at other windows, and snap to one that is close enough to link
function resizeWin(w,tw,th,gw=tw,gh=th){ // gw,gh: the size the mover wants in the end; the magnet lets go when that is out of its reach
  const ow=w.w,oh=w.h,[nx,ny]=sizeMin(w);let nw=clamp(tw,nx,min(Math.round(w.w0*SIZE.max),W-3-w.x)),nh=clamp(th,ny,min(Math.round(w.h0*SIZE.max),H-3-w.y));
  for(const o of wins)if(o!==w&&w.y-TB<o.y+o.h-.01&&w.y+oh>o.y-TB+.01&&o.x>=w.x+ow-1){const g=o.x-w.x;if(nw>g||nw<=g&&g-gw<=14&&g-nw<=14&&!spent.has(pkey(o,w))&&min(w.y+oh,o.y+o.h)-max(w.y,o.y)>=52)nw=g}
  for(const o of wins)if(o!==w&&w.x<o.x+o.w-.01&&w.x+nw>o.x+.01&&o.y-TB>=w.y+oh-1){const g=o.y-TB-w.y;if(nh>g||nh<=g&&g-gh<=14&&g-nh<=14&&!spent.has(pkey(o,w))&&min(w.x+nw,o.x+o.w)-max(w.x,o.x)>=52)nh=g}
  const m=hypot(nw-ow,nh-oh);if(m<1e-6)return 0;
  w.w=nw;w.h=nh;w.d.style.width=nw+'px';w.d.style.height=nh+TB+'px';
  link();tuck(me,R);for(const e of ens)tuck(e,min(R,EN[e.k].rad));for(const i of items)tuck(i,8);flowT=0;
  // a wall that has gone as far in as it can, this frame
  if((nw<ow&&nw<=nx+.01)||(nh<oh&&nh<=ny+.01)){if(!grab.hit)grab.hit=[0,0];if(nw<ow&&nw<=nx+.01)grab.hit[0]=1;if(nh<oh&&nh<=ny+.01)grab.hit[1]=1}
  return m}
// squeeze: slam a wall shut on the people inside. The rules of a slam, and once per window.
function squeezed(w,v){const h=grab?.hit;if(!h)return;grab.hit=null;if(w.sq||v<=SLAM.v)return;
  const t=ens.filter(e=>e.w===w&&!EN[e.k].boss&&((h[0]&&w.x+w.w-e.x<=SLAM.close)||(h[1]&&w.y+w.h-e.y<=SLAM.close)));if(!t.length)return;
  w.sq=1;w.d.classList.add('squeezed');run.sq=1;sfx('slam');shake=max(shake,12);fly(w.x+w.w-60,w.y+w.h-40,'SQUEEZE');
  for(const e of t){if(EN[e.k].grunt&&v>SLAM.kill)kill(e,'squeeze',atan2(-h[1],-h[0]));else knock(e,EN[e.k].grunt?DOWN.slam:DOWN.stun,!EN[e.k].grunt)}}
// minimize: shut a room for a few seconds. Nothing inside moves, and nothing gets in or out.
function minimize(w){if(st!=='play'||me.ex||!w||w.mz>0)return;const no=t=>{fly(clamp(w.x+w.w/2,60,W-60),w.y-6,t);sfx('dry')};
  if(w.pin)return no('Pinned');if(w.used)return no('Already used');
  if(w===me.w||[[1,0],[-1,0],[0,1],[0,-1]].some(([x,y])=>inW(w,me.x+x*(R+1),me.y+y*(R+1),0)))return no('You are in it');
  if(me.grip<SIZE.cost)return no('Not enough grip');
  if(grab?.w===w)grab=null;if(auto?.w===w){w.d.classList.remove('warn');auto=null}
  me.grip-=SIZE.cost;w.used=1;w.mz=SIZE.wait;run.mz=1;w.links=doors.filter(d=>d.a===w||d.b===w).map(d=>pkey(d.a,d.b));
  w.d.classList.add('mini');autoMv=true;link();autoMv=false;tuck(me,R);for(const e of ens)if(e.w!==w)tuck(e,min(R,EN[e.k].rad));for(const i of items)if(i.w!==w)tuck(i,8);
  flowT=0;sfx('dock');fly(w.x+w.w/2,w.y+20,'Minimized')}
function tricks(dt){for(const w of wins)if(w.mz>0){w.mz-=dt;w.d.style.setProperty('--mz',max(0,w.mz/SIZE.wait*100)+'%');if(w.mz>0)continue;
  w.d.classList.remove('mini');link();for(const d of doors)if(d.a===w||d.b===w)d.fresh=false;
  // a neighbour that was pulled away in the meantime has broken its link
  if(st==='play')for(const k of w.links)if(!doors.some(d=>pkey(d.a,d.b)===k))spent.add(k);flowT=0;sfx('dock')}}
