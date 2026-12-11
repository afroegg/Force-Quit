// ---------- loop ----------
let lt=0;function frame(t){const dt=min(.034,(t-lt)/1000||0);lt=t;if(stop<=0)shake*=.86**(dt*60);if(stop>0)stop-=dt;else if(st!=='pause'&&st!=='msg'&&st!=='result'&&st!=='end')update(dt);view(dt);requestAnimationFrame(frame)}
$('#bs').textContent=save.snd?'Sound':'Muted';$('#bs').setAttribute('aria-pressed',save.snd);
function checkLevels(){const out=[];for(const L of [...LV.slice(0,NL),...TUT.map((t,i)=>({n:'Tutorial '+(i+1),...t}))]){const B=L.w.map(([id,,x,y,w,h,,,bk=[]])=>({id,x,y,w,h,bk})),say=t=>out.push(L.n+': '+t);
  B.forEach((a,i)=>{if(a.x<0||a.y<TB||a.x+a.w>W||a.y+a.h>H)say(a.id+' is outside the world');for(const b of B.slice(i+1))if(a.x<b.x+b.w&&b.x<a.x+a.w&&a.y-TB<b.y+b.h&&b.y-TB<a.y+a.h)say(a.id+' overlaps '+b.id)});
  const spot=(k,id,x,y,r)=>{const w=B.find(b=>b.id===id);if(!w)say(k+' has no window '+id);else if(x<r||y<r||x>w.w-r||y>w.h-r||w.bk.some(b=>x>b[0]-r&&x<b[0]+b[2]+r&&y>b[1]-r&&y<b[1]+b[3]+r))say(`${k} in ${id} at ${x},${y} starts inside a wall`)};
  spot('player',B[0].id,B[0].w*.4,B[0].h*.5,R);for(const e of L.e)spot(e[0],e[1],e[2],e[3],EN[e[0]].rad);for(const i of L.i)spot(i[0],i[1],i[2],i[3],8)}return out}
touch=matchMedia('(pointer:coarse)').matches;document.body.classList.toggle('touch',touch);
title();requestAnimationFrame(frame);
window.forceQuit={get s(){return{st,li,me,ens,wins,doors,items,buls,run,camx,camy,scale,exit,spent,stage,grab,save}},ok,los,brief,play,LV,checkLevels,moveWin,link,TUT,next,setStage:n=>stage=n,sizeMin,cornerAt,hardness,setHardness:o=>df=o}; // hooks for automated playtests
