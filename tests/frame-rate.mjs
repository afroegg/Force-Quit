// Frame rate on the busiest levels. Every enemy is awake and cannot be closed, the player fires
// Autofill without end and drags windows. run on its own, with no other browser test running:
// node tests/perf.mjs
import { launch, sleep } from './support/browser.mjs';
const b = await launch({ width: 1400, height: 860 });
const q = (a, p) => [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * p))];
try {
  await b.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `(()=>{const R=window.requestAnimationFrame.bind(window);window.__js=[];window.requestAnimationFrame=f=>R(t=>{const a=performance.now();f(t);if(window.__m)window.__js.push(performance.now()-a)})})()`,
  });
  await b.nav();
  const gpu = await b.ev(
    `(()=>{const g=document.createElement('canvas').getContext('webgl');const e=g&&g.getExtension('WEBGL_debug_renderer_info');return e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):'no webgl'})()`,
  );
  console.log('renderer:', gpu);
  for (const [li, name] of [
    [2, 'Payroll'],
    [3, 'Gallery'],
    [4, 'System'],
  ]) {
    await b.start(li);
    await b.ev(
      `(()=>{window.__keep=setInterval(()=>{const s=forceQuit.s;s.me.safeFor=1e9;s.me.grip=100;s.me.weapon='auto';s.me.ammo=99;for(const e of s.ens){e.hp=1e6;if(e.s==='idle')e.s='hot'}},50)})()`,
    );
    // join every window to its neighbours so that everyone can chase
    await b.call(() => {
      const f = forceQuit,
        s = f.s;
      for (const w of s.wins)
        if (!w.pinned) {
          const t = s.me.w === w ? s.wins[1] : s.me.w;
          for (let i = 0; i < 60; i++)
            f.moveWin(w, w.x + Math.sign(t.x - w.x) * 20, w.y + Math.sign(t.y - w.y) * 20);
        }
    });
    await sleep(500);
    await b.ev(
      `(()=>{window.__js.length=0;window.__m=1;window.__d=[];let l=performance.now();const f=t=>{const n=performance.now();window.__d.push(n-l);l=n;if(window.__m)requestAnimationFrame(f)};requestAnimationFrame(f)})()`,
    );
    const t0 = Date.now();
    let k = 0,
      most = 0,
      bul = 0;
    while (Date.now() - t0 < 12e3) {
      k++;
      if (k % 3 === 0) {
        const [x, y] = await b.ev(
          `(()=>{const s=forceQuit.s,w=s.wins.filter(w=>!w.pinned)[Math.random()*s.wins.filter(w=>!w.pinned).length|0];return[s.camx+(w.x+30)*s.scale,s.camy+(w.y-13)*s.scale]})()`,
        );
        await b.mouse.move(x, y);
        await b.mouse.down();
        for (let i = 0; i < 20; i++) {
          await b.mouse.move(x + Math.sin(i / 3) * 160, y + Math.cos(i / 3) * 120);
          await sleep(15);
        }
        await b.mouse.up();
      } else {
        await b.kb.set(['wasd'[k % 4]]);
        const [x, y] = await b.ev(
          `(()=>{const s=forceQuit.s;return[s.camx+(s.me.x+30)*s.scale,s.camy+(s.me.y+40)*s.scale]})()`,
        );
        await b.mouse.move(x, y);
        await b.mouse.down();
        await sleep(500);
        await b.mouse.up();
      }
      const c = await b.ev(
        `[forceQuit.s.ens.length,forceQuit.s.buls.length,document.querySelectorAll('#world *').length]`,
      );
      bul = Math.max(bul, c[1]);
      most = Math.max(most, c[2]);
    }
    await b.kb.clear();
    const { d, js } = await b.ev(
      `(()=>{window.__m=0;clearInterval(window.__keep);return{d:window.__d.slice(2),js:window.__js}})()`,
    );
    console.log(
      `${name}: frame median ${q(d, 0.5).toFixed(1)} ms, 95th ${q(d, 0.95).toFixed(1)}, worst ${Math.max(...d).toFixed(1)}; ${((d.length / d.reduce((a, v) => a + v, 0)) * 1000).toFixed(1)} fps; frames over 20 ms ${((d.filter((v) => v > 20).length / d.length) * 100).toFixed(1)}%; script per frame median ${q(js, 0.5).toFixed(2)} ms, 95th ${q(js, 0.95).toFixed(2)}, worst ${Math.max(...js).toFixed(1)}; up to ${bul} bullets, ${most} elements`,
    );
  }
} finally {
  await b.close();
}
process.exit();
