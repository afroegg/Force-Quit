// ---------- update ----------
function pdrag(dt){
  if(!grab)return;const w=grab.w;if(me.grip<=0){grab=null;fly(me.x,me.y-26,'Lost grip');return}
  let dx=mx-grab.ox-w.x,dy=my-grab.oy-w.y;if(grab.sz){dx=mx-grab.ox-w.w;dy=my-grab.oy-w.h}const l=hypot(dx,dy),mxs=1500*dt;if(l>mxs){dx*=mxs/l;dy*=mxs/l}
  const px=w.x,py=w.y,m=l>.5?grab.sz?resizeWin(w,w.w+dx,w.h+dy,mx-grab.ox,my-grab.oy):moveWin(w,w.x+dx,w.y+dy,mx-grab.ox,my-grab.oy):0;me.grip=max(0,me.grip-m*(cur()==='hand'?.035:.07));
  // speed over the last two 60 fps frames (33 ms), whatever the frame rate; pushing against something solid does not count
  const want=min(l,mxs),free=m>=want*.6;grab.h.unshift([dt,free||grab.free?want:min(m,want)]);grab.free=free;let hs=0,ht=0,n=0;while(n<grab.h.length&&ht<.032){ht+=grab.h[n][0];hs+=grab.h[n++][1]}grab.h.length=n;
  grab.v=max(ht?hs/ht:0,grab.v*.86**(dt*60));grab.m+=m;if(grab.sz){squeezed(w,grab.v);if(m&&docked(w,0))grab=null;return}if(grab.m>12)done.drag=1;jiggle(w,w.x-px,w.y-py,dt);if(m&&docked(w,grab.v))grab=null} // linking two windows lets go of the one you hold
function tryGrab(){for(let i=wins.length-1;i>=0;i--){const w=wins[i];if(mx>=w.x&&mx<=w.x+w.w&&my>=w.y-TB&&my<=w.y+w.h){startGrab(w);return}}}
function startGrab(w,sz=0){if(w.mz>0)return;if(st!=='play'&&st!=='clear'||me.ex)return;if(w.pin){fly(w.x+w.w/2,w.y-6,'Pinned');sfx('dry');return}if(auto&&auto.w===w){w.d.classList.remove('warn');auto=null}grab={w,sz,ox:mx-(sz?w.w:w.x),oy:my-(sz?w.h:w.y),v:0,free:1,h:[],m:0};sfx('pick')}
const barAt=(x,y,p=4)=>doors.some(d=>x>=d.x0&&x<=d.x1&&y>=d.y0-4&&y<=d.y1+4)||ens.some(e=>hypot(e.x-x,e.y-y)<EN[e.k].rad+6)?undefined:wins.find(w=>x>=w.x-p&&x<=w.x+w.w+p&&y>=w.y-TB-p&&y<=w.y+(p>4?4:0));
function hostile(dt){ // windows that move on their own
  if(auto){const w=auto.w;auto.t-=dt;if(auto.t>0)return;w.d.classList.remove('warn');const t=me.w;if(t===w||auto.t<-2.2){auto=null;return}
    const cx=t.x+t.w/2-w.w/2,cy=t.y+t.h/2-w.h/2,c=[[t.x-w.w,cy],[t.x+t.w,cy],[cx,t.y-TB-w.h],[cx,t.y+t.h+TB]].sort((a,b)=>hypot(a[0]-w.x,a[1]-w.y)-hypot(b[0]-w.x,b[1]-w.y))[0];
    const dx=c[0]-w.x,dy=c[1]-w.y,l=hypot(dx,dy),m=min(l,620*dt);if(l<1||doors.some(d=>(d.a===w&&d.b===t)||(d.b===w&&d.a===t))){auto=null;for(const e of ens)if(e.w===w)wake(e);return}
    autoMv=true;moveWin(w,w.x+dx/l*m,w.y+dy/l*m,c[0],c[1]);autoMv=false;for(const d of doors)if(d.fresh&&(d.a===w||d.b===w)){d.fresh=false;shake=max(shake,8);sfx('slam')}return}
  autoT-=dt;if(autoT<=0){autoT=li===NL-1?6:7.5;const c=wins.filter(w=>w.host&&!(w.mz>0)&&w!==me.w&&!spent.has(pkey(w,me.w))&&(!grab||grab.w!==w)&&ens.some(e=>e.w===w)&&!doors.some(d=>(d.a===w&&d.b===me.w)||(d.b===w&&d.a===me.w)));if(c.length){const w=c[rnd()*c.length|0];auto={w,t:1.1};w.d.classList.add('warn');sfx('warn')}}}
