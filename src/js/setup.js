const $=s=>document.querySelector(s),W=1280,H=760,TB=26,R=13,{hypot,atan2,cos,sin,PI,min,max,abs,random:rnd,sign}=Math;
const desk=$('#desk'),world=$('#world'),dlg=$('#dlg'),tip=$('#tip'),rm=matchMedia('(prefers-reduced-motion:reduce)');let still=rm.matches;rm.addEventListener?.('change',()=>still=rm.matches);
const clamp=(v,a,b)=>v<a?a:v>b?b:v,adiff=(a,b)=>atan2(sin(a-b),cos(a-b));
