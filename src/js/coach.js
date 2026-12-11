// ---------- coach ----------
const done={};let last='';const tell=t=>{if(t!==last){last=t;tip.textContent=t}};
// a window with enemies that no chain of unused connections can reach any more
let cutN=-1,cutT='';function cutOff(){if(!spent.size)return'';const k=[spent.size,ens.length,doors.length,me.w.id]+'';if(k===cutN)return cutT;cutN=k;const s=new Set([me.w]);for(const a of s)for(const b of wins)if(!s.has(b)&&(doors.some(d=>(d.a===a&&d.b===b)||(d.a===b&&d.b===a))||(!spent.has(pkey(a,b))&&!(a.pin&&b.pin))))s.add(b);
  const e=ens.find(e=>!s.has(e.w));return cutT=e?e.w.d.querySelector('.tb').textContent:''}
function coach(){if(st!=='play')return;if(li===TI){tell(`${stage+1}/${TUT.length}: `+(run.say||'')+TUT[stage].t());return}
  const cut=cutOff();if(cut){tell(`No connection left to reach ${cut}. Press R to restart.`);return}
  if(li!==0){tell(run.t<5?LV[li].tip||'':'');return}
  tell(!done.move?(touch?'Drag on the left half to move.':'Move with W A S D.'):!done.pick?(touch?'Stand on Delete and press Pick up.':'Stand on Delete and right-click to pick it up.'):!done.drag?'Drag a window by its title bar until it touches another one.':!done.kill?(doors.length?(touch?'A door opened. Drag on the right half to attack.':'A door opened. Left-click to attack. One hit kills, both ways.'):'Windows that touch open a door. Join Desktop and Inbox.'):done.slam?'':'Drag fast to slam a window into another. Popups near the new door go down. Each pair connects only once.')}
