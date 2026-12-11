import test, { before, after, describe } from 'node:test';
import assert from 'node:assert/strict';
import { sleep } from '../support/browser.mjs';
import {
  b,
  setup,
  near,
  LEVEL,
  scene,
  S,
  rec,
  speed,
  at,
  aim,
  click,
  atMe,
  give,
  setGrip,
  blind,
  drag,
} from '../support/scene.mjs';

before(setup);
after(() => b?.close());

describe('4 Enemies', () => {
  const A = { home: [40, 120, 1180, 420] },
    ID = { 0: 'inbox', 1: 'cart', 2: 'hr' };
  for (const [k, v] of [
    ['popup', 158],
    ['modal', 78],
    ['spin', 262],
  ])
    test(`4.1 ${k} chases at ${v} px/s`, async () => {
      await scene(LEVEL[k], {
        wins: A,
        me: ['home', 1100, 200],
        ens: [[k, 'home', 500, 200, { s: 'hot', cooldown: 0 }]],
        god: true,
      });
      await sleep(150);
      near(speed(await rec('[e.x,e.y]', 900)), v, v * 0.04);
    });
  test('4.2 notification badges fly at 430 px/s', async () => {
    await scene(0, {
      wins: A,
      me: ['home', 900, 200],
      ens: [['toast', 'home', 500, 200, { s: 'hot', a: 0, cooldown: 0.1 }]],
      god: true,
    });
    await b.until('forceQuit.s.buls.length>0', 3000);
    const r = await rec('s.buls[0]?[s.buls[0].x,s.buls[0].y]:null', 350);
    near(speed(r.filter((x) => x[1])), 430, 12);
  });
  test('4.3 a notification keeps its distance and drops a gun', async () => {
    await scene(0, {
      wins: A,
      me: ['home', 600, 200],
      ens: [
        ['toast', 'home', 540, 200, { s: 'hot', cooldown: 9 }],
        ['popup', 'home', 60, 380, { see: -99 }],
      ],
      god: true,
    });
    const d0 = await S('Math.hypot(e.x-me.x,e.y-me.y)');
    await sleep(800);
    assert.ok((await S('Math.hypot(e.x-me.x,e.y-me.y)')) >= d0 - 3, 'walked into the player');
    await b.call(() => {
      forceQuit.s.ens[0].cooldown = 99;
    });
    await give('send', 9);
    const [x, y] = await S('[e.x,e.y]');
    await aim(x, y);
    await click(x, y);
    await sleep(400);
    assert.equal(await S('ens.length'), 1);
    assert.ok(await S('s.items.some(i=>i.ammo>0)'), 'no gun dropped');
  });
  test('4.4 a dialog takes 3 bullets and ignores melee', async () => {
    const two = (d) =>
      scene(2, {
        wins: A,
        me: ['home', 200, 200],
        ens: [
          ['modal', 'home', 200 + d, 200, { see: -999 }],
          ['popup', 'home', 1000, 380, { see: -99 }],
        ],
        god: true,
      });
    await two(250);
    await give('send', 9);
    for (const left of [2, 1]) {
      await atMe(300, 0);
      await sleep(400);
      assert.equal(await S('e.hp'), left);
    }
    await atMe(300, 0);
    await sleep(400);
    assert.equal(await S('ens.length'), 1);
    for (const k of ['del', 'cut', 'click']) {
      await two(45);
      await give(k);
      await atMe(100, 0);
      assert.deepEqual(await S('[ens.length,e.hp,e.downFor>0]'), [2, 3, false], k);
    }
  });
  test('4.5 a knocked-down dialog is finished with a click', async () => {
    await scene(2, {
      wins: A,
      me: ['home', 200, 200],
      ens: [
        ['modal', 'home', 245, 200, { downFor: 3 }],
        ['popup', 'home', 1000, 380, { see: -99 }],
      ],
      god: true,
    });
    await atMe(100, 0);
    await sleep(900);
    assert.equal(await S('ens.length'), 1);
  });
  const hold = (a, ms) =>
    rec(`(ens.forEach(o=>{if(o.s==='idle'){o.a=o.turnTo=${a}}}),e.s)`, ms, `e.s==='hot'`);
  test('4.6 notices after 0.24 s in a 120 degree cone', async () => {
    for (const off of [0, 0.95, -0.95]) {
      await scene(0, {
        wins: A,
        me: ['home', 600, 200],
        ens: [['popup', 'home', 300, 200, { see: -99 }]],
        god: true,
      });
      await b.call(() => {
        forceQuit.s.ens[0].see = 0;
      });
      const r = await hold(off, 1500);
      assert.equal(r.at(-1)[1], 'hot', 'not noticed at ' + off);
      near(r.at(-1)[0] - r[0][0], 0.24, 0.06, 'seconds');
    }
  });
  test('4.7 does not notice behind it at 300 px, does at 80 px', async () => {
    for (const off of [Math.PI, 1.25, -1.25]) {
      await scene(0, {
        wins: A,
        me: ['home', 600, 200],
        ens: [['popup', 'home', 300, 200, { a: off, turnTo: off }]],
        god: true,
      });
      assert.equal((await hold(off, 900)).at(-1)[1], 'idle', 'noticed at ' + off);
    }
    await scene(0, {
      wins: A,
      me: ['home', 380, 200],
      ens: [['popup', 'home', 300, 200, { a: 3.1, turnTo: 3.1 }]],
      god: true,
    });
    assert.equal((await hold(Math.PI, 900)).at(-1)[1], 'hot');
  });
  test('4.8 does not see through a wall', async () => {
    await scene(0, {
      wins: { home: [60, 200, 300, 200], inbox: [420, 200, 360, 200] },
      me: ['home', 250, 100],
      ens: [['popup', 'inbox', 60, 100, { a: 3.1, turnTo: 3.1 }]],
      god: true,
    });
    assert.equal((await hold(Math.PI, 900)).at(-1)[1], 'idle');
  });
  test('4.9 gunshots wake connected rooms only', async () => {
    for (const joined of [false, true]) {
      await scene(0, {
        wins: {
          home: [60, 200, 300, 200],
          inbox: [joined ? 360 : 420, 200, 360, 200],
          drafts: [900, 90, 290, 230],
        },
        me: ['home', 60, 40],
        ens: [
          ['popup', 'inbox', 330, 180],
          ['popup', 'drafts', 80, 120],
        ],
        god: true,
      });
      await blind();
      await give('send', 9);
      await atMe(0, 100);
      await sleep(120);
      assert.deepEqual(
        await S('ens.map(e=>e.s)'),
        [joined ? 'hot' : 'idle', 'idle'],
        joined ? 'joined' : 'apart',
      );
    }
  });
  for (const [k, w] of [
    ['popup', 0.17],
    ['spin', 0.1],
  ])
    test(`4.10 ${k} shows a wind-up of ${w} s before a hit`, async () => {
      await scene(LEVEL[k], {
        wins: A,
        me: ['home', 600, 200],
        ens: [[k, 'home', 500, 200, { s: 'hot', cooldown: 0 }]],
        god: true,
      });
      const r = await rec('[e.wind,e.el.querySelector(".b").style.transform]', 1500);
      const i = r.findIndex((x) => x[1][0] > 0);
      assert.ok(i > 0, 'never winds up');
      assert.match(
        r
          .slice(i, i + 4)
          .map((x) => x[1][1])
          .join(),
        /scale/,
        'shows nothing',
      );
      near(Math.max(...r.map((x) => x[1][0])), w, 0.02);
    });
  test('4.11 stepping out of the wind-up saves you', async () => {
    await scene(0, {
      wins: A,
      me: ['home', 600, 200],
      ens: [['popup', 'home', 500, 200, { s: 'hot', cooldown: 0 }]],
    });
    const p = rec('0', 3000, 'e.wind>0');
    await p;
    await b.kb.set(['d']);
    await sleep(400);
    const st = await S('s.st');
    await b.kb.clear();
    assert.equal(st, 'play');
  });
  const room = { home: [60, 200, 300, 220], inbox: [500, 180, 360, 290] };
  for (const k of ['popup', 'spin', 'modal'])
    test(`4.12 ${k} follows through a fresh door, and loses the route when they part`, async () => {
      const li = LEVEL[k],
        id = ID[li];
      await scene(li, {
        wins: { home: room.home, [id]: room.inbox },
        me: ['home', 40, 180],
        ens: [[k, id, 300, 60, { s: 'hot' }]],
        god: true,
      });
      let p = await S('[e.x,e.y]');
      await sleep(700);
      let q = await S('[e.x,e.y]');
      assert.ok(Math.hypot(p[0] - q[0], p[1] - q[1]) < 2, 'moved with no route');
      await drag(id, -138, 0, 250);
      assert.equal(await S('s.doors.length'), 1, 'doors');
      await rec('0', 9000, 'e.w.id==="home"&&Math.hypot(e.x-me.x,e.y-me.y)<90');
      assert.ok(
        await S('e.w.id==="home"&&Math.hypot(e.x-me.x,e.y-me.y)<90'),
        'did not come through: ' + (await S('[e.x-e.w.x,e.y-e.w.y,e.w.id]')),
      );
      await b.call((id) => {
        const s = forceQuit.s,
          e = s.ens[0],
          w = s.wins.find((w) => w.id === id);
        e.w = w;
        e.x = w.x + 340;
        e.y = w.y + 30;
      }, id);
      await setGrip(100);
      await drag(id, 160, 0, 900);
      assert.equal(await S('s.doors.length'), 0, 'still joined');
      await sleep(300);
      if ((await S('e.w.id')) === 'home') throw Error('test setup: it got through');
      p = await S('[e.x-e.w.x,e.y-e.w.y]');
      await sleep(900);
      q = await S('[e.x-e.w.x,e.y-e.w.y]');
      assert.ok(Math.hypot(p[0] - q[0], p[1] - q[1]) < 2, 'still walking with no route');
    });
  for (const [n, wins] of [
    ['side by side, 132 px', { home: [60, 200, 300, 220], inbox: [360, 180, 360, 290] }],
    ['side by side, 53 px', { home: [60, 200, 300, 220], inbox: [360, 367, 360, 290] }],
    ['stacked, 60 px', { home: [300, 120, 220, 200], inbox: [460, 346, 360, 290] }],
  ])
    test(`4.13 four chasers do not jam in a door (${n})`, async () => {
      await scene(0, {
        wins,
        me: ['home', 30, 40],
        ens: [0, 1, 2, 3].map((i) => [
          'popup',
          'inbox',
          230 + (i % 3) * 40,
          120 + ((i / 3) | 0) * 60,
          { s: 'hot' },
        ]),
        god: true,
      });
      assert.equal(await S('s.doors.length'), 1);
      await rec('0', 9000, 'ens.every(o=>o.w.id==="home"&&Math.hypot(o.x-me.x,o.y-me.y)<150)');
      assert.deepEqual(
        await S(
          'ens.filter(o=>!(o.w.id==="home"&&Math.hypot(o.x-me.x,o.y-me.y)<150)).map(o=>[o.w.id,o.x-o.w.x|0,o.y-o.w.y|0])',
        ),
        [],
      );
    });
  test('4.14 chasers find their way round the blocks', async () => {
    for (const [li, id, w, h] of [
      [0, 'inbox', 360, 290],
      [1, 'cart', 260, 260],
      [2, 'tax', 300, 250],
      [3, 'd', 220, 200],
    ]) {
      await scene(li, {
        wins: { home: [60, 200, 300, 220], [id]: [360, 180, w, h, 1] },
        me: ['home', 30, 40],
        ens: [['popup', id, w - 25, h - 25, { s: 'hot' }]],
        god: true,
      });
      await rec('0', 8000, 'Math.hypot(e.x-me.x,e.y-me.y)<80');
      assert.ok(
        await S('Math.hypot(e.x-me.x,e.y-me.y)<80'),
        `level ${li + 1}: stuck at ${await S('[e.x-e.w.x|0,e.y-e.w.y|0,e.w.id]')}`,
      );
    }
  });
  test('4.15 idle enemies move or look around, and show where they face', async () => {
    await b.start(0);
    const r = await rec('ens.map(e=>[e.x|0,e.y|0,e.a.toFixed(2)].join())', 5000);
    const a = r[0][1],
      z = r.at(-1)[1];
    assert.ok(a.filter((v, i) => v !== z[i]).length >= 4, 'most enemies did nothing');
    assert.equal(await b.ev(`document.querySelectorAll('.e .nose').length`), 5);
  });
});
