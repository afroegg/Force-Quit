import test, { before, after, describe } from 'node:test';
import assert from 'node:assert/strict';
import { sleep } from '../support/browser.mjs';
import { b, setup, boot, near, scene, S, at, aim, click, give, drag } from '../support/scene.mjs';
import { save, wipe, toExit } from '../support/shortcuts.mjs';

before(setup);
after(() => b?.close());

describe('9 Phone', () => {
  before(async () => {
    await wipe();
    await b.size(390, 780, true);
    await b.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await boot();
  });
  after(async () => {
    await b.send('Emulation.setTouchEmulationEnabled', { enabled: false });
    await b.size(1400, 860);
    await boot();
  });
  const tap = async (x, y) => {
    await b.touch('touchStart', [[x, y]]);
    await sleep(60);
    await b.touch('touchEnd', []);
    await sleep(120);
  };
  const tapOn = async (s) => {
    const p = await b.call((s) => {
      const e = document.querySelector(s);
      e.scrollIntoView({ block: 'nearest' });
      const r = e.getBoundingClientRect();
      return [r.left + r.width / 2, r.top + r.height / 2];
    }, s);
    await tap(...p);
  };
  const begin = async (li = 0, o = {}) => {
    await scene(li, o);
    await tap(100, 640);
    await b.frames(40);
  };
  test('9.1 the title and message work by tapping', async () => {
    await tapOn('#dlg .go');
    await tapOn('#dlg [data-p]');
    assert.equal(await S('s.st'), 'play');
  });
  test('9.2 the left half moves', async () => {
    await begin(0, { wins: { home: [300, 120, 700, 420] }, me: ['home', 350, 200] });
    const x = await S('me.x');
    await b.touch('touchStart', [[80, 600]]);
    await b.touch('touchMove', [[160, 600]]);
    await sleep(400);
    await b.touch('touchEnd', []);
    assert.ok((await S('me.x')) > x + 60);
    const z = await S('me.x');
    await sleep(200);
    assert.equal(await S('me.x'), z, 'does not stop');
  });
  test('9.3 the right half aims and attacks, while the left moves', async () => {
    await begin(0, { wins: { home: [300, 120, 700, 420] }, me: ['home', 350, 200] });
    await give('send', 9);
    const y = await S('me.y');
    await b.touch('touchStart', [[80, 600, 1]]);
    await b.touch('touchStart', [
      [80, 600, 1],
      [300, 600, 2],
    ]);
    await b.touch('touchMove', [
      [80, 660, 1],
      [220, 600, 2],
    ]);
    await sleep(450);
    const [a, am, y2] = await S('[me.a,me.ammo,me.y]');
    await b.touch('touchEnd', []);
    near(Math.abs(a), Math.PI, 0.2, 'aim');
    assert.ok(am < 9, 'did not fire');
    assert.ok(y2 > y + 40, 'did not move');
  });
  test('9.4 title bars drag directly', async () => {
    await begin(0, {
      wins: { home: [300, 200, 220, 200], inbox: [300, 480, 220, 100] },
      me: ['home', 100, 100],
    });
    const [x, y] = await at(...(await S('[W("inbox").x+110,W("inbox").y-13]'))),
      p = await S('W("inbox").x');
    assert.ok(y < 700 && x > 70 && x < 390, 'not on screen ' + [x, y]);
    await b.touch('touchStart', [[x, y]]);
    for (let i = 1; i <= 8; i++) {
      await b.touch('touchMove', [[x - i * 8, y]]);
      await b.frames(1);
    }
    await sleep(150);
    const q = await S('W("inbox").x');
    await b.touch('touchEnd', []);
    near(q - p, -64 / (await S('s.scale')), 8);
  });
  test('9.5 one button picks up and throws', async () => {
    await begin(0, {
      wins: { home: [300, 120, 700, 420] },
      items: [['del', 'home', 360, 200]],
      me: ['home', 350, 200],
    });
    assert.equal(await b.ev(`getComputedStyle(document.querySelector('#tbtn')).display`), 'block');
    await tapOn('#tbtn');
    assert.equal(await S('me.weapon'), 'del');
    await tapOn('#tbtn');
    assert.equal(await S('me.weapon'), 'click');
  });
  test('9.6 move with one thumb and press the button with the other', async () => {
    await begin(0, {
      wins: { home: [300, 120, 700, 420] },
      items: [['del', 'home', 360, 200]],
      me: ['home', 350, 200],
    });
    const p = await b.ev(
      `(()=>{const r=document.querySelector('#tbtn').getBoundingClientRect();return[r.left+20,r.top+20]})()`,
    );
    await b.touch('touchStart', [[80, 600, 1]]);
    await b.touch('touchMove', [[82, 615, 1]]);
    await b.touch('touchStart', [
      [82, 615, 1],
      [...p, 2],
    ]);
    await sleep(80);
    await b.touch('touchEnd', [[82, 615, 1]]);
    await sleep(60);
    await b.touch('touchEnd', []);
    assert.equal(await S('me.weapon'), 'del');
  });
  test('9.7 a tap restarts after death; the camera follows', async () => {
    await begin(0, {
      wins: { home: [60, 120, 900, 420] },
      me: ['home', 700, 200],
      ens: [['popup', 'home', 760, 200, { s: 'hot', cooldown: 1.5 }]],
    });
    const [x, y] = await at(...(await S('[me.x,me.y]')));
    assert.ok(x > 40 && x < 350 && y > 40 && y < 690, 'player off screen ' + [x, y]);
    await b.until(`forceQuit.s.st==='dead'`, 5000);
    await tap(200, 300);
    assert.equal(await S('s.st'), 'play');
  });
  const view = [390, 780],
    innerX = (k) => view[0] * k,
    innerY = (k) => view[1] * k;
  const report = async () => {
    await scene(14, {
      wins: { core: [60, 120, 700, 500] },
      me: ['core', 200, 250],
      ens: [['popup', 'core', 240, 250, { downFor: 99 }]],
    });
    await b.frames(40);
    await give('auto', 42);
    const p = await at(...(await S('[e.x,e.y]')));
    await b.touch('touchStart', [[innerX(0.64), innerY(0.6), 1]]);
    await b.touch('touchMove', [[innerX(0.64) + 60, innerY(0.6), 1]]);
    await b.until(`forceQuit.s.st==='clear'`, 3000, 'clear');
    await b.touch('touchEnd', []);
    await b.call(() => {
      const r = forceQuit.s.run;
      r.score = 1234567;
      r.best = 18;
      r.slams = 12;
    });
    await toExit(0);
    await b.until(`document.querySelector('#dlg .sc')`, 3000, 'report');
  };
  const DIALOGS = [
    [
      'title, new',
      async () => {
        await b.ev('localStorage.clear()');
        await b.nav();
      },
    ],
    [
      'title, all open',
      async () => {
        await save({ best: Array(15).fill({ s: 1, g: 'A+' }) });
        await b.nav();
      },
    ],
    ['how to play', () => b.ev(`document.querySelector('[data-h]').click()`)],
    ...[...Array(16).keys()].map((i) => [
      `message ${i + 1}`,
      () => b.call((i) => forceQuit.brief(i), i),
    ]),
    [
      'the letter',
      async () => {
        await save({ best: Array(15).fill({ s: 1, g: 'A+' }) });
        await b.nav();
        await b.ev(`document.querySelector('[data-w]').click()`);
      },
    ],
    [
      'pause',
      async () => {
        await b.call(() => {
          forceQuit.brief(1);
          forceQuit.play();
        });
        await b.kb.press('Escape');
      },
    ],
    ['report', report],
    ['ending', () => b.ev(`document.querySelector('[data-e]').click()`)],
    ['ending, do not save', () => b.ev(`document.querySelector('[data-f="0"]').click()`)],
    [
      'ending, cancel',
      async () => {
        await report();
        await b.ev(`document.querySelector('[data-e]').click()`);
        await b.ev(`document.querySelector('[data-f="1"]').click()`);
      },
    ],
  ];
  for (const [w, h] of [
    [390, 780],
    [390, 600],
    [780, 390],
  ])
    test(`9.8 every dialog fits ${w} x ${h}`, async () => {
      await b.size(w, h, true);
      view[0] = w;
      view[1] = h;
      const bad = [];
      for (const [n, open] of DIALOGS) {
        try {
          await open();
        } catch (e) {
          bad.push(n + ': could not open: ' + e.message);
          continue;
        }
        await b.frames(4);
        await b.ev('document.fonts.ready.then(()=>0)');
        const r =
          await b.ev(`(()=>{const d=document.querySelector('#dlg'),out=[],W=innerWidth;if(!d.classList.contains('on'))return['not shown'];d.scrollTop=0;const box=d.querySelector('.box').getBoundingClientRect();if(box.top<-.5)out.push('top cut off');if(d.scrollWidth>d.clientWidth+1)out.push('scrolls sideways');
        for(const e of d.querySelectorAll('*')){if(e.closest('svg'))continue;const c=e.getBoundingClientRect();if((c.right>W+1||c.left<-1)&&e.tagName!=='H1')out.push(e.tagName+' off the side '+e.textContent.slice(0,20));/* the slanted title sticks out of its own box on purpose; the box check above still applies */if(e.scrollWidth>e.clientWidth+1&&e.clientWidth&&!e.querySelector('h1')&&getComputedStyle(e).display!=='inline')out.push('overflow '+e.tagName+' '+e.textContent.slice(0,20)+' '+e.scrollWidth+'>'+e.clientWidth)}
        for(const e of d.querySelectorAll('button')){const c=e.getBoundingClientRect(),t=document.createRange();t.selectNodeContents(e);for(const q of t.getClientRects())if(q.right>c.right+1||q.left<c.left-1){out.push('text wider than button '+e.textContent);break}}
        for(const e of d.querySelectorAll('button')){e.scrollIntoView({block:'nearest'});const c=e.getBoundingClientRect(),hit=document.elementFromPoint(c.left+c.width/2,c.top+c.height/2);if(!e.contains(hit))out.push('cannot reach '+e.textContent);if(c.height<40)out.push('small button '+e.textContent)}
        const bar=document.querySelector('#bar');if(bar.scrollWidth>W+1)out.push('HUD too wide');for(const e of bar.querySelectorAll('button,.cell')){if(getComputedStyle(e).display==='none')continue;const c=e.getBoundingClientRect();if(c.right>W+1)out.push('HUD cut off '+e.textContent);if(e.scrollWidth>e.clientWidth+1)out.push('HUD overflow '+e.textContent)}
        return out})()`);
        bad.push(...r.map((x) => n + ': ' + x));
      }
      await b.size(390, 780, true);
      await wipe();
      assert.deepEqual(bad, []);
    });
  test('9.9 the HUD, tips and death notice fit 390 px in play', async () => {
    const bad = [];
    await begin(0, {
      me: ['home', 350, 200],
      ens: [['popup', 'home', 300, 200, { see: -99 }]],
      items: [['send', 'home', 355, 200]],
      god: true,
    });
    await b.call(() => {
      const s = forceQuit.s;
      s.items[0].kind = 'auto';
      s.items[0].ammo = 42;
      s.run.chain = 17;
      s.run.chainTime = 99;
      s.run.score = 1234567;
    });
    await tapOn('#tbtn');
    await b.frames(3);
    bad.push(
      ...(await b.ev(
        `[...document.querySelectorAll('#bar button,#bar .cell,#tip,#tbtn')].filter(e=>getComputedStyle(e).display!=='none').flatMap(e=>{const c=e.getBoundingClientRect(),o=[];if(c.right>391||c.left<-1)o.push((e.id||e.tagName)+' off screen');if(e.scrollWidth>e.clientWidth+1)o.push((e.id||e.tagName)+' text cut off: '+e.textContent);return o})`,
      )),
    );
    await scene(0, {
      me: ['home', 350, 200],
      ens: [['popup', 'home', 370, 200, { s: 'hot', cooldown: 0 }]],
    });
    await b.until(`forceQuit.s.st==='dead'`, 3000);
    bad.push(
      ...(await b.ev(
        `(()=>{const c=document.querySelector('#dead').getBoundingClientRect();return c.left<0||c.right>391||c.top<0?['dead notice off screen']:[]})()`,
      )),
    );
    assert.deepEqual(bad, []);
  });
});
