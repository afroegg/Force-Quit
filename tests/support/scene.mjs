// Helpers for rules.mjs: arrange a situation in the live game, then act on it with real input.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { launch, sleep } from './browser.mjs';
const BRAIN = fs.readFileSync(new URL('./bot-brain.js', import.meta.url), 'utf8'); // only its path finder is used here
export let b;
export const setup = async () => {
  b = await launch({ port: +(process.env.FQ_RULES_PORT || 9462), width: 1400, height: 860 });
  await boot();
};
export const boot = async () => {
  await b.nav();
  await b.ev(BRAIN);
};
export const near = (v, want, tol, msg = '') =>
  assert.ok(Math.abs(v - want) <= tol, `${msg} expected ${want} +-${tol}, got ${v}`);
export const NEUTRAL = `forceQuit.setHardness({react:.24,v:1,wind:1,fire:1,bul:1})`; // the base rules, before a level makes them easier or harder
export const LEVEL = { popup: 0, toast: 0, spin: 1, modal: 2, sys: 14, fork: 4, capt: 5, av: 9 };
// arrange a level: keep only the named windows [x,y,w,h,keepBlocks], enemies [kind,window,x,y,props] and items
export async function scene(
  li,
  { wins = { home: [60, 120, 700, 420] }, ens = [], items = [], me, god = false } = {},
) {
  await b.start(li);
  await b.ev(NEUTRAL);
  await b.call(
    (c) => {
      const f = forceQuit,
        s = f.s,
        by = (id) => s.wins.find((w) => w.id === id);
      for (const w of [...s.wins]) {
        const g = c.wins[w.id];
        if (!g) {
          w.el.remove();
          s.wins.splice(s.wins.indexOf(w), 1);
          continue;
        }
        [w.x, w.y, w.w, w.h] = g;
        w.w0 = w.w;
        w.h0 = w.h;
        w.el.style.width = w.w + 'px';
        w.el.style.height = w.h + 26 + 'px';
        if (!g[4]) {
          for (const k of w.el.querySelectorAll('.bk')) k.remove();
          w.blocks = [];
        }
      }
      const pool = [...s.ens];
      s.ens.splice(0);
      const list = [];
      for (const [k, w, x, y, o] of c.ens) {
        const i = pool.findIndex((e) => e.kind === k);
        if (i < 0) throw Error('level has no ' + k);
        const e = pool.splice(i, 1)[0],
          W = by(w);
        e.w = W;
        e.x = W.x + x;
        e.y = W.y + y;
        e.walk = false;
        e.a = e.turnTo = 0;
        Object.assign(e, o || {});
        list.push(e);
      }
      s.ens.push(...list);
      for (const e of pool) e.el.remove();
      const left = [...s.items];
      s.items.splice(0);
      for (const [k, w, x, y, o] of c.items) {
        const i = left.findIndex((e) => e.kind === k);
        if (i < 0) throw Error('level has no item ' + k);
        const t = left.splice(i, 1)[0],
          W = by(w);
        t.w = W;
        t.x = W.x + x;
        t.y = W.y + y;
        Object.assign(t, o || {});
        s.items.push(t);
      }
      for (const t of left) t.el.remove();
      const m = c.me || ['home', 100, 100],
        W = by(m[0]) || s.wins[0];
      s.me.w = W;
      s.me.x = W.x + m[1];
      s.me.y = W.y + m[2];
      if (c.god) s.me.safeFor = 1e9;
      // the game relinks its doors only when a window moves: nudge one and put it back
      const w = s.wins[0],
        x = w.x,
        y = w.y;
      f.moveWin(w, x, y - 20, x, y - 400);
      f.moveWin(w, x, y, x, y);
      w.x = x;
      w.y = y;
      f.moveWin(w, x, y + 0.01, x, y);
      w.y = y;
      s.spent.clear();
      f.link();
      s.me.x = W.x + m[1];
      s.me.y = W.y + m[2];
      for (const [i, q] of c.ens.entries()) {
        const e = s.ens[i],
          W = by(q[1]);
        e.x = W.x + q[2];
        e.y = W.y + q[3];
      }
      for (const d of s.doors) d.fresh = false;
      s.run.total = s.ens.length;
    },
    { wins, ens, items, me, god },
  );
  await b.frames(3);
}
const CTX =
  'const s=forceQuit.s,me=s.me,ens=s.ens,e=ens[0],run=s.run,W=id=>s.wins.find(w=>w.id===id);';
export const S = (x) => b.ev(`(()=>{${CTX}return ${x}})()`);
// sample an expression every frame: rows of [game seconds, value]
export const rec = (x, ms, stop = 'false') =>
  b.ev(
    `new Promise(r=>{const out=[],t0=performance.now();const f=()=>{${CTX}out.push([run.t,${x}]);if(performance.now()-t0>${ms}||(${stop}))r(out);else requestAnimationFrame(f)};requestAnimationFrame(f)})`,
  );
