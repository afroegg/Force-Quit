// ---------- state ----------
let st='title',li=0,wins=[],doors=[],ens=[],items=[],buls=[],debs=[],fx=[],me=null,ents,grab=null,shake=0,stop=0,flowT=0,flow,T=0,run=null,exit=null,auto=null,autoT=0,bossSpawn=false;
let mx=W/2,my=H/2,sx=0,sy=0,scale=1,camx=0,camy=0,fire=false,tap=false,touch=false,autoMv=false;const spent=new Set,pkey=(a,b)=>[a.id,b.id].sort().join();const keys={};let mv=null,aim=null;
const el=(cls,html='',p=ents)=>{const d=document.createElement('div');d.className=cls;d.innerHTML=html;p.append(d);return d};
const put=(d,x,y,r)=>{d.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`+(r===undefined?'':` rotate(${r.toFixed(2)}rad)`)};
const win=id=>wins.find(w=>w.id===id);
function load(i){
  li=i;df=hardness(i);const L=LV[i],s=document.documentElement.style;me=null;['--desk','--f1','--f2','--bar'].forEach((k,n)=>s.setProperty(k,L.c[n]));
  $('#wall').innerHTML=`<b>${(L.n+' ').repeat(4)}</b>`.repeat(3);
  world.textContent='';wins=[];doors=[];ens=[];items=[];buls=[];debs=[];fx=[];grab=null;exit=null;auto=null;autoT=i===TI?2.5:6;bossSpawn=false;stop=0;shake=0;fire=tap=false;spent.clear();autoMv=false;
  for(const [id,t,x,y,w,h,f,fl='',bk=[]] of L.w){
    const d=el('win'+(fl.includes('p')?' pin':''),`<div class="tb">${t}<i></i><i></i></div><div class="fl ${f}"><canvas width="${Math.ceil(w*1.3)}" height="${Math.ceil(h*1.3)}"></canvas>${bk.map(b=>`<div class="bk ${b[4]}" style="left:${b[0]}px;top:${b[1]}px;width:${b[2]}px;height:${b[3]}px"></div>`).join('')}</div>${fl.includes('p')?'':'<div class="rz"></div>'}`,world);
    d.style.width=w+'px';d.style.height=h+TB+'px';
    wins.push({id,x,y,w,h,w0:w,h0:h,pin:fl.includes('p'),host:fl.includes('a'),bk,d,g:d.querySelector('canvas').getContext('2d')});
  }
  ents=el('','',world);ents.id='ents';
  for(const [k,w,x,y] of L.e)addE(k,win(w),win(w).x+x,win(w).y+y);
  for(const [k,w,x,y] of L.i)addI(k,win(w),win(w).x+x,win(w).y+y);
  const h=wins[0];me={x:h.x+h.w*.4,y:h.y+h.h*.5,w:h,a:0,wp:'click',am:0,cd:0,grip:100,sh:cur()==='busy',d:el('e','<div class="b"></div><div class="g"></div>')};me.d.id='me';
  if(cur()==='cross')give('send',14);
  run={t:0,score:0,chain:0,ct:0,best:0,kills:0,slams:0,used:new Set,total:ens.length};
  link();for(const d of doors)d.fresh=false;place();buildFlow();hud();
  if(i===TI&&TUT[stage].go){exit=el('exit','Go here',world);exit.w=win(TUT[stage].go)}
}
function addE(k,w,x,y){const a=rnd()*2*PI,e={k,w,x,y,a,ta:a,hp:EN[k].hp,s:'idle',see:0,cd:.2+rnd()*.3,wind:0,dn:0,walk:(ens.length%3===1&&!EN[k].boss&&li!==TI),d:el('e '+(k==='av'?'sys av':k),`<div class="b" style="--c:${['#1447ff','#19c24b','#a02bff'][ens.length%3]}"></div>${EN[k].boss?'<div class="hp" style="--hp:100%"></div>':''}<div class="nose"></div>`)};if(li===TI)e.a=e.ta=0;ens.push(e);return e}
function addI(k,w,x,y,am){const q=WP[k];items.push({k,w,x,y,am:am??(q.am?Math.ceil(q.am*(cur()==='cross'?1.5:1)):0),vx:0,vy:0,d:el('wp floorwp'+(q.gun?' gun':''),q.n)});return items.at(-1)}
function give(k,am){me.wp=k;me.am=am??0;const g=me.d.children[1];g.innerHTML=k==='click'?'':`<div class="wp${WP[k].gun?' gun':''}">${WP[k].n}</div>`}
