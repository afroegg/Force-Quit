import test, { before, after, describe } from 'node:test';
import assert from 'node:assert/strict';
import { sleep } from '../support/browser.mjs';
import {
  b,
  setup,
  boot,
  near,
  scene,
  S,
  rec,
  speed,
  at,
  aim,
  give,
  setGrip,
  blind,
  drag,
} from '../support/scene.mjs';
import { save, wipe, BEST } from '../support/shortcuts.mjs';

before(setup);
after(() => b?.close());

describe('5 Slams and grip', () => {
  // home at left, a window to its right with a gap; a popup sits d px from where the door will be
  const W2 = { home: [60, 200, 300, 220], inbox: [520, 200, 360, 220] };
  async function slam(v, d, k = 'popup', li = 0) {
    const id = ['inbox', 'cart', 'hr'][li];
    const tops = [];
    for (let n = 0; n < 14; n++) {
      await scene(li, {
        wins: { home: W2.home, [id]: W2.inbox },
        me: ['home', 30, 180],
        ens: [
          [k, id, d, 110],
          [li === 0 ? 'toast' : 'popup', id, 340, 20],
        ],
        god: true,
      });
      await blind();
      await b.ev(
        `(()=>{window.__v=[];const h=[];const f=()=>{const s=forceQuit.s,w=s.wins.find(w=>w.id==='${id}');if(!w)return;h.unshift([s.run.t,w.x]);const o=h.find(q=>h[0][0]-q[0]>=.0155);/* speed over the last 1/60 s, as the game measures it */if(o&&!s.doors.length)window.__v.push(Math.abs(w.x-o[1])/(h[0][0]-o[0]));if(window.__v.length<400)requestAnimationFrame(f)};f()})()`,
      );
      await drag(id, -190, 0, v);
      const top = Math.max(0, ...(await b.ev('window.__v')).slice(-9));
      tops.push(top | 0);
      const lo = v < 430 ? 0 : v < 980 ? 440 : 1000,
        hi = v < 430 ? 420 : v < 980 ? 960 : 1600;
      if (top >= lo && top <= hi)
        return S(`({n:ens.length,e:ens.map(e=>[e.kind,e.s,e.downFor>0])})`);
    }
    throw Error('could not hold the speed ' + v + ', got ' + tops);
  }
  test('5.1 a quiet dock wakes and floors nobody', async () => {
    const r = await slam(220, 60);
    assert.deepEqual(r.e, [
      ['popup', 'idle', false],
      ['toast', 'idle', false],
    ]);
  });
  test('5.2 above 430 px/s: floors popups within 95 px, wakes the others', async () => {
    const r = await slam(650, 60);
    assert.equal(r.n, 2, 'killed');
    assert.deepEqual(r.e[0], ['popup', 'hot', true]);
    assert.deepEqual(r.e[1], ['toast', 'hot', false]);
  });
  test('5.3 above 980 px/s: kills a popup right at the edge only', async () => {
    const r = await slam(1450, 26);
    assert.equal(r.n, 1);
    const q = await slam(1450, 60);
    assert.equal(q.n, 2);
    assert.deepEqual(q.e[0], ['popup', 'hot', true]);
  });
  test('5.4 popups fall over within 95 px, not beyond', async () => {
    assert.equal((await slam(1450, 84)).e[0][2], true, '84 px');
    assert.equal((await slam(1450, 114)).e[0][2], false, '114 px');
  });
  test('5.5 a tougher enemy is stunned right at the edge and immune further out', async () => {
    const r = await slam(1450, 32, 'modal', 2);
    assert.equal(r.n, 2);
    assert.deepEqual(r.e[0], ['modal', 'hot', true]);
    const q = await slam(1450, 70, 'modal', 2);
    assert.deepEqual(q.e[0], ['modal', 'hot', false]);
  });
  test('5.6 the Hand: any slam closes a popup at the edge, never a dialog, at half the grip', async () => {
    await save({ best: BEST(4), cur: 'hand', snd: true });
    await boot();
    try {
      assert.equal((await slam(650, 26)).n, 1);
      assert.equal((await slam(1450, 32, 'modal', 2)).n, 2);
      await scene(0, { wins: W2 });
      await setGrip(100);
      await drag('inbox', 100, 0, 300, { release: false });
      const g = await S('me.grip');
      await b.mouse.up();
      near(100 - g, 3.5, 0.6);
    } finally {
      await wipe();
    }
  });
  test('5.7 dragging costs 0.07 per px', async () => {
    await scene(0, { wins: W2 });
    await setGrip(100);
    const p = await S('W("inbox").x');
    await drag('inbox', 200, 0, 500, { release: false });
    const [g, q] = await S('[me.grip,W("inbox").x]');
    await b.mouse.up();
    near(100 - g, (q - p) * 0.07, 0.5);
  });
  test('5.8 grip returns at 11 per second, and not while dragging', async () => {
    await scene(0, { wins: W2 });
    await setGrip(20);
    const r = await rec('me.grip', 1500);
    near((r.at(-1)[1] - r[0][1]) / (r.at(-1)[0] - r[0][0]), 11, 0.4);
    await setGrip(50);
    await drag('inbox', 40, 0, 300, { release: false });
    const a = await S('me.grip');
    await sleep(500);
    near(await S('me.grip'), a, 0.01);
    await b.mouse.up();
  });
  test('5.9 a kill returns 20 grip', async () => {
    await scene(0, {
      wins: W2,
      me: ['home', 100, 100],
      ens: [
        ['popup', 'home', 140, 100, { see: -99 }],
        ['toast', 'inbox', 60, 60, { see: -99 }],
      ],
      god: true,
    });
    await give('del');
    const [x, y] = await S('[me.x,me.y]');
    await aim(x + 100, y);
    await setGrip(20);
    const p = rec('[me.grip,ens.length]', 500);
    await sleep(60);
    await b.mouse.down();
    const r = await p;
    await b.mouse.up();
    const i = r.findIndex((v) => v[1][1] === 1);
    near(r[i][1][0] - r[i - 1][1][0], 20, 1);
  });
  test('5.10 at zero grip the window drops', async () => {
    await scene(0, { wins: W2 });
    await setGrip(5);
    const p = await S('W("inbox").x');
    await drag('inbox', 300, 0, 700, { release: false });
    const q = await S('W("inbox").x');
    const held = await b.ev(`!!document.querySelector('.hold')`);
    await b.mouse.up();
    near(q - p, 71, 30);
    assert.ok(!held);
  });
  test('5.11 a hostile window flashes 1.1 s, then docks; grabbing it cancels', async () => {
    const start = () =>
      scene(3, {
        wins: { home: [100, 300, 220, 200], c: [700, 100, 220, 170] },
        me: ['home', 110, 100],
        ens: [['popup', 'c', 110, 85, { see: -9999 }]],
        god: true,
      });
    await start();
    const r = await rec(
      `[W('c').el.classList.contains('warn'),W('c').x,s.doors.length]`,
      11000,
      's.doors.length>0',
    );
    const on = r.findIndex((x) => x[1][0]),
      off = r.findIndex((x, i) => i > on && !x[1][0]);
    assert.ok(on >= 0, 'never flashed');
    near(r[on][0], 6.75, 0.85, 'first flash, s');
    near(r[off][0] - r[on][0], 1.1, 0.1, 'flash');
    assert.equal(r.at(-1)[1][2], 1, 'did not dock');
    await start();
    await b.until(`document.querySelector('.warn')`, 9000);
    const p = await S('W("c").x');
    await b.mouse.move(...(await at(...(await S('[W("c").x+110,W("c").y-13]')))));
    await b.frames(2);
    await b.mouse.down();
    await sleep(80);
    assert.ok(!(await b.ev(`!!document.querySelector('.warn')`)), 'still flashing');
    await b.mouse.up();
    await sleep(2500);
    near(await S('W("c").x'), p, 3, 'moved anyway');
  });
  const shake = async (id, n = 8) => {
    const [x, y] = await at(...(await S('[W("' + id + '").x+180,W("' + id + '").y-13]')));
    await b.mouse.move(x, y);
    await b.frames(2);
    await b.mouse.down();
    for (let i = 0; i < n; i++) {
      await b.mouse.move(x + (i % 2 ? -34 : 34), y);
      await sleep(70);
    }
    await b.mouse.up();
    await b.frames(2);
  };
  test('5.12 jiggling stuns everyone inside, kills nobody, costs grip, and not twice in a row', async () => {
    await scene(0, {
      wins: W2,
      me: ['home', 30, 180],
      ens: [
        ['popup', 'inbox', 60, 110],
        ['toast', 'inbox', 300, 60],
      ],
      god: true,
    });
    await blind();
    await setGrip(100);
    await shake('inbox');
    assert.deepEqual(await S('ens.map(e=>e.downFor>0)'), [true, true]);
    assert.ok((await S('me.grip')) < 65, 'grip ' + (await S('me.grip')));
    await b.call(() => {
      for (const e of forceQuit.s.ens) e.downFor = 0.01;
    });
    await sleep(200);
    await setGrip(100);
    await shake('inbox');
    assert.deepEqual(await S('ens.map(e=>e.downFor>0)'), [false, false]);
  });
  test('5.13 two windows connect only once; linking drops the window', async () => {
    await scene(0, { wins: W2, me: ['home', 30, 180] });
    await setGrip(100);
    await drag('inbox', -190, 0, 250, { release: false });
    assert.equal(await S('s.doors.length'), 1);
    assert.ok(!(await b.ev("!!document.querySelector('.hold')")), 'still held');
    await b.mouse.up();
    await drag('inbox', 120, 0, 400);
    assert.equal(await S('s.doors.length'), 0);
    assert.equal(await S('s.spent.size'), 1);
    await setGrip(100);
    await drag('inbox', -190, 0, 1200);
    assert.equal(await S('s.doors.length'), 0, 'linked twice');
  });
  test('5.14 the boss ignores slams and jiggles', async () => {
    await b.start(14);
    await b.call(() => {
      const s = forceQuit.s;
      s.me.safeFor = 1e9;
      s.me.grip = 100;
    });
    const w = await S('[W("home").x,W("home").y]');
    const [x, y] = await at(w[0] + 100, w[1] - 13),
      sc = await S('s.scale');
    await b.mouse.move(x, y);
    await b.frames(2);
    await b.mouse.down();
    await b.mouse.move(x, y - 170 * sc);
    await sleep(500);
    await b.mouse.move(x + 300 * sc, y - 170 * sc);
    await sleep(500);
    await b.mouse.up();
    assert.equal(await S('s.doors.some(d=>[d.a.id,d.b.id].includes("core"))'), true);
    assert.equal(await S('ens.find(e=>e.kind==="sys").hp'), 24);
  });
  test('5.15 an unreachable window says so', async () => {
    await scene(0, {
      wins: W2,
      me: ['home', 30, 180],
      ens: [['popup', 'inbox', 60, 110]],
      god: true,
    });
    await blind();
    await b.call(() => forceQuit.s.spent.add('home,inbox'));
    await b.frames(4);
    assert.match(await b.ev("document.querySelector('#tip').textContent"), /No connection left/);
  });
});
