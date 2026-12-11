import test, { before, after, describe } from 'node:test';
import assert from 'node:assert/strict';
import { sleep } from '../support/browser.mjs';
import { b, setup, boot, scene, S, rec, aim, give } from '../support/scene.mjs';

before(setup);
after(() => b?.close());

describe('6 Look and feel', () => {
  const A = { home: [60, 120, 700, 420] };
  test('6.1 a kill freezes the game about 45 ms, flies points and marks the window', async () => {
    await scene(0, {
      wins: { home: [60, 120, 210, 190] },
      me: ['home', 60, 90],
      ens: [
        ['popup', 'home', 100, 90, { see: -99 }],
        ['toast', 'home', 190, 20, { see: -99 }],
      ],
      god: true,
    });
    await give('del');
    const px = () =>
      b.ev(
        `(()=>{const c=document.querySelector('.fl canvas'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i])n++;return n})()`,
      );
    const n0 = await px();
    const [x, y] = await S('[me.x,me.y]');
    await aim(x + 100, y);
    const p = rec(
      '[performance.now(),ens.length,document.querySelector(".fly")?.textContent]',
      400,
    );
    await b.mouse.down();
    const r = await p;
    await b.mouse.up();
    let z = 0;
    for (let i = 1; i < r.length; i++)
      if (r[i][0] === r[i - 1][0]) z += r[i][1][0] - r[i - 1][1][0];
    assert.ok(z >= 25 && z <= 110, 'frozen ' + z + ' ms');
    assert.ok(
      r.some((v) => /^\+\d/.test(v[1][2] || '')),
      'no points',
    );
    assert.ok((await px()) > n0 + 200, 'no mark');
  });
  const shaken = async () => {
    await scene(0, { wins: A, me: ['home', 200, 200] });
    await give('send', 9);
    const [x, y] = await S('[me.x,me.y]');
    await aim(x + 200, y);
    await sleep(900);
    const p = rec(
      `[document.querySelector('#world').style.transform,document.querySelector('#wall').style.transform]`,
      600,
    );
    await b.mouse.down();
    const r = await p;
    await b.mouse.up();
    return r;
  };
  test('6.2 reduced motion: no shake, no pulse, no animation', async () => {
    await b.motion('reduce');
    await boot();
    try {
      const r = await shaken();
      assert.equal(new Set(r.map((v) => v[1][1])).size, 1, 'wallpaper moves');
      const t = r.map((v) => v[1][0].match(/-?[\d.]+/g).map(Number));
      assert.ok(Math.max(...t.map((v) => Math.abs(v[0] - t[0][0]))) < 0.6, 'shake');
      assert.equal(
        await b.ev(`document.getAnimations().filter(a=>a.playState==='running').length`),
        0,
      );
    } finally {
      await b.motion('no-preference');
      await boot();
    }
  });
  test('6.3 with motion allowed the world does shake', async () => {
    assert.ok(new Set((await shaken()).map((v) => v[1][0])).size > 3);
  });
  test('6.4 each level has its own desk colour', async () => {
    const c = new Set();
    for (let i = 0; i < 15; i++) {
      await b.start(i);
      c.add(await b.ev(`getComputedStyle(document.querySelector('#desk')).backgroundColor`));
    }
    assert.equal(c.size, 15);
  });
});
