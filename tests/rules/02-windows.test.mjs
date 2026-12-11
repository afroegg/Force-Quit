import test, { before, after, describe } from 'node:test';
import assert from 'node:assert/strict';
import { sleep } from '../support/browser.mjs';
import {
  b,
  setup,
  near,
  scene,
  S,
  rec,
  speed,
  at,
  setGrip,
  drag,
  walkTo,
  watch,
  unwatch,
  clean,
} from '../support/scene.mjs';
import { corner } from '../support/shortcuts.mjs';

before(setup);
after(() => b?.close());

describe('2 Movable rooms', () => {
  const two = (o = {}) =>
    scene(0, { wins: { home: [100, 200, 220, 200], inbox: [500, 180, 360, 290] }, ...o });
  test('2.1 dragging a title bar moves the window and what is in it', async () => {
    await two();
    const p = await S('[W("home").x,W("home").y,me.x,me.y]');
    await drag('home', 80, 60);
    const q = await S('[W("home").x,W("home").y,me.x,me.y]');
    near(q[0] - p[0], 80, 2);
    near(q[1] - p[1], 60, 2);
    near(q[2] - p[2], 80, 2);
    near(q[3] - p[3], 60, 2);
  });
  test('2.2 top speed is 1500 px/s', async () => {
    await two();
    await setGrip(100);
    const [x, y] = await at(...(await S('[W("inbox").x+180,W("inbox").y-13]')));
    await b.mouse.move(x, y);
    await b.frames(2);
    await b.mouse.down();
    await b.frames(2);
    await b.mouse.move(x, y + 270);
    const r = await rec('W("inbox").y', 400);
    await b.mouse.up();
    let top = 0;
    for (let i = 3; i < r.length; i++) {
      const dt = r[i][0] - r[i - 3][0];
      if (dt) top = Math.max(top, (r[i][1] - r[i - 3][1]) / dt);
    }
    assert.ok(top <= 1530 && top > 1300, 'top ' + top);
  });
  test('2.3 Space grabs the window under the pointer', async () => {
    await two();
    const [x, y] = await at(...(await S('[W("inbox").x+200,W("inbox").y+150]')));
    await b.mouse.move(x, y);
    await b.frames(2);
    const p = await S('W("inbox").x');
    await b.kb.down(' ');
    await b.mouse.move(x + 60, y);
    await sleep(300);
    await b.kb.up(' ');
    near((await S('W("inbox").x')) - p, 60 / (await S('s.scale')), 3);
    const q = await S('W("inbox").x');
    await b.mouse.move(x + 200, y);
    await sleep(150);
    assert.equal(await S('W("inbox").x'), q, 'released');
  });
  for (const [gap, snap] of [
    [12, true],
    [18, false],
  ])
    test(`2.4 a ${gap} px gap ${snap ? 'snaps shut' : 'stays open'}`, async () => {
      await two();
      await drag('inbox', -(500 - 320 - gap), 0, 200);
      const g = await S('W("inbox").x-W("home").x-W("home").w');
      near(g, snap ? 0 : gap, snap ? 0.01 : 1.5);
    });
  for (const [ov, door] of [
    [51, false],
    [53, true],
  ])
    test(`2.5 windows touching along ${ov} px ${door ? 'share' : 'do not share'} a door`, async () => {
      await two();
      const n = await b.call((ov) => {
        const f = forceQuit,
          w = f.s.wins.find((w) => w.id === 'inbox'),
          h = f.s.wins.find((w) => w.id === 'home');
        f.moveWin(w, w.x, h.y + h.h - ov);
        f.moveWin(w, h.x + h.w, w.y);
        return [w.x - h.x - h.w, h.y + h.h - w.y, f.s.doors.length];
      }, ov);
      near(n[0], 0, 0.01, 'touching');
      near(n[1], ov, 0.6);
      assert.equal(n[2], door ? 1 : 0);
    });
  test('2.6 a door is centred and at most 132 px wide', async () => {
    await two();
    await drag('inbox', -176, 0, 250);
    let d = await S('s.doors.map(d=>[d.y0,d.y1,+d.vertical])');
    assert.equal(d.length, 1);
    near(d[0][1] - d[0][0], 132, 0.01);
    const o = await S(
      '(Math.max(W("home").y,W("inbox").y)+Math.min(W("home").y+W("home").h,W("inbox").y+W("inbox").h))/2',
    );
    near((d[0][0] + d[0][1]) / 2, o, 0.01, 'centre');
    await drag('inbox', 0, 120, 250);
    d = await S('s.doors.map(d=>[d.y0,d.y1])');
    assert.equal(d.length, 1);
    assert.ok(d[0][1] - d[0][0] < 132);
  });
  test('2.7 a vertical door cuts through the lower title bar', async () => {
    await scene(0, { wins: { home: [300, 80, 220, 200], inbox: [260, 400, 360, 290] } });
    await drag('inbox', 0, -92, 250);
    const d = await S(
      's.doors.map(d=>[+d.vertical,d.y0,d.y1,W("inbox").y,W("home").y+W("home").h])',
    );
    assert.equal(d.length, 1);
    assert.equal(d[0][0], 1);
    assert.ok(d[0][1] <= d[0][4] && d[0][2] >= d[0][3]);
    assert.ok(
      await walkTo(...(await S('[W("inbox").x+180,W("inbox").y+120]'))),
      'could not walk through',
    );
    assert.equal(await S('me.w.id'), 'inbox');
  });
  test('2.8 chain three windows and walk through all of them', async () => {
    await scene(0, {
      wins: {
        home: [60, 200, 210, 190],
        inbox: [420, 200, 300, 200],
        drafts: [900, 200, 290, 200],
      },
    });
    await drag('inbox', -148, 0, 250);
    await drag('drafts', -326, 0, 250);
    assert.equal(await S('s.doors.length'), 2);
    for (const id of ['inbox', 'drafts', 'inbox', 'home']) {
      assert.ok(
        await walkTo(...(await S(`[W("${id}").x+100,W("${id}").y+100]`))),
        'stuck on the way to ' + id,
      );
      assert.equal(await S('me.w.id'), id);
    }
  });
  test('2.9 pulled apart while standing in the doorway, 24 times', async () => {
    const bad = [];
    for (const v of [0, 1])
      for (let i = 0; i < 12; i++) {
        await scene(0, {
          wins: v
            ? { home: [300, 120, 220, 200], inbox: [260, 346, 360, 290] }
            : { home: [100, 200, 220, 200], inbox: [320, 180, 360, 290] },
          me: ['home', 100, 100],
        });
        await watch();
        const [dx, dy] = await S('(d=>[(d.x0+d.x1)/2,(d.y0+d.y1)/2])(s.doors[0])');
        assert.ok(await walkTo(dx, dy), 'reach the door');
        const j = v
          ? [((i % 3) - 1) * 30, ((i % 4) - 1.5) * 5]
          : [((i % 4) - 1.5) * 5, ((i % 3) - 1) * 30];
        await b.kb.set(
          v ? (j[0] < 0 ? ['a'] : j[0] > 0 ? ['d'] : []) : j[1] < 0 ? ['w'] : j[1] > 0 ? ['s'] : [],
        );
        await sleep(i % 3 === 1 ? 0 : 110);
        await b.kb.clear();
        await setGrip(100);
        const who = i % 2 ? 'inbox' : 'home',
          [ddx, ddy] = v
            ? [60 * (i % 4 < 2 ? 1 : -1), who === 'inbox' ? 70 : -60]
            : [who === 'inbox' ? 120 : -80, i % 4 < 2 ? 40 : -40];
        await drag(who, ddx, ddy, 1400, { frac: v ? 0.06 + 0.03 * (i % 3) : 0.12 + 0.1 * (i % 3) });
        const r = await unwatch();
        bad.push(...r.bad.map((t) => `try ${i} v${v}: ${t}`));
        if (await S('s.doors.length')) bad.push(`try ${i} v${v}: not pulled apart`);
        const p = await S('[me.x,me.y]');
        let moved = 0;
        for (const k of ['a', 'd', 'w', 's']) {
          await b.kb.set([k]);
          await sleep(90);
          await b.kb.clear();
          const q = await S('[me.x,me.y]');
          moved = Math.max(moved, Math.hypot(p[0] - q[0], p[1] - q[1]));
        }
        if (moved < 5) bad.push(`try ${i}: cannot move`);
      }
    assert.deepEqual(bad, []);
  });
  test('2.10 corner assist: a near miss slides into the doorway', async () => {
    for (const off of [-9, 9]) {
      await scene(0, {
        wins: { home: [100, 160, 220, 240], inbox: [320, 200, 300, 90] },
        me: ['home', 180, 90],
      });
      await b.call((off) => {
        const s = forceQuit.s,
          d = s.doors[0];
        s.me.x = s.wins[0].x + 150;
        s.me.y = off < 0 ? d.y0 + 13 + off : d.y1 - 13 + off;
      }, off);
      await b.kb.set(['d']);
      await sleep(700);
      await b.kb.clear();
      assert.equal(await S('me.w.id'), 'inbox', 'missed by ' + off);
    }
  });
  test('2.11 a pinned window is striped and does not move', async () => {
    await b.start(2);
    const p = await S('[W("sheet").x,W("sheet").y]');
    await drag('sheet', -80, -40);
    assert.deepEqual(await S('[W("sheet").x,W("sheet").y]'), p);
    await b.mouse.move(...(await at(p[0] + 250, p[1] + 20)));
    await b.kb.down(' ');
    await b.mouse.move(400, 600);
    await sleep(150);
    await b.kb.up(' ');
    assert.deepEqual(await S('[W("sheet").x,W("sheet").y]'), p);
    assert.match(
      await b.ev(`getComputedStyle(document.querySelector('.pin .tb')).backgroundImage`),
      /repeating-linear/,
    );
  });
  for (let li = 0; li < 15; li++)
    test(`2.12 level ${li + 1}: 40 random fast drags keep every rule`, async () => {
      await b.start(li);
      await watch();
      let drags = 0,
        bad = [],
        frames = 0;
      for (let i = 0; i < 40; i++) {
        if (!['play', 'clear'].includes(await S('s.st'))) {
          const r = await unwatch();
          bad.push(...r.bad);
          frames += r.frames;
          if ((await S('s.st')) === 'dead') await b.kb.press('r');
          else await b.start(li);
          await watch();
        }
        const calm = () =>
          b.ev(
            `(()=>{const s=forceQuit.s;s.me.grip=100;s.me.safeFor=1e9;for(const e of s.ens)if(e.kind!=='sys'&&e.kind!=='av'){e.downFor=99;e.hp=3}})()`,
          );
        await calm();
        const w = await S(
          '(w=>({id:w.id,x:w.x+12+Math.random()*(w.w-24),y:w.y-13}))(s.wins[Math.random()*s.wins.length|0])',
        );
        await b.mouse.move(...(await at(w.x, w.y)));
        await b.frames(1);
        const sp = i % 4 === 3;
        if (!sp) await b.mouse.down();
        drags++;
        await b.kb.set([...(sp ? [' '] : []), 'wasd'[(Math.random() * 4) | 0]]);
        for (let k = 0; k < 5; k++) {
          await b.mouse.move(10 + Math.random() * 1380, 10 + Math.random() * 780);
          await sleep(30 + Math.random() * 130);
          await calm();
        }
        await b.mouse.up();
        await b.kb.clear();
      }
      const r = await unwatch();
      bad.push(...r.bad);
      assert.deepEqual(bad, [], `${drags} drags, ${frames + r.frames} frames`);
      clean();
    });
});
