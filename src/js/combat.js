// ---------- combat ----------
const kinds={popup:'Popup',toast:'Notification',modal:'Dialog',spin:'Spinner',sys:'System update',capt:'Captcha',fork:'Chain mail',av:'Antivirus'};
function wake(e){if(e.s==='hot'||e.dn>0)return;e.s='hot';e.cd=max(e.cd,e.k==='toast'?.38:.15)}
function knock(e,t=DOWN.knock,stun=false){if(EN[e.k].boss)return;e.dn=e.dm=t;e.s='hot';e.wind=0;e.d.classList.add('down');e.d.classList.toggle('stun',stun)}
const blocked=(e,a)=>!cheat.god&&e.k==='capt'&&!(e.dn>0)&&abs(adiff(e.a,a+PI))<1.05; // a captcha's shield, hit by something travelling at angle a
function hurt(e,n,how,a=0){e.hp-=cheat.god?999:n;wake(e);if(EN[e.k].boss)e.d.children[1].style.setProperty('--hp',max(0,e.hp/EN[e.k].hp*100)+'%');if(e.hp<=0)kill(e,how,a);else{sfx('tick');shards(e,a,3)}}
function shards(e,a,n){for(let i=0;i<n&&debs.length<110;i++){const q=a+(rnd()-.5)*2,v=120+rnd()*380,d=el('deb');d.style.background=['#fffdf6',LV[li].c[3],'#1447ff','#ffe23d'][i%4];debs.push({x:e.x,y:e.y,vx:cos(q)*v,vy:sin(q)*v,r:rnd()*6,w:e.w,t:.35+rnd()*.3,d})}}
const GUTS=['{','}',';','0','1','404','NaN','null','</>','?!'];
function guts(e,n){for(let i=0;i<n&&debs.length<130;i++){const q=rnd()*6.28,v=160+rnd()*420,d=el('deb gut'),txt=GUTS[rnd()*GUTS.length|0],c=['#14101c',LV[li].c[3],'#1447ff','#fffdf6'][i%4];d.textContent=txt;d.style.color=c;debs.push({x:e.x,y:e.y,vx:cos(q)*v,vy:sin(q)*v,r:rnd()*6,w:e.w,t:.4+rnd()*.35,d,txt,c})}}
function stain(w,x,y,a,big,mark=true){const g=w.g;g.fillStyle=LV[li].c[3];for(let i=0;i<(big?60:26);i++){const q=a+(rnd()-.5)*1.6,r=rnd()*rnd()*(big?170:105),s=4+(rnd()*4|0)*4;g.globalAlpha=.85;g.fillRect(((x-w.x+cos(q)*r)/4|0)*4,((y-w.y+sin(q)*r)/4|0)*4,s,s)}g.globalAlpha=1;if(!mark)return;
  g.save();g.translate(x-w.x,y-w.y);g.rotate(a+.4);g.fillStyle='#fffdf6';g.strokeStyle='#14101c';g.lineWidth=3;g.fillRect(-16,-13,32,26);g.strokeRect(-16,-13,32,26);g.beginPath();g.moveTo(-8,-6);g.lineTo(8,6);g.moveTo(8,-6);g.lineTo(-8,6);g.stroke();g.restore()}
