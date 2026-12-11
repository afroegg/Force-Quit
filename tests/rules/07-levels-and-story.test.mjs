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
  atMe,
  give,
  setGrip,
  drag,
  walkTo,
} from '../support/scene.mjs';
import { save, wipe, BEST, toExit, corner, dbl } from '../support/shortcuts.mjs';

before(setup);
after(() => b?.close());

describe('7 Levels and story', () => {
  const A = { home: [60, 120, 700, 420] };
  test('7.1 the level check in the game agrees', async () => {
    assert.deepEqual(await b.ev('forceQuit.checkLevels()'), []);
  });
  test('7.2 the tips appear one at a time and go away when done', async () => {
    await boot();
    await b.start(0);
    await b.frames(3);
    const tip = () => b.ev(`document.querySelector('#tip').textContent`);
    const seen = [await tip()];
    await b.kb.set(['d']);
    await sleep(150);
    await b.kb.clear();
    await sleep(60);
    seen.push(await tip());
    await walkTo(...(await S('[s.items[0].x,s.items[0].y]')));
    await b.kb.press('e');
    await sleep(60);
    seen.push(await tip());
    await drag('home', 0, -120, 200);
    await sleep(60);
    seen.push(await tip());
    assert.match(seen[0], /Move/);
    assert.match(seen[1], /Delete/);
    assert.match(seen[2], /title bar/);
    assert.equal(new Set(seen).size, 4, seen.join(' | '));
  });
  test('7.3 finishing a level through the UI: exit, report, saved grade, next message', async () => {
    await wipe();
    await b.press('#dlg [data-l="0"]');
    await b.press('#dlg [data-p]');
    assert.equal(await S('s.st'), 'play');
    await b.call(() => {
      const s = forceQuit.s;
      for (const e of s.ens.splice(1)) e.el.remove();
      const e = s.ens[0];
      e.w = s.me.w;
      s.me.x = s.me.w.x + 30;
      s.me.y = s.me.w.y + 30;
      e.x = s.me.x + 40;
      e.y = s.me.y;
      e.see = -99;
      e.downFor = 2;
    });
    await give('del');
    await b.frames(2);
    await atMe(100, 0);
    assert.equal(await S('s.st'), 'clear');
    assert.ok(await b.ev(`!!document.querySelector('.exit')`));
    await walkTo(...(await S('[W("home").x+105,W("home").y+95]')), 2500);
    await b.until(`document.querySelector('#dlg .sc')`, 2000, 'report');
    const g = await b.ev(`document.querySelector('.gr').textContent`);
    assert.match(g, /^(A\+|[ABCD])$/);
    assert.equal(await b.ev(`JSON.parse(localStorage.forcequit2).best[0].g`), g);
    await b.press('#dlg .go');
    assert.match(await b.ev(`document.querySelector('#dlg').innerText`), /Front Desk/);
    assert.equal(await S('s.li'), 1);
  });
  test('7.4 the best grade is kept when a later run is worse', async () => {
    await save({ best: [{ s: 999999, g: 'A+' }], cur: 'arrow', snd: true });
    await boot();
    await scene(0, { me: ['home', 100, 100], ens: [['popup', 'home', 140, 100, { downFor: 2 }]] });
    await give('del');
    await atMe(100, 0);
    assert.equal(await S('s.st'), 'clear');
    await toExit(60);
    await b.kb.set(['d']);
    await b.until(`document.querySelector('#dlg .sc')`, 3000);
    await b.kb.clear();
    assert.deepEqual(await b.ev(`JSON.parse(localStorage.forcequit2).best[0]`), {
      s: 999999,
      g: 'A+',
    });
    await wipe();
  });
  test('7.5 levels and cursors unlock one at a time', async () => {
    for (const n of [0, 1, 4]) {
      await save({ best: BEST(n) });
      await b.nav();
      assert.equal(
        await b.ev(`document.querySelectorAll('.lv button:enabled').length`),
        n + 1,
        'levels after ' + n,
      );
      await b.press('#dlg [data-l="0"]');
      assert.equal(
        await b.ev(`document.querySelectorAll('.cu:not(:disabled)').length`),
        n + 1,
        'cursors after ' + n,
      );
    }
    await wipe();
  });
  test('7.6 cursor effects: Caret, Crosshair, Busy', async () => {
    const use = async (c) => {
      await save({ best: BEST(5), cur: c });
      await boot();
    };
    await use('caret');
    await scene(0, {
      wins: A,
      me: ['home', 200, 200],
      ens: [
        ['popup', 'home', 240, 200, { see: -99 }],
        ['toast', 'home', 650, 380, { see: -99 }],
      ],
      god: true,
    });
    await atMe(100, 0);
    assert.equal(await S('ens.length'), 1, 'caret');
    await use('cross');
    await scene(1, { wins: A, items: [['spray', 'home', 110, 200]], me: ['home', 100, 200] });
    const c = await S('[me.weapon,me.ammo,s.items[0].ammo]');
    assert.equal(c[0], 'send');
    assert.ok(c[1] >= 13 && c[1] <= 14, 'ammo ' + c[1]);
    assert.ok(c[2] >= 7 && c[2] <= 8, 'spray ' + c[2]);
    await use('busy');
    await scene(0, {
      wins: A,
      me: ['home', 200, 200],
      ens: [['popup', 'home', 240, 200, { s: 'hot', cooldown: 0 }]],
    });
    await rec('0', 3000, 'me.shield===false');
    assert.equal(await S('s.st'), 'play', 'first hit');
    await b.until(`forceQuit.s.st==='dead'`, 4000, 'the second hit to kill');
    await wipe();
  });
  const boss = () =>
    scene(14, {
      wins: { core: [60, 120, 700, 500] },
      me: ['core', 200, 250],
      ens: [['sys', 'core', 350, 250, { s: 'hot', cooldown: 9999 }]],
      god: true,
    });
  test('7.7 the boss: bullet 1, melee 1, throw 2', async () => {
    await boss();
    assert.equal(await S('e.hp'), 24);
    await give('send', 9);
    await atMe(150, 0);
    await sleep(400);
    assert.equal(await S('e.hp'), 23, 'bullet');
    await give('del');
    await b.call(() => {
      const s = forceQuit.s;
      s.me.x = s.ens[0].x - 70;
    });
    await atMe(60, 0);
    assert.equal(await S('e.hp'), 22, 'melee');
    await b.call(() => {
      const s = forceQuit.s;
      s.me.x = s.ens[0].x - 150;
    });
    const [x, y] = await S('[me.x,me.y]');
    await aim(x + 140, y);
    await b.kb.press('e');
    await sleep(600);
    assert.equal(await S('e.hp'), 20, 'throw');
  });
  test('7.8 knocked-down enemies stay down about 4.5 s', async () => {
    await scene(0, {
      wins: A,
      me: ['home', 200, 200],
      ens: [
        ['popup', 'home', 240, 200, { see: -99 }],
        ['toast', 'home', 650, 380, { see: -99 }],
      ],
      god: true,
    });
    await atMe(100, 0);
    near(await S('e.downFor'), 4.4, 0.3);
  });
  test('7.8b F executes: slow, deadly to both, and it pays', async () => {
    await scene(0, {
      wins: A,
      me: ['home', 200, 200],
      ens: [
        ['popup', 'home', 240, 200, { downFor: 4, downTotal: 4 }],
        ['toast', 'home', 650, 380, { see: -99 }],
      ],
      god: true,
    });
    await b.kb.press('f');
    await sleep(250);
    assert.equal(await S('ens.length'), 2, 'too fast');
    assert.ok(await S('!!me.execution'));
    await sleep(800);
    assert.equal(await S('ens.length'), 1);
    assert.ok(await S('run.used.has("execute")'));
    await scene(0, {
      wins: A,
      me: ['home', 200, 200],
      ens: [
        ['popup', 'home', 240, 200, { downFor: 4, downTotal: 4 }],
        ['popup', 'home', 170, 200, { s: 'hot', cooldown: 0 }],
      ],
    });
    await b.kb.press('f');
    await b.until("forceQuit.s.st==='dead'", 1500, 'death while executing');
  });
  test('7.8c G switches the animation off', async () => {
    await scene(0, {
      wins: A,
      me: ['home', 200, 200],
      ens: [
        ['popup', 'home', 240, 200, { downFor: 4 }],
        ['toast', 'home', 650, 380, { see: -99 }],
      ],
      god: true,
    });
    await b.kb.press('g');
    await b.kb.press('f');
    await sleep(120);
    assert.equal(await S('ens.length'), 1);
    await wipe();
  });
  test('7.8d a captcha blocks from the front, not from behind', async () => {
    for (const [ang, n] of [
      [Math.PI, 2],
      [0, 1],
    ]) {
      await scene(5, {
        wins: A,
        me: ['home', 200, 200],
        ens: [
          ['capt', 'home', 340, 200, { see: -99 }],
          ['toast', 'home', 650, 380, { see: -99 }],
        ],
        god: true,
      });
      await b.call((a) => {
        const e = forceQuit.s.ens[0];
        e.a = e.turnTo = a;
      }, ang);
      await give('send', 3);
      await atMe(200, 0);
      await sleep(250);
      assert.equal(await S('ens.length'), n, 'facing ' + ang);
    }
  });
  test('7.8h a thrown weapon floors a captcha from the front', async () => {
    await scene(5, {
      wins: A,
      me: ['home', 200, 200],
      ens: [
        ['capt', 'home', 300, 200, { see: -99 }],
        ['toast', 'home', 650, 380, { see: -99 }],
      ],
      god: true,
    });
    await b.call(() => {
      const e = forceQuit.s.ens[0];
      e.a = e.turnTo = Math.PI;
    });
    await give('del');
    const [x, y] = await S('[me.x,me.y]');
    await aim(x + 200, y);
    await b.kb.press('e');
    await sleep(400);
    assert.ok(await S('e.downFor>0'));
  });
  test('7.8e chain mail splits when shot, not when executed', async () => {
    for (const ex of [false, true]) {
      await scene(4, {
        wins: A,
        me: ['home', 200, 200],
        ens: [
          ['fork', 'home', 245, 200, { see: -99, downFor: ex ? 4 : 0 }],
          ['toast', 'home', 650, 380, { see: -99 }],
        ],
        god: true,
      });
      if (ex) {
        await b.kb.press('f');
        await sleep(1000);
      } else {
        await give('del');
        await atMe(100, 0);
        await sleep(100);
      }
      assert.equal(await S('ens.filter(e=>e.kind==="popup").length'), ex ? 0 : 2);
    }
  });
  test('7.8f the tutorial: every stage loads and can be skipped through', async () => {
    await wipe();
    await b.press('#dlg .go');
    assert.match(await b.ev("document.querySelector('#dlg').innerText"), /Tutorial/);
    await b.press('#dlg [data-p]');
    for (let i = 0; i < 11; i++) {
      assert.equal(await S('s.stage'), i);
      assert.match(
        await b.ev("document.querySelector('#tip').textContent"),
        new RegExp(i + 1 + '/11'),
      );
      await b.kb.press('Escape');
      await b.press('#dlg [data-k]');
    }
    assert.equal(await S('s.st'), 'result');
    await b.press('#dlg .go');
    assert.equal(await S('s.li'), 0);
    await wipe();
  });
  test('7.8g the tutorial played for real: door, close, execute, slam, jiggle', async () => {
    const go = async (n) => {
        await b.start(15);
        await b.call((n) => {
          forceQuit.setStage(n);
          forceQuit.play();
        }, n);
        await b.frames(3);
      },
      next = (n) => b.until('forceQuit.s.stage===' + n, 3500, 'stage ' + n);
    await go(0);
    await walkTo(780, 380, 4000);
    await next(1);
    await b.call(() => {
      const s = forceQuit.s;
      s.me.x = s.ens[0].x - 45;
      s.me.y = s.ens[0].y;
    });
    await give('del');
    await atMe(100, 0);
    await next(2);
    await b.call(() => {
      const s = forceQuit.s;
      s.me.x = s.ens[0].x - 45;
      s.me.y = s.ens[0].y;
    });
    await give('del');
    await atMe(100, 0);
    await sleep(1300);
    assert.equal(await S('s.stage'), 2, 'advanced without an execution');
    await b.call(() => {
      const s = forceQuit.s;
      s.me.x = s.ens[0].x - 45;
      s.me.y = s.ens[0].y;
    });
    await atMe(100, 0);
    await b.kb.press('f');
    await next(3);
    let good = false;
    for (let i = 0; i < 8 && !good; i++) {
      await go(5);
      await setGrip(100);
      await drag('b', -310, 0, 1450);
      good = await S('run.slams===1&&ens.filter(e=>e.downFor>0).length===2');
    }
    assert.ok(good, 'the slam lesson does not show a close, a fall and a stun');
    await go(6);
    const [x, y] = await at(...(await S('[W("b").x+180,W("b").y-13]')));
    await b.mouse.move(x, y);
    await b.frames(2);
    await b.mouse.down();
    for (let i = 0; i < 8; i++) {
      await b.mouse.move(x + (i % 2 ? -34 : 34), y);
      await sleep(70);
    }
    await b.mouse.up();
    assert.ok(await S('run.jiggled'));
    assert.deepEqual(await S('ens.map(e=>e.downFor>0)'), [true, true]);
    await go(7);
    await drag('b', 150, 0, 500);
    assert.equal(await S('s.spent.size'), 1);
    let sq = false;
    for (let i = 0; i < 8 && !sq; i++) {
      await go(8);
      await corner('b', -220, 0, 1450);
      sq = await S('!!run.squeezed&&ens.length===1');
    }
    assert.ok(sq, 'the squeeze lesson closes no popup');
    await go(9);
    await dbl('b');
    assert.ok(await S('run.minimized'));
  });
  test('7.8j cheats: unlock, god mode, toggles, nothing saved, gone on reload', async () => {
    await wipe();
    const type = async (t) => {
        for (const c of t) await b.kb.press(c);
        await b.frames(2);
      },
      on = () => b.ev("document.querySelectorAll('.lv button:enabled').length");
    await type('unlock');
    assert.equal(await on(), 15);
    await b.press('#ch-all');
    assert.equal(await on(), 1);
    await b.press('#ch-all');
    assert.equal(await on(), 15);
    await scene(0, {
      wins: A,
      me: ['home', 200, 200],
      ens: [
        ['popup', 'home', 240, 200, { s: 'hot', cooldown: 0 }],
        ['toast', 'home', 650, 380, { see: -99 }],
      ],
    });
    await type('sudo');
    await sleep(1200);
    assert.equal(await S('s.st'), 'play', 'died in god mode');
    await scene(2, {
      wins: A,
      me: ['home', 200, 200],
      ens: [
        ['modal', 'home', 245, 200, { see: -99 }],
        ['popup', 'home', 900, 380, { see: -99 }],
      ],
    });
    await atMe(100, 0);
    assert.equal(await S('ens.length'), 1, 'dialog not one-shot');
    await scene(14, {
      wins: { core: [60, 120, 700, 500] },
      me: ['core', 200, 250],
      ens: [
        ['sys', 'core', 350, 250, { s: 'hot', cooldown: 9999 }],
        ['popup', 'core', 650, 450, { see: -99 }],
      ],
    });
    await give('send', 3);
    await atMe(150, 0);
    await sleep(400);
    assert.equal(await S('ens.length'), 1, 'boss not one-shot');
    await b.call(() => {
      const s = forceQuit.s;
      s.me.x = s.ens[0].x - 40;
      s.me.y = s.ens[0].y;
    });
    await atMe(100, 0);
    await sleep(200);
    await toExit(60);
    await b.kb.set(['d']);
    await b.until("document.querySelector('#dlg .sc')", 4000, 'report');
    await b.kb.clear();
    assert.ok(!/"s":/.test(await b.ev("localStorage.forcequit2||''")), 'a cheated grade was saved');
    await boot();
    assert.equal(await on(), 1);
    await scene(0, {
      wins: A,
      me: ['home', 200, 200],
      ens: [['popup', 'home', 240, 200, { s: 'hot', cooldown: 0 }]],
    });
    await b.until("forceQuit.s.st==='dead'", 3000, 'god mode outlived the reload');
    await wipe();
  });
  test('7.9 the boss calls exactly 3 spinners at half health, once', async () => {
    await boss();
    await b.call(() => {
      forceQuit.s.ens[0].hp = 13;
    });
    await give('send', 9);
    await atMe(150, 0);
    await sleep(400);
    assert.deepEqual(await S('ens.map(e=>e.kind)'), ['sys', 'spin', 'spin', 'spin']);
    await b.call(() => {
      const s = forceQuit.s;
      for (const e of s.ens.splice(1)) e.el.remove();
    });
    await atMe(150, 0);
    await sleep(400);
    assert.equal(await S('ens.length'), 1);
  });
  test('7.10 the boss fires spreads and rings', async () => {
    await boss();
    await b.call(() => {
      forceQuit.s.ens[0].cooldown = 0.1;
    });
    const r = await rec('s.buls.length', 5000),
      jumps = r
        .slice(1)
        .map((v, i) => v[1] - r[i][1])
        .filter((v) => v > 0);
    assert.ok(
      jumps.some((v) => v >= 2 && v <= 3),
      'no spread ' + jumps,
    );
    assert.ok(
      jumps.some((v) => v >= 10),
      'no ring ' + jumps,
    );
  });
  test('7.12 levels only ever get harder, and loading one applies it', async () => {
    const h = await b.ev('[...Array(15).keys()].map(i=>forceQuit.hardness(i))');
    for (let i = 1; i < 15; i++) {
      assert.ok(h[i].v > h[i - 1].v && h[i].bul > h[i - 1].bul);
      assert.ok(
        h[i].react < h[i - 1].react && h[i].wind < h[i - 1].wind && h[i].fire < h[i - 1].fire,
      );
    }
    const v = [];
    for (const li of [0, 14]) {
      await scene(li, {
        wins: li ? { core: [60, 120, 900, 500] } : { home: [60, 120, 900, 500] },
        me: [li ? 'core' : 'home', 800, 200],
        ens: [['popup', li ? 'core' : 'home', 100, 200, { s: 'hot' }]],
        god: true,
      });
      await b.call((i) => forceQuit.setHardness(forceQuit.hardness(i)), li);
      v.push(speed(await rec('[e.x,e.y]', 600)));
    }
    near(v[0], 133, 8);
    near(v[1], 163, 8);
  });
  test('7.13 the letter grows by one line per cleared level', async () => {
    for (const n of [0, 1, 7, 15]) {
      await save({ best: BEST(n) });
      await b.nav();
      if (!n) {
        assert.equal(await b.ev("!!document.querySelector('[data-w]')"), false);
        continue;
      }
      await b.press('#dlg [data-w]');
      assert.equal(await b.ev("document.querySelectorAll('.page p').length"), n);
      await b.press('#dlg [data-b]');
    }
    await wipe();
  });
  test('7.11 the ending has two different outcomes', async () => {
    const texts = [];
    for (const k of [0, 1]) {
      await save({ best: BEST(14) });
      await boot();
      await scene(14, {
        wins: { core: [60, 120, 700, 500] },
        me: ['core', 200, 250],
        ens: [['popup', 'core', 240, 250, { downFor: 2 }]],
      });
      await give('del');
      await atMe(100, 0);
      await toExit(60);
      await b.kb.set(['d']);
      await b.until(`document.querySelector('#dlg .sc')`, 3000, 'report');
      await b.kb.clear();
      await b.press('[data-e]');
      assert.match(
        await b.ev(`document.querySelector('#dlg').innerText`),
        /Saturday I was going to say it/,
      );
      await b.press(`[data-f="${k}"]`);
      texts.push(await b.ev(`document.querySelector('#dlg .in').innerText`));
    }
    assert.notEqual(texts[0], texts[1]);
    await wipe();
  });
});