function enemy(e,dt){
  const q=EN[e.k],dx=me.x-e.x,dy=me.y-e.y,l=hypot(dx,dy),a=atan2(dy,dx);
  if(e.w.mz>0)return;if(e.dn>0){e.dn-=dt;if(e.dn<=0){e.d.classList.remove('down','stun');e.s='hot';e.cd=.4}return}
  const live=st==='play',v=live&&l<640&&(e.s!=='idle'||l<90||abs(adiff(a,e.a))<1.05)&&los(e.x,e.y,me.x,me.y);
  if(e.s==='idle'){
    if(v){e.see+=dt;if(e.see>df.react)wake(e)}else e.see=max(0,e.see-dt);
    if(e.walk){if(!step(e,cos(e.ta)*52*dt,sin(e.ta)*52*dt,q.rad+3)||rnd()<dt*.35)e.ta+=PI/2+rnd()*PI}else if(li!==TI&&rnd()<dt*.5)e.ta=e.ta+(rnd()-.5)*2.6;
    e.a+=clamp(adiff(e.ta,e.a),-3*dt,3*dt);return}
  if(!live)return;
  e.cd-=dt;
  const tn=q.turn||12;if(v)e.a+=clamp(adiff(a,e.a),-tn*dt,tn*dt);
  if(e.k==='sys'){if(e.hp<=12&&!bossSpawn){bossSpawn=true;for(const [x,y] of [[40,60],[380,60],[210,350]]){const n=addE('spin',e.w,e.w.x+x,e.w.y+y);wake(n)}fly(e.x,e.y-60,'Retrying')}
    if(v&&e.cd<=0){e.n=(e.n||0)+1;sfx('toast');if(e.n%3===0){const o=rnd();for(let i=0;i<12;i++)shot(e.x,e.y,o+i*PI/6,250,0,4);e.cd=e.hp<=12?1.05:1.5}else{for(const o of [-.22,0,.22])shot(e.x+cos(a)*40,e.y+sin(a)*40,a+o,330,0,4,'',e.x,e.y);e.cd=e.hp<=12?.65:.95}}return}
  if(e.k==='av'){if(!v){e.ph=0;e.cd=max(e.cd,.4);return}e.ph=(e.ph||0)+dt;const c=e.ph%4.4;if(c<2.8&&e.cd<=0){e.sp=(e.sp||0)+.43;for(let i=0,n=e.hp<=8?3:2;i<n;i++){const o=e.sp+i*2*PI/n;shot(e.x+cos(o)*46,e.y+sin(o)*46,o,215,0,4,'',e.x,e.y)}e.cd=.15;sfx('tick')}return}
  if(e.k==='toast'){if(v&&l<520){if(e.cd<=0){shot(e.x+cos(e.a)*20,e.y+sin(e.a)*20,e.a+(rnd()-.5)*.1,430,0,3,'',e.x,e.y);e.cd=(.72+rnd()*.35)*df.fire;sfx('toast')}if(l>210&&e.cd<.4)step(e,cos(a)*50*dt,sin(a)*50*dt,12);else if(l<130)step(e,-cos(a)*60*dt,-sin(a)*60*dt,12);return}e.cd=max(e.cd,.3)}
  else if(e.wind>0){e.wind-=dt;if(e.wind<=0){if(l<q.rad+30&&v)die(a);e.cd=.35}return}
  else if(v&&l<q.rad+20&&e.cd<=0){e.wind=(e.k==='spin'?.1:e.k==='capt'?.28:.17)*df.wind;return}
  let tx=me.x,ty=me.y;if(!(v&&los(e.x,e.y,me.x,me.y,13))){const t=follow(e);if(!t)return;[tx,ty]=t;if(!v)e.a+=clamp(adiff(atan2(ty-e.y,tx-e.x),e.a),-8*dt,8*dt)}
  const t=atan2(ty-e.y,tx-e.x);if(l>q.rad+10)step(e,cos(t)*q.v*df.v*dt,sin(t)*q.v*df.v*dt,12);
  for(const o of ens)if(o!==e){const ox=e.x-o.x,oy=e.y-o.y,ol=hypot(ox,oy)||1,m=(q.rad+EN[o.k].rad)*.85;if(ol<m)step(e,ox/ol*70*dt,oy/ol*70*dt,12)}}
