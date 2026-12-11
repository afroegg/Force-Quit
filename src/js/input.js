// ---------- input ----------
const at=e=>{const r=desk.getBoundingClientRect();sx=e.clientX-r.left;sy=e.clientY-r.top},toW=()=>{mx=(sx-camx)/scale;my=(sy-camy)/scale};
const stick=(id,p)=>{const s=$(id);s.style.display=p?'block':'none';if(p){s.style.transform=`translate(${p.x}px,${p.y}px)`;const l=max(1,hypot(p.dx,p.dy)/45);s.firstChild.style.transform=`translate(${p.dx/l}px,${p.dy/l}px)`}};
// a title bar: once to drag, twice to minimize
let barW=null,barT=0,barX=0,barY=0,barG=null;function barHit(w,x,y){const t=performance.now();if(barW===w&&t-barT<350&&hypot(x-barX,y-barY)<10&&!(barG?.m>3)&&st==='play'){barW=null;minimize(w);return}barW=w;barT=t;barX=x;barY=y;startGrab(w);barG=grab}
desk.addEventListener('pointerdown',e=>{touch=e.pointerType==='touch';document.body.classList.toggle('touch',touch);if(dlg.contains(e.target)||e.target.id==='tbtn'||e.target.id==='xbtn'||e.target.closest?.('#cheats'))return;e.preventDefault();desk.focus();audio();const r=desk.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
  if(st==='dead'){play();return}if(st!=='play'&&st!=='clear')return;
  if(!touch){at(e);toW();if(e.button===2){use();return}if(e.button)return;const c=cornerAt(mx,my),b=!c&&barAt(mx,my);if(c)startGrab(c,1);else if(b)barHit(b,sx,sy);else fire=tap=true;return}
  const wx=(x-camx)/scale,wy=(y-camy)/scale,c=cornerAt(wx,wy,12),b=c||barAt(wx,wy,14);try{desk.setPointerCapture(e.pointerId)}catch{}
  if(b&&!grab){mx=wx;my=wy;if(c)startGrab(c,1);else barHit(b,x,y);if(grab)grab.id=e.pointerId;return}
  const p={id:e.pointerId,x,y,dx:0,dy:0};p.t=performance.now();if(x<r.width/2){if(!mv){mv=p;stick('#s1',p)}}else if(!aim){aim=p;stick('#s2',p)}});
desk.addEventListener('pointermove',e=>{if(e.pointerType!=='touch'){touch=false;document.body.classList.remove('touch');at(e);toW();return}const r=desk.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
  if(grab&&grab.id===e.pointerId){mx=(x-camx)/scale;my=(y-camy)/scale}for(const [p,s] of [[mv,'#s1'],[aim,'#s2']])if(p&&p.id===e.pointerId){p.dx=x-p.x;p.dy=y-p.y;stick(s,p)}});
const up=e=>{if(e.pointerType!=='touch'){if(e.button===0||e.type==='pointercancel'){fire=false;if(!keys[' '])grab=null}return}if(grab?.id===e.pointerId)grab=null;if(mv?.id===e.pointerId){mv=null;stick('#s1')}if(aim?.id===e.pointerId){if(e.type==='pointerup'&&hypot(aim.dx,aim.dy)<=10&&performance.now()-aim.t<250){me.a=atan2((aim.y-camy)/scale-me.y,(aim.x-camx)/scale-me.x);tap=true}aim=null;stick('#s2')}};
addEventListener('pointerup',up);addEventListener('pointercancel',up);desk.addEventListener('contextmenu',e=>e.preventDefault());
$('#tbtn').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();use()});
$('#xbtn').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();execute()});
addEventListener('keydown',e=>{if(dlg.classList.contains('on')){
    if(e.repeat&&(e.key===' '||e.key==='Enter'))e.preventDefault();
    else if(e.key==='Escape')dlg.querySelector('[data-r],[data-b],[data-t]')?.click();
    else if(e.key.toLowerCase()==='m'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey)mute();
    else if(e.key==='Tab'){e.preventDefault();const b=[...dlg.querySelectorAll('button:enabled')],i=b.indexOf(document.activeElement);b[(i+(e.shiftKey?-1:1)+b.length)%b.length]?.focus()}
    return}const k=e.key.toLowerCase();if(e.ctrlKey||e.metaKey||e.altKey)return;if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault();
  if(!e.repeat){if(k==='r'&&(st==='dead'||st==='play'||st==='clear')){play();return}if(k==='e')use();if(k==='f'&&st==='play')execute();if(k==='g'&&me){exeSet();fly(me.x,me.y-26,'Executions '+(save.exe?'on':'off'))}if(k==='q'&&st==='play')minimize(wins.find(w=>mx>=w.x&&mx<=w.x+w.w&&my>=w.y-TB&&my<=w.y+w.h));if(k===' '&&!grab)tryGrab();if(k==='escape'||k==='p')pause();if(k==='m')mute()}keys[k]=true});
addEventListener('keyup',e=>{const k=e.key.toLowerCase();keys[k]=false;if(k===' '&&grab&&grab.id===undefined)grab=null});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;pause()});document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
$('#bm').onclick=()=>{audio();if(st==='play'||st==='clear')pause();else if(st==='dead')title()};
const mute=()=>{save.snd=!save.snd;store();$('#bs').setAttribute('aria-pressed',save.snd);$('#bs').textContent=save.snd?'Sound':'Muted';if(AC)master.gain.value=save.snd?.5:0};$('#bs').onclick=()=>{audio();mute();desk.focus()};
