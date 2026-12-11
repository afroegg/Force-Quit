// ---------- flow field ----------
const C=20,GW=W/C,GH=H/C;
function buildFlow(){flow=new Int16Array(GW*GH).fill(-1);const g=new Uint8Array(GW*GH);for(let y=0;y<GH;y++)for(let x=0;x<GW;x++)g[y*GW+x]=ok(x*C+10,y*C+10,12)?1:0;
  const q=[],cx=me.x/C|0,cy=me.y/C|0;for(let r=0;r<3&&!q.length;r++)for(let y=cy-r;y<=cy+r;y++)for(let x=cx-r;x<=cx+r;x++)if(x>=0&&y>=0&&x<GW&&y<GH&&g[y*GW+x]&&flow[y*GW+x]<0){flow[y*GW+x]=0;q.push(y*GW+x)}
  for(let i=0;i<q.length;i++){const c=q[i],x=c%GW;for(const [n,o] of [[c+1,x<GW-1],[c-1,x>0],[c+GW,1],[c-GW,1]])if(o&&n>=0&&n<g.length&&g[n]&&flow[n]<0){flow[n]=flow[c]+1;q.push(n)}}}
function follow(e){const cx=e.x/C|0,cy=e.y/C|0;let b=1e9,t=null;for(let y=cy-1;y<=cy+1;y++)for(let x=cx-1;x<=cx+1;x++){if(x<0||y<0||x>=GW||y>=GH)continue;const f=flow[y*GW+x];if(f<0)continue;const X=x*C+10,Y=y*C+10;if((x!==cx&&y!==cy)&&(!ok(X,e.y,12)||!ok(e.x,Y,12)))continue;const s=f+hypot(X-e.x,Y-e.y)/C*.5;if(s<b&&!(x===cx&&y===cy)){b=s;t=[X,Y]}}return t}
