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
  watch,
  unwatch,
} from '../support/scene.mjs';

before(setup);
after(() => b?.close());

describe('1 Foundation', () => {
  test('1.1 moves at 248 px/s, also diagonally', async () => {
    await scene(0, { me: ['home', 100, 100] });
    await b.kb.set(['d']);
    await sleep(150);
    near(speed(await rec('[me.x,me.y]', 900)), 248, 6, 'straight');
    await b.kb.clear();
    await scene(0, { me: ['home', 100, 60] });
    await b.kb.set(['d', 's']);
    await sleep(150);
    near(speed(await rec('[me.x,me.y]', 700)), 248, 6, 'diagonal');
    await b.kb.clear();
  });
  test('1.2 slides along a wall', async () => {
    await scene(0, { me: ['home', 100, 40] });
    await b.kb.set(['d', 'w']);
    await sleep(500);
    const r = await rec('[me.x,me.y]', 500);
    await b.kb.clear();
    near(speed(r), 248 / Math.SQRT2, 8, 'slide');
    near(r.at(-1)[1][1], 133, 5, 'against the wall, y');
  });
  test('1.3 never leaves the window', async () => {
    await scene(0, { wins: { home: [300, 200, 210, 190] }, me: ['home', 100, 100] });
    await watch();
    for (let i = 0; i < 60; i++) {
      await b.kb.set([
        ['w', 'a', 's', 'd'][(Math.random() * 4) | 0],
        ['w', 'a', 's', 'd'][(Math.random() * 4) | 0],
      ]);
      await sleep(90);
    }
    await b.kb.clear();
    assert.deepEqual((await unwatch()).bad, []);
  });
  test('1.4 points at the mouse', async () => {
    await scene(0, { me: ['home', 300, 200] });
    for (const [dx, dy] of [
      [200, 0],
      [0, 150],
      [-150, -80],
    ]) {
      const [x, y] = await S('[me.x,me.y]');
      await aim(x + dx, y + dy);
      near(await S('me.a'), Math.atan2(dy, dx), 0.03);
    }
  });
  test('1.5 a long frame is capped at 34 ms', async () => {
    await scene(0, { me: ['home', 100, 100] });
    await b.kb.set(['d']);
    await sleep(100);
    const j = await b.ev(
      `new Promise(r=>requestAnimationFrame(()=>{const x=forceQuit.s.me.x,t=performance.now();while(performance.now()-t<400);requestAnimationFrame(()=>requestAnimationFrame(()=>r(forceQuit.s.me.x-x)))}))`,
    );
    await b.kb.clear();
    assert.ok(j <= 248 * 0.034 * 3 + 1, 'jumped ' + j);
  });
  test('1.6 no images, and nothing loaded from outside but the font', async () => {
    await boot();
    const ext = b.requests.filter((u) => !u.startsWith('file:') && !u.startsWith('data:'));
    assert.ok(
      ext.every((u) => /^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(u)),
      ext.join(),
    );
    assert.equal(await b.ev(`document.images.length`), 0);
  });
});
