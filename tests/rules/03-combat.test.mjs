import test, { before, after, describe } from 'node:test';
import assert from 'node:assert/strict';
import { sleep } from '../support/browser.mjs';
import { b, setup, near, scene, S, rec, at, aim, click, atMe, give } from '../support/scene.mjs';

before(setup);
after(() => b?.close());

describe('3 Combat', () => {
  const A = { home: [60, 120, 700, 420] };
  const foe = (d, k = 'popup') =>
    scene(0, {
      wins: A,
      me: ['home', 200, 200],
      ens: [
        [k, 'home', 200 + d, 200, { see: -99 }],
        ['toast', 'home', 650, 380, { see: -99 }],
      ],
      god: true,
    });
  for (const [k, hit, miss] of [
    ['click', 44, 66],
    ['del', 62, 84],
    ['cut', 50, 72],
  ])
    test(`3.1 ${k} reaches ${hit} px but not ${miss}`, async () => {
      await foe(miss);
      await give(k);
      await atMe(100, 0);
      assert.equal(await S('ens.length'), 2);
      assert.ok(!(await S('e.downFor>0')), 'hit too far');
      await foe(hit);
      await give(k);
      await atMe(100, 0);
      if (k === 'click') {
        assert.ok(await S('ens.length===2&&e.downFor>0'), 'not knocked down');
        await sleep(330);
        await atMe(100, 0);
        await sleep(900);
        assert.equal(await S('ens.length'), 1, 'second click executes');
      } else assert.equal(await S('ens.length'), 1, 'kills');
    });
  test('3.2 only hits what it points at', async () => {
    await foe(40);
    await give('del');
    await atMe(-100, 0);
    assert.equal(await S('ens.length'), 2);
  });
  for (const [k, cd] of [
    ['del', 0.34],
    ['cut', 0.17],
    ['click', 0.28],
  ])
    test(`3.3 ${k} swings every ${cd} s`, async () => {
      await scene(0, { me: ['home', 300, 200] });
      await give(k);
      const [x, y] = await S('[me.x,me.y]');
      await b.mouse.move(...(await at(x + 100, y)));
      let run = true;
      const spam = (async () => {
        while (run) {
          await b.mouse.down();
          await sleep(16);
          await b.mouse.up();
          await sleep(8);
        }
      })();
      const r = await rec('me.cooldown', 2500);
      run = false;
      await spam;
      const t = [];
      for (let i = 1; i < r.length; i++) if (r[i][1] > r[i - 1][1] + 0.05) t.push(r[i][0]);
      assert.ok(t.length > 4);
      const gap = Math.min(...t.slice(1).map((v, i) => v - t[i]));
      assert.ok(gap >= cd - 0.02, 'faster: ' + gap);
      const mean = (t.at(-1) - t[0]) / (t.length - 1);
      assert.ok(mean < cd + 0.1, 'slower: ' + mean);
    });
  for (const [k, am, pel] of [
    ['send', 9, 1],
    ['spray', 5, 8],
    ['auto', 28, 1],
  ])
    test(`3.4 ${k}: ${am} shots of ${pel}`, async () => {
      const lv = { send: 1, spray: 1, auto: 2 }[k];
      await scene(lv, { wins: A, items: [[k, 'home', 110, 200]], me: ['home', 100, 200] });
      await b.kb.press('e');
      await b.frames(2);
      assert.deepEqual(await S('[me.weapon,me.ammo,s.items.length]'), [k, am, 0]);
      const [x, y] = await S('[me.x,me.y]');
      await aim(x + 400, y);
      if (k === 'auto') {
        await b.mouse.down();
        await sleep(3400);
        await b.mouse.up();
        assert.equal(await S('me.ammo'), 0);
      } else {
        await b.mouse.down();
        const r = await rec('s.buls.length', 120);
        await b.mouse.up();
        assert.equal(Math.max(...r.map((v) => v[1])), pel);
        let shots = 1;
        for (let i = 0; i < am + 2 && (await S('me.ammo')); i++) {
          await sleep(k === 'spray' ? 680 : 260);
          await click(x + 400, y);
          shots++;
        }
        assert.equal(await S('me.ammo'), 0);
        assert.equal(shots, am);
      }
      await sleep(900);
      await b.mouse.move(...(await at(x + 400, y)));
      await b.mouse.down();
      const r = await rec('s.buls.length', 150);
      await b.mouse.up();
      assert.equal(Math.max(...r.map((v) => v[1])), 0, 'an empty gun fires');
    });
  test('3.5 Autofill fires while held, about every 0.075 s', async () => {
    await scene(2, { wins: A, items: [['auto', 'home', 110, 200]], me: ['home', 100, 200] });
    await b.kb.press('e');
    const [x, y] = await S('[me.x,me.y]');
    await aim(x + 400, y);
    await b.mouse.down();
    const r = await rec('me.ammo', 1200);
    await b.mouse.up();
    const used = r.filter((v, i) => i && v[1] < r[i - 1][1]);
    const g = (used.at(-1)[0] - used[0][0]) / (used.length - 1);
    near(g, 0.083, 0.015, 'seconds per shot');
  });
  test('3.6 Spray is short range', async () => {
    await scene(1, {
      wins: { home: [20, 60, 1200, 500] },
      items: [['spray', 'home', 110, 200]],
      me: ['home', 100, 200],
    });
    await b.kb.press('e');
    const [x, y] = await S('[me.x,me.y]');
    await aim(x + 800, y);
    await b.mouse.down();
    const r = await rec('Math.max(0,...s.buls.map(v=>v.x-me.x))', 900);
    await b.mouse.up();
    const far = Math.max(...r.map((v) => v[1]));
    assert.ok(far > 180 && far < 460, 'range ' + far);
  });
  test('3.7 a gun kills a popup; a melee swing shows a dashed box', async () => {
    await foe(300);
    await give('send', 3);
    await atMe(200, 0);
    await sleep(600);
    assert.equal(await S('ens.length'), 1);
    await give('del');
    const [x, y] = await S('[me.x,me.y]');
    await aim(x + 100, y);
    const p = rec(
      `document.querySelectorAll('.mq').length&&getComputedStyle(document.querySelector('.mq')).borderTopStyle`,
      300,
    );
    await b.mouse.down();
    const seen = await p;
    await b.mouse.up();
    assert.ok(seen.some((r) => r[1] === 'dashed'));
  });
  for (const how of ['right click', 'E'])
    test(`3.8 ${how} picks up within 44 px, else throws; the throw knocks down`, async () => {
      const use = async () => {
        if (how === 'E') await b.kb.press('e');
        else {
          await b.mouse.down('right');
          await b.mouse.up('right');
        }
        await b.frames(2);
      };
      await scene(0, {
        wins: A,
        items: [['del', 'home', 250, 200]],
        me: ['home', 200, 200],
        ens: [['popup', 'home', 420, 200, { see: -99 }]],
        god: true,
      });
      const [x, y] = await S('[me.x,me.y]');
      await aim(x + 300, y);
      await use();
      assert.equal(await S('me.weapon'), 'click', 'picked up from 50 px');
      await b.call(() => {
        forceQuit.s.items[0].x -= 8;
      });
      await use();
      assert.equal(await S('me.weapon'), 'del');
      await use();
      assert.equal(await S('me.weapon'), 'click');
      await sleep(700);
      assert.ok(await S('e.downFor>0'), 'thrown weapon did not knock down');
      assert.equal(await S('s.items.length'), 1, 'a thrown Delete stays');
    });
  test('3.9 an empty gun disappears after it is thrown, a loaded one stays', async () => {
    for (const am of [0, 3]) {
      await scene(0, { wins: A, me: ['home', 200, 200] });
      await give('send', am);
      const [x, y] = await S('[me.x,me.y]');
      await aim(x + 300, y);
      await b.kb.press('e');
      await sleep(900);
      assert.equal(await S('s.items.length'), am ? 1 : 0, `with ${am} shots`);
    }
  });
  test('3.10 bullets stop at walls and blocks, and pass through doors', async () => {
    const far = async (d) => {
      const [x, y] = await S('[me.x,me.y]');
      await aim(x + d, y);
      const p = rec('Math.max(0,...s.buls.map(v=>v.x))', 900);
      await b.mouse.down();
      await sleep(40);
      await b.mouse.up();
      return Math.max(...(await p).map((v) => v[1]));
    };
    await scene(0, {
      wins: { home: [60, 200, 300, 200], inbox: [420, 200, 360, 200] },
      me: ['home', 200, 100],
    });
    await give('send', 9);
    let f = await far(300);
    assert.ok(f > 300 && f <= 361, 'wall: ' + f);
    await scene(0, {
      wins: { home: [60, 200, 300, 200], inbox: [360, 200, 360, 290] },
      me: ['home', 200, 100],
    });
    await give('send', 9);
    f = await far(80);
    assert.ok(f > 680, 'door: ' + f);
    await scene(0, { wins: { inbox: [360, 200, 360, 290, 1] }, me: ['inbox', 60, 135] });
    await give('send', 9);
    f = await far(200);
    assert.ok(f > 440 && f <= 492, 'block: ' + f);
  });
  test('3.11 a click on an enemy over a title bar, or on a doorway, attacks', async () => {
    await scene(0, {
      wins: A,
      me: ['home', 300, 40],
      ens: [
        ['popup', 'home', 300, 14, { see: -99 }],
        ['toast', 'home', 600, 350, { see: -99 }],
      ],
      god: true,
    });
    const p = await S('[W("home").x,W("home").y]');
    const [x, y] = await at(p[0] + 300, p[1] - 4);
    await b.mouse.move(x, y);
    await b.frames(1);
    await b.mouse.down();
    await b.frames(3);
    assert.ok(await S('me.cooldown>0||e.downFor>0'), 'did not attack the enemy');
    await b.mouse.move(x + 80, y);
    await sleep(100);
    await b.mouse.up();
    assert.deepEqual(await S('[W("home").x,W("home").y]'), p, 'dragged instead');
    await scene(0, {
      wins: { home: [300, 120, 220, 200], inbox: [260, 346, 360, 290] },
      me: ['home', 110, 150],
    });
    const d = await S('(d=>[(d.x0+d.x1)/2,(d.y0+d.y1)/2])(s.doors[0])'),
      q = await S('W("inbox").y');
    await b.mouse.move(...(await at(...d)));
    await b.frames(1);
    await b.mouse.down();
    await b.frames(3);
    assert.ok(await S('me.cooldown>0'), 'did not attack at the doorway');
    await b.mouse.up();
    assert.equal(await S('W("inbox").y'), q);
  });
  test('3.12 a very quick click still attacks', async () => {
    await scene(0, { wins: A, me: ['home', 300, 200] });
    let n = 0;
    for (let i = 0; i < 10; i++) {
      await b.call(() => {
        forceQuit.s.me.cooldown = 0;
      });
      const [x, y] = await S('[me.x,me.y]');
      await b.mouse.move(...(await at(x + 90, y)));
      b.mouse.down();
      await b.mouse.up();
      await b.frames(2);
      if (await S('me.cooldown>.05')) n++;
    }
    assert.equal(n, 10);
  });
  for (const how of ['click', 'R'])
    test(`3.13 death shows "Not responding" and ${how} restarts in under a second`, async () => {
      await scene(0, {
        wins: A,
        me: ['home', 200, 200],
        ens: [['popup', 'home', 240, 200, { s: 'hot', cooldown: 0 }]],
      });
      await b.until(`forceQuit.s.st==='dead'`, 3000);
      assert.match(await b.ev(`document.querySelector('#dead').innerText`), /Not responding/i);
      assert.equal(
        await b.ev(`getComputedStyle(document.querySelector('#dead')).display`),
        'block',
      );
      await b.ev(
        `window.__t0=0;window.__t1=0;for(const t of ['pointerdown','keydown'])addEventListener(t,()=>{window.__t0=window.__t0||performance.now();const f=()=>forceQuit.s.st==='play'?window.__t1=performance.now():requestAnimationFrame(f);f()},{capture:true,once:true})`,
      );
      if (how === 'R') await b.kb.press('r');
      else await b.mouse.click(700, 400);
      await sleep(200);
      const ms = await b.ev(`window.__t1-window.__t0`);
      assert.equal(await S('s.st'), 'play');
      assert.ok(ms >= 0 && ms < 1000, ms + ' ms');
      const x = await S('me.x');
      await b.kb.set(['d']);
      await sleep(150);
      await b.kb.clear();
      assert.ok((await S('me.x')) > x + 10, 'cannot move');
      assert.equal(await S('ens.length'), 5);
    });
  test('3.14 one bullet kills the player', async () => {
    await scene(0, {
      wins: A,
      me: ['home', 200, 200],
      ens: [['toast', 'home', 420, 200, { s: 'hot', a: Math.PI, cooldown: 0.1 }]],
    });
    await b.until(`forceQuit.s.st==='dead'`, 4000);
  });
});
