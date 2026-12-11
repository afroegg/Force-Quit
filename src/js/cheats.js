// ---------- cheats: debugging only, kept in memory, gone on reload. Type a code anywhere ----------
const CODES={sudo:'god',unlock:'all'},cheat={god:false,all:false},seen={};let typed='';
function cheatSet(k){cheat[k]=!cheat[k];seen[k]=1;audio();sfx(cheat[k]?'clear':'dry');if(run)run.cheat=1;
  if(!cheat.all&&CU.findIndex(c=>c[0]===save.cur)>cleared())save.cur='arrow';
  for(const[id,t]of[['god','God mode'],['all','Unlock all']]){const b=$('#ch-'+id);b.hidden=!seen[id];b.textContent=t+': '+(cheat[id]?'on':'off');b.setAttribute('aria-pressed',cheat[id])}
  if(st==='title'&&dlg.querySelector('.lv'))title();else if(st==='msg')brief(li)}
for(const k of['god','all'])$('#ch-'+k).onclick=()=>{cheatSet(k);if(!dlg.classList.contains('on'))desk.focus()};
addEventListener('keydown',e=>{if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.key.length!==1)return;typed=(typed+e.key.toLowerCase()).slice(-8);for(const c in CODES)if(typed.endsWith(c)){typed='';cheatSet(CODES[c])}});
