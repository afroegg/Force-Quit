// ---------- save ----------
let save={best:[],cur:'arrow',snd:true,exe:true,tut:false};try{let o=JSON.parse(localStorage.getItem('forcequit2'));if(!o){o=JSON.parse(localStorage.getItem('forcequit1'))||{};if(Array.isArray(o.best)){const b=o.best.slice(0,5);o.best=b.slice(0,4);if(b[4])o.best[NL-1]=b[4]}}save.exe=o.exe!==false;save.tut=o.tut===true;save.best=Array.from({length:NL},(_,i)=>{const b=o.best?.[i];return b&&['D','C','B','A','A+'].includes(b.g)&&Number.isFinite(b.s)?{s:b.s,g:b.g}:null});
  const n=CU.findIndex(c=>c[0]===o.cur);if(n>0&&n<=save.best.filter(Boolean).length)save.cur=o.cur;save.snd=o.snd!==false}catch{}
const store=()=>{try{localStorage.setItem('forcequit2',JSON.stringify(save))}catch{}};
const cleared=()=>save.best.filter(Boolean).length,open=i=>cheat.all||i===0||i===TI||!!save.best[i-1]||!!save.best[i],next=()=>{const i=Array.from({length:NL},(_,i)=>i).findIndex(i=>!save.best[i]&&open(i));return i<0?0:i},cur=()=>li===TI?'arrow':save.cur;
