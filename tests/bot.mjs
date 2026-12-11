// The bot (prompt 8): plays every level through real mouse and keyboard events.
// run: node tests/bot.mjs [runs=5] [levels=1,2,3,4,5]      exit code 1 if a run does not finish
import fs from 'node:fs';
import path from 'node:path';
import { launch, sleep, PORT, TMP } from './support/browser.mjs';
const runs = +(process.argv[2] || 5),
  levels = (process.argv[3] || '1,2,3,4,5,6,7,8,9,10,11,12,13,14,15').split(',').map((n) => +n - 1),
  LIMIT = 150e3,
  trace = process.env.FQ_TRACE;
const BRAIN = fs.readFileSync(new URL('./support/bot-brain.js', import.meta.url), 'utf8');
const NAMES = [
  'Inbox',
  'Storefront',
  'Payroll',
  'Gallery',
  'Newsletter',
  'Captcha',
  'Incognito',
  'Downloads',
  'Calendar',
  'Quarantine',
  'Group chat',
  'Terms',
  'Backup',
  'Us',
  'System',
];
const think = (b, o = {}) => b.call((o) => fqBrain.think(o), o);

async function drag(b, d, log) {
  const { mouse, kb } = b;
  await mouse.move(...d.grab);
  await b.frames(1);
  await mouse.down();
  let i = 0,
    [x, y] = d.grab,
    lost = false;
  const speed = 26;
  const t0 = Date.now();
  while (i < d.pts.length && Date.now() - t0 < 5000) {
    let left = speed;
    while (left > 0 && i < d.pts.length) {
      const [a, c] = d.pts[i],
        l = Math.hypot(a - x, c - y);
      if (l <= left) {
        x = a;
        y = c;
        left -= l;
        i++;
      } else {
        x += ((a - x) / l) * left;
        y += ((c - y) / l) * left;
        left = 0;
      }
    }
    await mouse.move(x, y);
    const p = await think(b);
    await kb.set(p.keys);
    if (p.st !== 'play' && p.st !== 'clear') {
      lost = true;
      break;
    }
    if (p.danger && i < d.pts.length - 8) {
      lost = true;
      break;
    }
    await b.frames(1);
  }
  await b.frames(4);
  await mouse.up();
  await b.frames(2);
  log(`drag ${d.id} ${Math.round(d.cost)}px${lost ? ' (broken off)' : ''}`);
  return !lost;
}

