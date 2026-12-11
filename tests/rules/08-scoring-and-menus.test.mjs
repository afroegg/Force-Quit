import test, { before, after, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { sleep, URL_GAME, TMP } from '../support/browser.mjs';
import { b, setup, boot, near, scene, S, rec, atMe, give, clean } from '../support/scene.mjs';
import { wipe } from '../support/shortcuts.mjs';

before(setup);
after(() => b?.close());

describe('8 Scoring and polish', () => {
  const A = { home: [60, 120, 700, 420] };
  test('8.1 kills multiply by the chain, which ends 2.6 s after the last', async () => {
    await scene(0, {
      wins: A,
      me: ['home', 200, 200],
      ens: [
        ['popup', 'home', 240, 190, { downFor: 9 }],
        ['popup', 'home', 240, 215, { downFor: 9 }],
        ['toast', 'home', 650, 380, { see: -999 }],
      ],
      god: true,
    });
    await give('del');
    await atMe(100, 0);
    assert.deepEqual(await S('[run.chain,run.score,run.best]'), [2, 400 + 800, 2]);
    const t0 = 2.6 - (await S('run.chainTime'));
    const r = await rec('run.chain', 3500, 'run.chain===0');
    near(r.at(-1)[0] - r[0][0] + t0, 2.6, 0.12);
  });
  test('8.2 Esc pauses and resumes', async () => {
    await scene(0, { wins: A, me: ['home', 200, 200] });
    await b.kb.press('Escape');
    assert.equal(await S('s.st'), 'pause');
    const t = await S('run.t');
    await sleep(300);
    assert.equal(await S('run.t'), t);
    await b.kb.press('Escape');
    assert.equal(await S('s.st'), 'play');
    await sleep(150);
    assert.ok((await S('run.t')) > t);
  });
  test('8.3 losing focus pauses, and held keys do not stick', async () => {
    await scene(0, { wins: A, me: ['home', 200, 200] });
    await b.kb.set(['d']);
    await sleep(80);
    const tab = await b.send('Target.createTarget', { url: 'about:blank' });
    await b.send('Emulation.setFocusEmulationEnabled', { enabled: false });
    await sleep(400);
    let how = 'real focus loss';
    if ((await S('s.st')) !== 'pause') {
      how = 'blur event';
      await b.ev(`dispatchEvent(new Event('blur'))`);
    }
    assert.equal(await S('s.st'), 'pause', how);
    await b.send('Target.closeTarget', { targetId: tab.targetId });
    await b.send('Page.bringToFront');
    await b.kb.clear();
    await b.send('Emulation.setFocusEmulationEnabled', { enabled: true });
    await sleep(200);
    await b.press('#dlg [data-r]');
    const x = await S('me.x');
    await sleep(200);
    assert.equal(await S('me.x'), x);
  });
  test('8.4 pause menu: how to play and back, restart, quit', async () => {
    await scene(0, { wins: A });
    await b.kb.press('Escape');
    await b.press('#dlg [data-h]');
    await b.press('#dlg [data-b]');
    assert.equal(await S('s.st'), 'pause');
    await b.press('#dlg [data-r]');
    assert.equal(await S('s.st'), 'play');
    await b.press('#bm');
    await b.press('#dlg [data-p]');
    assert.deepEqual(await S('[s.st,ens.length]'), ['play', 5]);
    await b.kb.press('Escape');
    await b.press('#dlg [data-t]');
    assert.equal(await S('s.st'), 'title');
  });
  test('8.5 M mutes, and it is remembered', async () => {
    await wipe();
    await b.start(0);
    const on = () => b.ev(`document.querySelector('#bs').getAttribute('aria-pressed')`);
    assert.equal(await on(), 'true');
    await b.kb.press('m');
    assert.equal(await on(), 'false');
    await b.nav();
    assert.equal(await on(), 'false');
    await b.press('#bs');
    assert.equal(await on(), 'true');
    await wipe();
  });
  test('8.6 damaged saves do not break the game', async () => {
    const bad = [];
    for (const v of [
      'not json',
      'null',
      '5',
      '"x"',
      '[]',
      '{"best":5}',
      '{"best":null}',
      '{"best":{"0":1}}',
      '{"best":[null,5,"x",{"s":"a","g":"<img src=x onerror=window.__xss=1>"}]}',
      '{"cur":"zzz"}',
      '{"cur":null}',
      '{"cur":"hand"}',
      '{"snd":"x"}',
    ]) {
      await b.ev(`localStorage.setItem('forcequit2',${JSON.stringify(v)})`);
      b.errors.length = 0;
      try {
        await b.nav();
        await b.press('#dlg .go');
        await b.press('#dlg [data-p]');
        if ((await S('s.st')) !== 'play') bad.push(v + ': did not start');
        if (b.errors.length) bad.push(v + ': ' + b.errors[0]);
        if (await b.ev('window.__xss')) bad.push(v + ': ran code');
      } catch (e) {
        bad.push(v + ': ' + e.message);
      }
    }
    b.errors.length = 0;
    await wipe();
    assert.deepEqual(bad, []);
  });
  test('8.7 storage that throws does not break the game', async () => {
    const { identifier } = await b.send('Page.addScriptToEvaluateOnNewDocument', {
      source: `Object.defineProperty(window,'localStorage',{get(){throw new DOMException('blocked','SecurityError')}})`,
    });
    try {
      b.errors.length = 0;
      await b.nav();
      await b.press('#dlg .go');
      await b.press('#dlg [data-p]');
      assert.equal(await S('s.st'), 'play');
      await b.kb.press('m');
      clean();
    } finally {
      await b.send('Page.removeScriptToEvaluateOnNewDocument', { identifier });
      await boot();
    }
  });
  test('8.8 plays in a sandboxed iframe, where storage is blocked', async () => {
    fs.mkdirSync(TMP, { recursive: true });
    const p = path.join(TMP, 'frame.html');
    fs.writeFileSync(
      p,
      `<!doctype html><body style="margin:0"><iframe sandbox="allow-scripts" style="border:0;width:1400px;height:850px" src="${URL_GAME}"></iframe><script>window.forceQuit={s:{}}</script>`,
    );
    const ctx = [],
      sess = [];
    const f = (d) => {
      if (d.method === 'Runtime.executionContextCreated' && !d.sessionId)
        ctx.push(d.params.context);
      if (d.method === 'Target.attachedToTarget' && d.params.targetInfo.type === 'iframe')
        sess.push(d.params.sessionId);
    };
    b.on.add(f);
    b.errors.length = 0;
    try {
      await b.send('Target.setAutoAttach', {
        autoAttach: true,
        waitForDebuggerOnStart: false,
        flatten: true,
      });
      await b.nav(pathToFileURL(p).href);
      await sleep(1500);
      const run = async (x) => {
        if (sess.length) return b.ev(x, sess.at(-1));
        const r = await b.send('Runtime.evaluate', {
          expression: x,
          contextId: ctx.at(-1).id,
          returnByValue: true,
        });
        if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description);
        return r.result.value;
      };
      const pt = (s) =>
        run(
          `(()=>{const r=document.querySelector('${s}').getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]})()`,
        );
      assert.equal(
        await run(`(()=>{try{localStorage;return'open'}catch{return'blocked'}})()`),
        'blocked',
      );
      await b.mouse.click(...(await pt('#dlg .go')));
      await sleep(300);
      await b.mouse.click(...(await pt('#dlg [data-p]')));
      await sleep(300);
      assert.equal(await run('forceQuit.s.st'), 'play');
      const x = await run('forceQuit.s.me.x');
      await b.kb.set(['d']);
      await sleep(200);
      await b.kb.clear();
      assert.ok((await run('forceQuit.s.me.x')) > x + 5, 'keys do not work');
      clean();
    } finally {
      b.on.delete(f);
      await b.send('Target.setAutoAttach', {
        autoAttach: false,
        waitForDebuggerOnStart: false,
        flatten: true,
      });
      await boot();
    }
  });
});