function update(dt){
  T+=dt;const on=st==='play'||st==='clear';
  if(on){
    if(cheat.god||cheat.all)run.cheat=1;run.t+=st==='play'?dt:0;me.cd-=dt;if(me.inv>0)me.inv-=dt;
    let dx=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0),dy=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0);if(mv&&hypot(mv.dx,mv.dy)>8){const l=max(45,hypot(mv.dx,mv.dy));dx=mv.dx/l;dy=mv.dy/l}
    const l=hypot(dx,dy);if(l>1){dx/=l;dy/=l}if(me.ex)exTick(dt);else if(l){const mxx=dx*248*dt,myy=dy*248*dt,px=me.x,py=me.y;step(me,mxx,myy,R);done.move=1;
      // corner assist: slide into a doorway you are just missing
      if(abs(dx)>.5&&me.x===px){for(const o of [4,-4,9,-9,15,-15])if(ok(me.x+sign(dx)*5,me.y+o,R)){step(me,0,sign(o)*2.6*dt*60*.7,R);break}}
      else if(abs(dy)>.5&&me.y===py){for(const o of [4,-4,9,-9,15,-15])if(ok(me.x+o,me.y+sign(dy)*5,R)){step(me,sign(o)*2.6*dt*60*.7,0,R);break}}}
    if(me.ex);else if(aim&&hypot(aim.dx,aim.dy)>10)me.a=atan2(aim.dy,aim.dx);else if(!touch)me.a=atan2(my-me.y,mx-me.x);
    tricks(dt);pdrag(dt);if(!grab)me.grip=min(100,me.grip+11*dt);
    if(st==='play'&&!me.ex&&(fire||tap||aim&&hypot(aim.dx,aim.dy)>26)){attack();if(me.wp!=='auto'&&!aim)fire=false}tap=false;
    if(run.chain){run.ct-=dt;if(run.ct<=0){run.chain=0;hud()}}
    flowT-=dt;if(flowT<=0){flowT=.14;buildFlow()}
    if(LV[li].w.some(w=>w[7]?.includes('a'))&&st==='play')hostile(dt);
    if(run.next>0&&(run.next-=dt)<=0)return stageEnd();
    if(exit&&hypot(me.x-exit.w.x-exit.w.w/2,me.y-exit.w.y-exit.w.h/2)<30)return li===TI?stageEnd():result();
    music.mode=st==='clear'?0:ens.some(e=>e.s==='hot')?2:1;
    coach();
  }
  if(st!=='pause'&&st!=='msg')for(const e of [...ens])if(ens.includes(e))enemy(e,dt);
  for(const b of [...buls]){b.t-=dt;let gone=b.t<=0;const n=Math.ceil(hypot(b.vx,b.vy)*dt/3.5);for(let k=0;k<n&&!gone;k++){b.x+=b.vx*dt/n;b.y+=b.vy*dt/n;if(!ok(b.x,b.y,2)){gone=true;break}
      if(b.mine){for(const e of ens)if(hypot(e.x-b.x,e.y-b.y)<EN[e.k].rad+5){gone=true;if(blocked(e,b.a)){sfx('dry');wake(e);fly(e.x,e.y-30,'Blocked')}else hurt(e,e.dn>0?9:1,b.k,b.a);break}}
      else if(hypot(me.x-b.x,me.y-b.y)<R+3){gone=true;die(b.a)}}
    if(gone){b.d.remove();buls.splice(buls.indexOf(b),1)}}
  for(const i of items)if(i.vx||i.vy){i.t-=dt;for(let k=0;k<3&&(i.vx||i.vy);k++){const nx=i.x+i.vx*dt/3,ny=i.y+i.vy*dt/3;if(i.t<=0||!ok(nx,ny,8)){i.vx=i.vy=0;if(WP[i.k].gun&&!i.am){i.dead=1}}else{i.x=nx;i.y=ny;own(i)}}
      for(const e of ens)if((i.vx||i.vy)&&hypot(e.x-i.x,e.y-i.y)<EN[e.k].rad+12){sfx('slam');if(EN[e.k].boss)hurt(e,2,'throw');else if(cheat.god)kill(e,'throw',atan2(i.vy,i.vx));else knock(e);i.vx=i.vy=0;if(WP[i.k].gun&&!i.am)i.dead=1;break}}
  for(const i of items)if(i.dead)i.d.remove();items=items.filter(i=>!i.dead);
  for(const d of [...debs]){d.t-=dt;const nx=d.x+d.vx*dt,ny=d.y+d.vy*dt;if(ok(nx,ny,3)){d.x=nx;d.y=ny}const fr=.94**(dt*60);d.vx*=fr;d.vy*=fr;d.r+=9*dt;if(d.t<=0){const w=wins.find(w=>inW(w,d.x,d.y,0));if(w){w.g.save();w.g.translate(d.x-w.x,d.y-w.y);w.g.rotate(d.r);if(d.txt){w.g.fillStyle=d.c;w.g.font='22px "Jersey 10",monospace';w.g.fillText(d.txt,-6,6)}else{w.g.fillStyle='#14101c';w.g.fillRect(-6,-5,12,10);w.g.fillStyle=d.d.style.background;w.g.fillRect(-4,-3,8,6)}w.g.restore()}d.d.remove();debs.splice(debs.indexOf(d),1)}}
  for(const f of [...fx]){f.t-=dt;if(f.up)f.y-=46*dt;if(f.vx!==undefined){f.x+=f.vx*dt;f.y+=f.vy*dt}if(f.t<=0){f.d.remove();fx.splice(fx.indexOf(f),1)}}
}
function view(dt){
  const vw=desk.clientWidth,vh=desk.clientHeight,fit=min(vw/W,vh/H),s=st==='title'?max(vw/W,vh/H)*.98:max(fit,vw<600?.62:.72);scale=s;
  const fx0=st==='title'?W/2:me.x+clamp((mx-me.x)*.22,-110,110)*(touch?0:1),fy0=st==='title'?H/2:me.y+clamp((my-me.y)*.22,-80,80)*(touch?0:1);
  const ax=(v,c,t)=>v>=t*s?(v-t*s)/2:clamp(v/2-c*s,v-t*s,0),nx=ax(vw,fx0,W),ny=ax(vh,fy0,H);
  // hold the camera while dragging the window you stand in, or the pointer would run away with it
  const far=abs(nx-camx)+abs(ny-camy)>500;const ease=grab&&grab.w===me.w?0:far?1:1-.88**(dt*60);camx+=(nx-camx)*ease;camy+=(ny-camy)*ease;
  const j=still?0:shake;world.style.transform=`translate(${camx+(rnd()-.5)*j}px,${camy+(rnd()-.5)*j}px) scale(${s})`;
  if(!touch){mx=(sx-camx)/s;my=(sy-camy)/s}
  const beat=still?0:music.beat();$('#wall').style.transform=`rotate(${still?-9:-9+sin(T*.4)*1.5}deg) scale(${1+beat*.018})`;
  put(me.d,me.x,me.y);me.d.children[0].style.transform=`rotate(${me.a}rad)`+(me.ex?` translateX(${(sin(me.ex.t/.18*2*PI-.8)*11).toFixed(1)}px)`:'');me.d.classList.toggle('shield',me.sh);me.d.style.opacity=me.inv>0&&(still||(T*14|0)%2)?.4:1;
  for(const e of ens){const bob=e.dn>0||still?0:sin(T*(e.s==='hot'?22:7)+e.x)*(e.s==='hot'?.12:.05);put(e.d,e.x,e.y);e.d.classList.toggle('hot',e.s==='hot'&&!(e.dn>0));e.d.classList.toggle('wind',e.wind>0);if(e.dn>0)e.d.style.setProperty('--dn',(e.dn/(e.dm||1)*100).toFixed(0)+'%');if(e.k==='spin')e.d.children[0].style.transform=e.wind>0?'scale(1.35)':'';else e.d.children[0].style.transform=`rotate(${bob}rad)`+(e.wind>0?' scale(1.25)':'');const n=e.d.lastElementChild,r=EN[e.k].rad+(EN[e.k].boss?20:12);n.style.transform=`translate(${cos(e.a)*r}px,${sin(e.a)*r}px) rotate(${e.a}rad)`}
  for(const i of items)i.d.style.transform=`translate(${i.x.toFixed(1)}px,${(i.y-11).toFixed(1)}px) translateX(-50%) rotate(${i.vx||i.vy?(T*22).toFixed(2):0}rad)`;
  for(const b of buls)put(b.d,b.x,b.y,b.a);for(const d of debs)put(d.d,d.x,d.y,d.r);for(const f of fx)put(f.d,f.x,f.y);
  const near=st==='play'&&!me.ex?downed():null;for(const e of ens)e.d.classList.toggle('exable',e===near);$('#xbtn').style.display=touch&&near?'block':'none';
  for(const w of wins){w.d.classList.toggle('hold',grab?.w===w);w.d.classList.toggle('spent',!!grab&&grab.w!==w&&spent.has(pkey(grab.w,w)))}
  if(LV[li].dark){const lit=st==='clear'?null:rooms(me.w),hid=o=>lit&&!lit.has(o.w);for(const w of wins)w.d.classList.toggle('dim',hid({w}));for(const o of [...ens,...items])o.d.style.visibility=hid(o)?'hidden':''}
  for(const o of [...ens,...items])o.d.classList.toggle('gone',o.w.mz>0);if(exit)put(exit,exit.w.x+exit.w.w/2,exit.w.y+exit.w.h/2);
  desk.classList.toggle('grab',!!grab);const free=!touch&&(st==='play'||st==='clear'),cn=grab?grab.sz:free&&!!cornerAt(mx,my);desk.classList.toggle('corner',!!cn);desk.classList.toggle('overbar',!grab&&free&&!cn&&!!barAt(mx,my));
  $('#hg i').style.transform=`scaleX(${me.grip/100})`;
}
function hud(){const q=WP[me.wp];$('#hw').textContent=q.n+(q.gun?' '+me.am:'');$('#hl').textContent=ens.length+' open';const c=$('#hc');c.textContent='x'+run.chain;c.classList.toggle('on',run.chain>1);$('#hs').textContent=run.score.toLocaleString('en')}