export const speed = (rows) => {
  const a = rows[0],
    z = rows.at(-1);
  return Math.hypot(z[1][0] - a[1][0], z[1][1] - a[1][1]) / (z[0] - a[0]);
};
export const at = (x, y) => b.screen(x, y);
export const aim = async (x, y) => {
  await b.mouse.move(...(await at(x, y)));
  await b.frames(2);
};
export const click = async (x, y, btn) => {
  await b.mouse.click(...(await at(x, y)), btn);
  await b.frames(2);
};
export const atMe = async (dx, dy, btn) => {
  const [x, y] = await S('[me.x,me.y]');
  await aim(x + dx, y + dy);
  await click(x + dx, y + dy, btn);
};
export const give = (k, am = 0) =>
  b.call(
    (k, am) => {
      const m = forceQuit.s.me;
      m.weapon = k;
      m.ammo = am;
      m.cooldown = 0;
    },
    k,
    am,
  );
export const setGrip = (v) =>
  b.call((v) => {
    forceQuit.s.me.grip = v;
  }, v);
export const blind = () =>
  b.call(() => {
    for (const e of forceQuit.s.ens) e.see = -999;
  }); // nobody notices anything by sight
// drag window id by (dx,dy) world px at about v px/s, moving the mouse once per frame
export async function drag(id, dx, dy, v = 300, { release = true, frac = 0.5 } = {}) {
  const [gx, gy] = await S(`[W('${id}').x+W('${id}').w*${frac},W('${id}').y-13]`),
    [x, y] = await at(gx, gy),
    sc = await S('s.scale');
  await b.mouse.move(x, y);
  await b.frames(1);
  await b.mouse.down();
  const l = Math.hypot(dx, dy);
  let done = 0,
    t = performance.now();
  while (done < l) {
    await b.frames(1);
    const n = performance.now();
    done = Math.min(l, done + v * Math.min(0.034, (n - t) / 1e3));
    t = n;
    await b.mouse.move(x + (dx / l) * done * sc, y + (dy / l) * done * sc);
  }
  await b.frames(6);
  if (release) {
    await b.mouse.up();
    await b.frames(2);
  }
}
export async function walkTo(x, y, ms = 6000) {
  const t = Date.now();
  for (;;) {
    const w = await b.call((x, y) => fqBrain.walk(x, y), x, y);
    if (!w) {
      await b.kb.clear();
      return false;
    }
    if (w.l < 14) {
      await b.kb.clear();
      return true;
    }
    if (Date.now() - t > ms) {
      await b.kb.clear();
      return false;
    }
    await b.kb.set(w.kind);
    await sleep(12);
  }
}
// watch every frame for broken rules
export const watch = () =>
  b.ev(`(()=>{const bad=window.__bad=[],run0=window.__run=(window.__run||0)+1;window.__frames=0;const size=Object.fromEntries(forceQuit.s.wins.map(w=>[w.id,[w.w,w.h,w.pinned?w.x+','+w.y:'']]));const f=()=>{if(window.__run!==run0)return;window.__frames++;const s=forceQuit.s,ok=forceQuit.ok,W=s.wins,say=t=>{if(bad.length<12)bad.push(t)};
 if(s.st!=='play'&&s.st!=='clear'){requestAnimationFrame(f);return}
 for(let i=0;i<W.length;i++){const a=W[i],z=size[a.id];if(![a.x,a.y,a.w,a.h].every(Number.isFinite))say(a.id+' not a number');if(!z||a.w!==z[0]||a.h!==z[1])say(a.id+' changed size');else if(z[2]&&z[2]!==a.x+','+a.y)say('pinned '+a.id+' moved');
  if(a.x<-.01||a.y<25.99||a.x+a.w>1280.01||a.y+a.h>760.01)say(a.id+' outside world '+[a.x,a.y]);
  for(let j=i+1;j<W.length;j++){const c=W[j],ox=Math.min(a.x+a.w,c.x+c.w)-Math.max(a.x,c.x),oy=Math.min(a.y+a.h,c.y+c.h)-Math.max(a.y,c.y)+26;if(ox>.05&&oy>.05)say('overlap '+a.id+'/'+c.id+' '+ox.toFixed(2)+'x'+oy.toFixed(2))}}
 if(!ok(s.me.x,s.me.y,12.99))say('player off the floor at '+[s.me.x|0,s.me.y|0]+' of '+s.me.w.id+' at '+[s.me.w.x|0,s.me.w.y|0]);
 for(const e of s.ens)if(!ok(e.x,e.y,11))say(e.kind+' off the floor in '+e.w.id+' '+[e.x-e.w.x|0,e.y-e.w.y|0]);
 for(const i of s.items)if(!ok(i.x,i.y,4))say('item '+i.kind+' off the floor in '+i.w.id+' '+[i.x-i.w.x|0,i.y-i.w.y|0]);
 requestAnimationFrame(f)};requestAnimationFrame(f)})()`);
export const unwatch = () => b.ev('window.__run++,{bad:window.__bad,frames:window.__frames}');
export const clean = () => assert.deepEqual(b.errors.splice(0), [], 'page errors');
