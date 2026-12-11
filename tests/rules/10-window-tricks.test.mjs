import test, { before, after, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { sleep } from '../support/browser.mjs';
import {
  b,
  setup,
  near,
  scene,
  S,
  at,
  aim,
  click,
  atMe,
  give,
  setGrip,
  drag,
  clean,
} from '../support/scene.mjs';
import { corner, dbl } from '../support/shortcuts.mjs';

before(setup);
after(() => b?.close());

describe('10 Window tricks', () => {
  const T = { home: [60, 160, 300, 260], inbox: [500, 160, 360, 290] },
    sq = async (v, k = 'popup', x = 330, li = 0, dx = -260) => {
      await scene(li, {
        wins:
          li === 0 ? T : li === 2 ? { home: T.home, hr: T.inbox } : { home: T.home, core: T.inbox },
        me: ['home', 60, 60],
        ens: [
          [k, li === 0 ? 'inbox' : li === 2 ? 'hr' : 'core', x, 130, { see: -99 }],
          [li === 14 ? 'popup' : 'toast', 'home', 30, 230, { see: -99 }],
        ],
      });
      await b.ev('forceQuit.s.me.safeFor=1e9');
      await setGrip(100);
      await corner(li === 0 ? 'inbox' : li === 2 ? 'hr' : 'core', dx, 0, v);
      return S(
        '({n:ens.length,w:s.wins[1].w,downFor:e?e.downFor>0:null,stun:e?.el.classList.contains("stun"),squeezed:!!s.wins[1].squeezed})',
      );
    };
  test('10.1 the corner resizes from 60% to 130%, costs grip, and leaves the other corner alone', async () => {
    await scene(0, { wins: T, me: ['home', 60, 60] });
    await setGrip(100);
    await corner('inbox', -90, -40);
    let r = await S('[W("inbox").x,W("inbox").y,W("inbox").w,W("inbox").h,me.grip]');
    near(r[0], 500, 0);
    near(r[1], 160, 0);
    near(r[2], 270, 6);
    near(r[3], 250, 6);
    assert.ok(r[4] < 96, 'free');
    await setGrip(100);
    await corner('inbox', -400, -400);
    assert.deepEqual(await S('[W("inbox").w,W("inbox").h]'), [216, 174]);
    await setGrip(100);
    await corner('inbox', 500, 500, 900);
    assert.deepEqual(await S('[W("inbox").w,W("inbox").h]'), [468, 377]);
  });
  test('10.2 blocks stop it, and everyone stays on the floor, on every level', async () => {
    const bad = [];
    for (let li = 0; li < 15; li++) {
      await b.start(li);
      await b.ev('forceQuit.s.me.safeFor=1e9');
      for (const id of await S('s.wins.filter(w=>!w.pinned).map(w=>w.id)')) {
        await b.ev('forceQuit.s.me.safeFor=1e9');
        await setGrip(100);
        await corner(id, -500, -500, 2500);
        const r = await b.call((id) => {
          const f = forceQuit,
            s = f.s,
            w = s.wins.find((w) => w.id === id),
            o = [];
          if (s.st !== 'play') o.push(s.st);
          if (!f.ok(s.me.x, s.me.y, 12.9)) o.push('player off the floor');
          for (const e of s.ens) if (!f.ok(e.x, e.y, 11)) o.push(e.kind + ' off the floor');
          for (const i of s.items) if (!f.ok(i.x, i.y, 4)) o.push('item off the floor');
          for (const k of w.blocks)
            if ((w.w < w.w0 && k[0] + k[2] > w.w - 26) || (w.h < w.h0 && k[1] + k[3] > w.h - 26))
              o.push('block past the wall');
          return o;
        }, id);
        bad.push(...r.map((x) => 'level ' + (li + 1) + ' ' + id + ': ' + x));
      }
    }
    assert.deepEqual(bad, []);
  });
  test('10.3 growing stops at a neighbour and links to it, gently', async () => {
    await scene(0, {
      wins: { home: [60, 160, 300, 260], inbox: [400, 160, 360, 290] },
      me: ['home', 60, 60],
      ens: [['popup', 'inbox', 20, 130, { see: -99 }]],
    });
    await setGrip(100);
    await corner('home', 80, 0, 1400);
    assert.deepEqual(await S('[W("home").w,s.doors.length,ens.length,!!run.slam]'), [
      340,
      1,
      1,
      false,
    ]);
  });
  test('10.4 shrinking away breaks the link for good', async () => {
    await scene(0, {
      wins: { home: [60, 160, 300, 260], inbox: [360, 160, 360, 290] },
      me: ['home', 60, 60],
    });
    assert.equal(await S('s.doors.length'), 1);
    await setGrip(100);
    await corner('home', -80, 0, 600);
    assert.deepEqual(await S('[s.doors.length,s.spent.size]'), [0, 1]);
    await setGrip(100);
    await corner('home', 150, 0, 600);
    assert.equal(await S('s.doors.length'), 0);
  });
  test('10.5 squeezing: slow does nothing, fast floors, very fast closes popups', async () => {
    let r = await sq(150);
    assert.deepEqual([r.n, r.downFor, r.squeezed], [2, false, false]);
    r = await sq(700);
    assert.deepEqual([r.n, r.downFor, r.squeezed], [2, true, true]);
    let k = 0;
    for (let i = 0; i < 5 && !k; i++) k = (await sq(1480)).n === 1;
    assert.ok(k, 'never closed a popup');
  });
  test('10.6 squeezing only stuns a dialog, misses people away from the wall, and works once', async () => {
    let r = await sq(1480, 'modal', 330, 2, -300);
    assert.deepEqual([r.n, r.downFor, r.stun], [2, true, true]);
    r = await sq(1480, 'popup', 60);
    assert.deepEqual([r.n, r.downFor, r.squeezed], [2, false, false]);
    await sq(700);
    await b.ev('for(const e of forceQuit.s.ens)e.downFor=0');
    await setGrip(100);
    await corner('inbox', 120, 0, 600);
    await setGrip(100);
    await corner('inbox', -200, 0, 700);
    assert.equal(await S('e.downFor>0'), false, 'squeezed twice');
  });
  test('10.7 bosses and pinned windows ignore both tricks', async () => {
    await b.start(14);
    await b.ev('forceQuit.s.me.safeFor=1e9');
    const w = await S('W("core").w');
    await corner('core', -200, -200, 1400);
    await dbl('core');
    assert.deepEqual(await S('[W("core").w,!!W("core").minimizedFor]'), [w, false]);
  });
  test('10.8 minimizing: 4 seconds, sealed, frozen, 25 grip, once', async () => {
    for (const how of ['double-click', 'Q']) {
      await scene(0, {
        wins: { home: [60, 160, 300, 260], inbox: [360, 160, 360, 290] },
        me: ['home', 250, 130],
        ens: [['popup', 'inbox', 60, 130, { s: 'hot', cooldown: 0 }]],
      });
      await setGrip(100);
      const p = await S('[e.x,e.y]');
      if (how === 'Q') {
        await aim(600, 400);
        await b.kb.press('q');
      } else await dbl('inbox');
      assert.equal(await S('W("inbox").minimizedFor>0'), true, how);
      assert.ok((await S('me.grip')) < 85);
      assert.deepEqual(await S('[s.doors.length,s.spent.size]'), [0, 0]);
      await b.kb.set(['d']);
      await sleep(700);
      await b.kb.clear();
      assert.ok((await S('me.x')) < 350, 'walked in');
      await give('send', 9);
      await atMe(80, 0);
      await sleep(300);
      assert.equal(await S('ens.length'), 1, 'shot through');
      assert.equal(await S('s.st'), 'play');
      const q = await S('[e.x,e.y]');
      near(q[0], p[0], 25);
      await b.ev('forceQuit.s.me.safeFor=1e9');
      await b.until('!(forceQuit.s.wins[1].minimizedFor>0)', 5000);
      await b.frames(3);
      assert.equal(await S('s.doors.length'), 1, 'door not back');
      await setGrip(100);
      await dbl('inbox');
      assert.equal(await S('W("inbox").minimizedFor>0'), false, 'worked twice');
    }
  });
  test('10.9 not the window you are in; leaving it while shut still burns the link', async () => {
    await scene(0, {
      wins: { home: [60, 160, 300, 260], inbox: [360, 160, 360, 290] },
      me: ['home', 100, 130],
    });
    await b.ev('forceQuit.s.me.safeFor=1e9');
    await setGrip(100);
    await dbl('home');
    assert.equal(await S('!!W("home").minimizedFor'), false);
    await sleep(400);
    await dbl('inbox');
    await sleep(400);
    await setGrip(100);
    await drag('home', 0, 290, 900);
    await drag('home', -50, 0, 300);
    await b.until('!(forceQuit.s.wins[1].minimizedFor>0)', 5000);
    await b.frames(3);
    assert.deepEqual(await S('[s.doors.length,s.spent.size]'), [0, 1]);
  });
  test('10.10 index.html matches src/', async () => {
    const { build } = await import('../../build.mjs');
    assert.ok(
      fs
        .readFileSync(new URL('../../index.html', import.meta.url), 'utf8')
        .replace(/\r\n/g, '\n') === build(),
      'run: node build.mjs',
    );
  });
  test('10.11 no page errors', clean);
});