async function playOnce(b, li) {
  const t0 = Date.now(),
    lines = [],
    log = (s) => {
      lines.push(((Date.now() - t0) / 1000).toFixed(1) + 's ' + s);
      if (trace) console.log('L' + (li + 1), lines.at(-1));
    };
  b.errors.length = 0;
  await b.start(li);
  await b.ev('fqBrain.forget()');
  let deaths = 0,
    lifeStart = Date.now(),
    lastN = -1,
    lastGain = Date.now(),
    lastPos = '',
    posT = Date.now(),
    longest = 0,
    worstWhy = '',
    wander = 0,
    pressed = 0;
  while (Date.now() - t0 < LIMIT) {
    const p = await think(b);
    if (p.st === 'result') {
      if (b.mouse.isDown) await b.mouse.up();
      await b.kb.clear();
      return {
        ok: true,
        deaths,
        time: (Date.now() - t0) / 1000,
        life: (Date.now() - lifeStart) / 1000,
        longest,
        worstWhy,
        lines,
        errors: [...b.errors],
      };
    }
    if (p.st === 'dead') {
      if (b.mouse.isDown) await b.mouse.up();
      await b.kb.clear();
      deaths++;
      log('died');
      await sleep(120);
      await b.mouse.click(700, 400);
      const t = Date.now();
      await b.until(`forceQuit.s.st!=='dead'`, 2000, 'restart');
      lifeStart = Date.now();
      lastN = -1;
      await b.ev('fqBrain.forget()');
      continue;
    }
    if (p.st !== 'play' && p.st !== 'clear') {
      await b.shot(`bot-odd-${li}.png`);
      return {
        ok: false,
        deaths,
        time: (Date.now() - t0) / 1000,
        why: 'unexpected state ' + p.st,
        lines,
        errors: [...b.errors],
      };
    }
    if (p.n !== lastN) {
      lastN = p.n;
      lastGain = Date.now();
      log(`${p.n} left, ${p.weapon} ${p.ammo}`);
    }
    const idle = Date.now() - lastGain;
    if (idle > longest) {
      longest = idle;
      worstWhy = p.why;
    }
    // nothing closed for a long time: report it as a stall
    if (idle > 45e3) {
      const f = await b.shot(`stall-L${li + 1}-${Date.now()}.png`);
      return {
        ok: false,
        deaths,
        time: (Date.now() - t0) / 1000,
        why: `stall: ${p.why} at ${p.pos} (${f})`,
        state: await b.ev(STATE),
        lines,
        errors: [...b.errors],
      };
    }
    if (p.aim) await b.mouse.move(...p.aim);
    if (p.use) {
      if (b.mouse.isDown) await b.mouse.up();
      await b.kb.set(p.keys);
      await b.mouse.down('right');
      await b.frames(1);
      await b.mouse.up('right');
      log('use');
      await sleep(40);
      continue;
    }
    const want = p.fire || (p.hold && p.aim);
    if (want && !b.mouse.isDown) {
      await b.mouse.down();
      pressed = Date.now();
    } else if (b.mouse.isDown && !(p.hold && p.aim) && Date.now() - pressed > 35)
      await b.mouse.up();
    await b.kb.set(p.keys);
    const pos = p.pos + '';
    if (pos !== lastPos) {
      lastPos = pos;
      posT = Date.now();
    }
    if (p.drag && !p.danger && !b.mouse.isDown && p.grip > Math.min(95, p.drag.cost * 0.07 + 6)) {
      const before = await b.call((id) => fqBrain.pos(id), p.drag.id);
      await b.kb.clear();
      const done = await drag(b, p.drag, log);
      const q = await think(b);
      if (done && q.drag && q.drag.at === p.drag.at)
        await b.call((k) => fqBrain.avoid(k), p.drag.at);
      posT = Date.now();
      continue;
    }
    if (p.needSlam && !p.danger && p.grip > 60) {
      log('needs a slam');
      await slam(b, log);
    }
    if (Date.now() - posT > 2500 && !p.danger && !p.drag) {
      // standing still with somewhere to go: step aside once
      log(`stuck at ${pos}: ${p.why} keys ${p.keys} to ${p.wp2}`);
      await b.ev('fqBrain.forget()');
      await b.kb.set(
        [
          ['w', 'd'],
          ['s', 'a'],
          ['a', 'w'],
          ['d', 's'],
        ][wander++ % 4],
      );
      await sleep(350);
      posT = Date.now();
    }
    await sleep(6);
  }
  return {
    ok: false,
    deaths,
    time: (Date.now() - t0) / 1000,
    why: 'time limit',
    state: await b.ev(STATE),
    lines,
    errors: [...b.errors],
  };
}
// pull the dialog's neighbour away and throw it back (only when a dialog is left and there are no guns)
async function slam(b, log) {
  const a = await b.ev(
    `(()=>{const s=forceQuit.s,e=s.ens.find(e=>e.kind==='modal');if(!e)return null;const d=s.doors.find(d=>(d.a===e.w||d.b===e.w)&&!(d.a.pinned&&d.b.pinned));if(!d)return null;const w=(d.a.pinned?d.b:d.b.pinned?d.a:d.a===e.w?d.b:d.a),o=w===d.a?d.b:d.a,k=+d.vertical?[0,Math.sign(w.y-o.y)]:[Math.sign(w.x-o.x),0],r=document.querySelector('#desk').getBoundingClientRect(),c=(x,y)=>[r.left+s.camx+x*s.scale,r.top+s.camy+y*s.scale];return{g:c(w.x+w.w*.3,w.y-13),o:c(w.x+w.w*.3+k[0]*90,w.y-13+k[1]*90)}})()`,
  );
  if (!a) return log('no slam possible');
  await b.mouse.move(...a.g);
  await b.mouse.down();
  await b.mouse.move(...a.o);
  await sleep(250);
  await b.mouse.move(...a.g);
  await sleep(250);
  await b.mouse.up();
}
const STATE = `(()=>{const s=forceQuit.s;return JSON.stringify({me:[s.me.x|0,s.me.y|0,s.me.w.id,s.me.weapon,s.me.ammo,s.me.grip|0],ens:s.ens.map(e=>[e.kind,e.w.id,e.x|0,e.y|0,e.s,e.hp]),items:s.items.map(i=>[i.kind,i.w.id,i.ammo,i.x|0,i.y|0]),wins:s.wins.map(w=>[w.id,w.x|0,w.y|0,w.w,w.h]),doors:s.doors.map(d=>d.a.id+'-'+d.b.id)})})()`;

const out = {};
await Promise.all(
  levels.map(async (li, n) => {
    out[li] = [];
    let b;
    try {
      b = await launch({ port: PORT + n });
      await b.send('Page.addScriptToEvaluateOnNewDocument', {
        source: `addEventListener('load',()=>{${'window.__fq=1'}})`,
      });
      await b.nav();
      await b.ev(BRAIN);
      for (let r = 0; r < runs; r++) {
        const x = await playOnce(b, li);
        out[li].push(x);
        console.log(
          `L${li + 1} ${NAMES[li]} run ${r + 1}: ${x.ok ? 'WIN' : 'FAIL ' + x.why}  deaths ${x.deaths}  total ${x.time.toFixed(1)}s${x.ok ? `  winning life ${x.life.toFixed(1)}s  longest gap ${(x.longest / 1000).toFixed(1)}s (${x.worstWhy})` : ''}${x.errors.length ? '  ERRORS ' + x.errors[0] : ''}`,
        );
        if (!x.ok) {
          console.log('   ', x.state || '');
          console.log('   ', x.lines.slice(-14).join(' | '));
        }
        await b.nav();
        await b.ev(BRAIN);
      }
    } catch (e) {
      console.log(`L${li + 1} bot crashed: ${e.stack}`);
      out[li].push({ ok: false, why: e.message, deaths: 0, time: 0, lines: [], errors: [] });
    } finally {
      await b?.close();
    }
  }),
);
console.log('\nlevel            wins   no-death wins   deaths (per run)      winning life, s');
let bad = 0;
for (const li of levels) {
  const a = out[li],
    w = a.filter((x) => x.ok),
    c = w.filter((x) => !x.deaths);
  if (w.length < a.length || !a.length) bad++;
  console.log(
    `${li + 1} ${NAMES[li].padEnd(14)} ${`${w.length}/${a.length}`.padEnd(7)}${String(c.length).padEnd(16)}${a
      .map((x) => x.deaths)
      .join(' ')
      .padEnd(22)}${w.map((x) => x.life.toFixed(0)).join(' ')}`,
  );
}
fs.mkdirSync(TMP, { recursive: true });
fs.writeFileSync(path.join(TMP, 'bot-result.json'), JSON.stringify(out));
process.exit(bad ? 1 : 0);