function kill(e,how,a){const i=ens.indexOf(e);if(i<0)return;ens.splice(i,1);e.d.remove();
  run.chain++;run.ct=2.6;run.best=max(run.best,run.chain);run.kills++;done.kill=1;if(how!=='quiet')run.used.add(how);if(how==='slam'||how==='squeeze')run.slams++;
  const p=(EN[e.k].pts+(how==='slam'||how==='squeeze'?400:how==='execute'?300:0))*run.chain;run.score+=p;me.grip=min(100,me.grip+20);
  fly(e.x,e.y-20,`+${p}`);const bs=EN[e.k].boss;shards(e,a,bs?30:8);if(bs)guts(e,24);stain(e.w,e.x,e.y,a,bs);sfx('kill');shake=max(shake,bs?22:7);stop=bs?.25:.045;
  if(e.k==='fork'&&!['execute','slam','quiet'].includes(how)){fly(e.x,e.y,'Split');for(const s of [-1,1]){const n=addE('popup',e.w,e.x-sin(a)*s*20,e.y+cos(a)*s*20);tuck(n,13);n.s='hot';n.cd=.7;knock(n,.7,true);run.total++}}
  if(e.k==='toast'&&how!=='quiet')addI(rnd()<.25?'auto':'send',e.w,e.x,e.y,Math.ceil((6+(rnd()*4|0))*(cur()==='cross'?1.5:1)));else if(e.k==='popup'&&rnd()<.16)addI(rnd()<.5?'del':'cut',e.w,e.x,e.y);
  if(!ens.length&&!exit&&st==='play'){spent.clear();link();for(const d of doors)d.fresh=false;const h=wins[0];if(li===TI&&stage<TUT.length-1){st='clear';run.next=.8;music.mode=0;sfx('clear');hud();return}
    exit=el('exit','Shut down',world);exit.w=h;st='clear';music.mode=0;sfx('clear');tell('Everything is closed. Go back to Desktop and shut down.')}
  hud()}
function die(a){if(st!=='play'||cheat.god)return;if(me.sh){me.sh=false;me.inv=1;shake=12;sfx('slam');fly(me.x,me.y-24,'Retrying');return}if(me.inv>0)return;
  st='dead';me.d.style.display='none';shards(me,a,16);stain(me.w,me.x,me.y,a);shake=16;sfx('die');grab=null;music.mode=0;
  $('#dead').style.display='block';$('#deadt').textContent=(touch?'Tap':'Click or press R')+' to restart. '+['Unsaved changes were lost.','It happens to every cursor.','They got the last word.','You stood still.','Try moving the wall.','Executions take time. They noticed.'][rnd()*6|0]}
function shot(x,y,a,v,mine,life=2,k='',ox=x,oy=y){if(!mine)v*=df.bul;const l=hypot(x-ox,y-oy);for(let q=2;q<l;q+=2)if(!ok(ox+(x-ox)*q/l,oy+(y-oy)*q/l,2))return; // muzzle is through a wall
  buls.push({x,y,a,vx:cos(a)*v,vy:sin(a)*v,mine,k,t:life,d:el(mine?'bul':'bad')})}
function attack(){const q=WP[me.wp];if(me.cd>0)return;
  if(q.gun){if(me.am<=0){sfx('dry');me.cd=.25;if(me.emptyTip!==1){me.emptyTip=1;fly(me.x,me.y-26,'Empty. Throw it')}return}
    me.am--;me.cd=q.cd;for(let i=0;i<(q.p||1);i++)shot(me.x+cos(me.a)*16,me.y+sin(me.a)*16,me.a+(rnd()-.5)*2*q.s,900*(q.p?.85+rnd()*.3:1),1,q.life,me.wp,me.x,me.y);
    shake=max(shake,q.p?9:3);sfx(q.p?'spray':'shot');const near=rooms(me.w);for(const e of ens)if(e.s==='idle'&&near.has(e.w))wake(e);hud();return}
  me.cd=q.cd;sfx('swing');const hx=me.x+cos(me.a)*q.r*.6,hy=me.y+sin(me.a)*q.r*.6,s=q.r*.95,m=el('mq');m.style.width=m.style.height=s+'px';fx.push({d:m,t:.09,x:hx-s/2,y:hy-s/2});
  for(const e of [...ens]){const l=hypot(e.x-me.x,e.y-me.y),a=atan2(e.y-me.y,e.x-me.x);if(l>q.r+EN[e.k].rad*.7||(l>24&&abs(adiff(a,me.a))>q.a)||!los(me.x,me.y,e.x,e.y))continue;
    if(e.dn>0){if(me.wp==='click'&&cur()!=='caret'){execute(e);return}kill(e,me.wp,a);continue}
    if(blocked(e,a)){fly(e.x,e.y-30,'Blocked');sfx('dry');wake(e);continue}
    if(EN[e.k].boss){hurt(e,1,me.wp,a);continue}
    if(e.k==='modal'&&!cheat.god){fly(e.x,e.y-30,'Are you sure?');sfx('dry');wake(e);continue}
    if(me.wp==='click'&&cur()!=='caret'&&!cheat.god)knock(e);else kill(e,me.wp,a)}}
// ---------- executions: in close, on something that is down. Slow, loud, and you can be killed while you do it ----------
function downed(){let b=null,bd=56;for(const e of ens)if(e.dn>0){const l=hypot(e.x-me.x,e.y-me.y);if(l<bd&&los(me.x,me.y,e.x,e.y)){b=e;bd=l}}return b}
function execute(e=downed()){if(st!=='play'||me.ex||!e)return;if(save.exe===false){kill(e,'execute',atan2(e.y-me.y,e.x-me.x));return}grab=null;fire=tap=false;me.ex={e,t:0,n:0}}
function exTick(dt){const x=me.ex,e=x.e;if(st!=='play'||!ens.includes(e)){me.ex=null;return}
  x.t+=dt;e.dn=max(e.dn,.5);run.ct+=dt;const a=atan2(e.y-me.y,e.x-me.x);me.a=a;if(hypot(e.x-me.x,e.y-me.y)>28)step(me,cos(a)*240*dt,sin(a)*240*dt,R);
  while(x.n<3&&x.t>=[.12,.3,.48][x.n]){x.n++;shake=max(shake,9);sfx(me.wp==='cut'?'swing':'bash');if(me.wp==='cut')sfx('tick');shards(e,a,4);guts(e,3);stain(e.w,e.x,e.y,rnd()*6.28,false,false);e.d.classList.add('ex'+x.n);if(x.n===3)fly(e.x-44,e.y-64,'FORCE QUIT')}
  if(x.t<.66)return;me.ex=null;me.cd=.15;fire=tap=false;if(WP[me.wp].gun)sfx('spray');guts(e,12);stain(e.w,e.x,e.y,a,true,false);
  for(const s of [-1,1]){const d=el('e down '+e.k),b=e.d.children[0].cloneNode(true);b.style.clipPath=s<0?'inset(-8px -8px 50% -8px)':'inset(50% -8px -8px -8px)';d.append(b);fx.push({d,t:.5,x:e.x,y:e.y,vx:-sin(a)*s*130,vy:cos(a)*s*130})}
  kill(e,'execute',a);stop=.11;shake=max(shake,16)}
function rooms(w){const s=new Set([w]);for(const c of s)for(const d of doors){if(d.a===c)s.add(d.b);if(d.b===c)s.add(d.a)}return s} // every window you can walk to from w
function use(){if(st!=='play'&&st!=='clear'||me.ex)return;let b=null,bd=44;for(const i of items){if(i.w.mz>0)continue;const l=hypot(i.x-me.x,i.y-me.y);if(!i.vx&&!i.vy&&l<bd){b=i;bd=l}}
  const drop=me.wp!=='click'?[me.wp,me.am]:null;
  if(b){items.splice(items.indexOf(b),1);b.d.remove();if(drop&&!(WP[drop[0]].gun&&!drop[1]))addI(drop[0],me.w,me.x,me.y,drop[1]);give(b.k,b.am);sfx('pick');done.pick=1}
  else if(drop){const i=addI(drop[0],me.w,me.x,me.y,drop[1]);i.vx=cos(me.a)*720;i.vy=sin(me.a)*720;i.t=.55;give('click');sfx('swing')}
  hud()}
function fly(x,y,t){const d=el('fly');d.textContent=t;fx.push({d,t:.7,x,y,up:1})}
function ring(x,y){const d=el('mq');d.style.width=d.style.height='150px';fx.push({d,t:.14,x:x-75,y:y-75})}
