// Shared helpers: start headless Edge, talk to it over the DevTools protocol, send real input.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const GAME = process.env.FQ_GAME || path.join(here, '..', '..', 'index.html');
export const URL_GAME = pathToFileURL(GAME).href;
export const PORT = +(process.env.FQ_PORT || 9462);
const EDGE =
  process.env.FQ_BROWSER ||
  [
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
  ].find((p) => fs.existsSync(p));
export const TMP = process.env.FQ_TMP || path.join(os.tmpdir(), 'force-quit-tests');
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function launch({ port = PORT, width = 1400, height = 860 } = {}) {
  const prof = path.join(TMP, `prof-${port}-${Date.now()}`);
  fs.mkdirSync(prof, { recursive: true });
  const proc = spawn(
    EDGE,
    [
      '--headless=new',
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${prof}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--mute-audio',
      '--disable-renderer-backgrounding',
      '--disable-background-timer-throttling',
      '--disable-backgrounding-occluded-windows',
      `--window-size=${width},${height}`,
      'about:blank',
    ],
    { stdio: 'ignore' },
  );
  let ws;
  for (let i = 0; i < 80 && !ws; i++) {
    try {
      const l = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      ws = new WebSocket(l.find((x) => x.type === 'page').webSocketDebuggerUrl);
      await new Promise((r, j) => {
        ws.onopen = r;
        ws.onerror = j;
      });
    } catch {
      ws = null;
      await sleep(200);
    }
  }
  if (!ws) throw Error('Edge did not start');
  let n = 0;
  const P = new Map(),
    on = new Set(),
    errors = [],
    requests = [];
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id) {
      const p = P.get(d.id);
      P.delete(d.id);
      if (p) d.error ? p[1](Error(d.error.message)) : p[0](d.result);
    } else {
      if (d.method === 'Runtime.exceptionThrown')
        errors.push(
          d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text,
        );
      if (d.method === 'Network.requestWillBeSent') requests.push(d.params.request.url);
      for (const f of on) f(d);
    }
  };
  const send = (method, params = {}, sessionId) =>
    new Promise((r, j) => {
      const id = ++n;
      P.set(id, [r, j]);
      ws.send(JSON.stringify({ id, method, params, sessionId }));
    });
  const ev = async (x, sessionId) => {
    const expr = typeof x === 'function' ? `(${x})()` : x;
    const r = await send(
      'Runtime.evaluate',
      { expression: expr, returnByValue: true, awaitPromise: true },
      sessionId,
    );
    if (r.exceptionDetails)
      throw Error(
        'page: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text),
      );
    return r.result.value;
  };
  // call(fn,...args): run fn in the page with JSON arguments
  const call = (f, ...a) =>
    ev(`(${f})(${a.map((v) => (v === undefined ? 'undefined' : JSON.stringify(v))).join(',')})`);
  const frames = (k = 2) =>
    ev(`new Promise(r=>{let k=${k};const f=()=>k--?requestAnimationFrame(f):r();f()})`);
  const until = async (x, ms = 3000, what = '') => {
    const t = Date.now();
    for (;;) {
      const v = await ev(x);
      if (v) return v;
      if (Date.now() - t > ms) throw Error('timed out waiting for ' + (what || x));
      await sleep(15);
    }
  };
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Network.enable');
  await send('Network.setCacheDisabled', { cacheDisabled: true });
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  const motion = (v) =>
    send('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-reduced-motion', value: v }],
    });
  await motion('no-preference');
  const size = (w, h, mobile = false) =>
    send('Emulation.setDeviceMetricsOverride', {
      width: w,
      height: h,
      deviceScaleFactor: 1,
      mobile,
    });
  await size(width, height);
  // ---- input
  const held = new Set();
  let px = 0,
    py = 0,
    btn = 0;
  const CODE = {
      ' ': 'Space',
      Escape: 'Escape',
      ArrowUp: 'ArrowUp',
      ArrowDown: 'ArrowDown',
      ArrowLeft: 'ArrowLeft',
      ArrowRight: 'ArrowRight',
    },
    VK = { ' ': 32, Escape: 27, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 };
  const key = (k, type) =>
    send('Input.dispatchKeyEvent', {
      type,
      key: k,
      code: CODE[k] || 'Key' + k.toUpperCase(),
      windowsVirtualKeyCode: VK[k] || k.toUpperCase().charCodeAt(0),
      ...(type === 'keyDown' && k.length === 1 ? { text: k } : {}),
    });
  const kb = {
    down: async (k) => {
      if (!held.has(k)) {
        held.add(k);
        await key(k, 'keyDown');
      }
    },
    up: async (k) => {
      if (held.delete(k)) await key(k, 'keyUp');
    },
    set: async (a) => {
      const want = new Set(a);
      for (const k of [...held]) if (!want.has(k)) await kb.up(k);
      for (const k of want) await kb.down(k);
    },
    press: async (k) => {
      await key(k, 'keyDown');
      await sleep(20);
      await key(k, 'keyUp');
    },
    clear: () => kb.set([]),
  };
  const mouse = {
    move: (x, y) => {
      px = x;
      py = y;
      return send('Input.dispatchMouseEvent', {
        type: 'mouseMoved',
        x,
        y,
        buttons: btn,
        button: btn ? 'left' : 'none',
      });
    },
    down: (b = 'left') => {
      if (b === 'left') btn = 1;
      return send('Input.dispatchMouseEvent', {
        type: 'mousePressed',
        x: px,
        y: py,
        button: b,
        buttons: b === 'right' ? 2 : 1,
        clickCount: 1,
      });
    },
    up: (b = 'left') => {
      if (b === 'left') btn = 0;
      return send('Input.dispatchMouseEvent', {
        type: 'mouseReleased',
        x: px,
        y: py,
        button: b,
        buttons: 0,
        clickCount: 1,
      });
    },
    click: async (x, y, b = 'left', hold = 45) => {
      await mouse.move(x, y);
      await mouse.down(b);
      await sleep(hold);
      await mouse.up(b);
    },
    get pos() {
      return [px, py];
    },
    get isDown() {
      return btn;
    },
  };
  // world -> viewport pixels
  const screen = (x, y) =>
    call(
      (x, y) => {
        const s = forceQuit.s,
          r = document.querySelector('#desk').getBoundingClientRect();
        return [r.left + s.camx + x * s.scale, r.top + s.camy + y * s.scale];
      },
      x,
      y,
    );
  const touch = (type, pts) =>
    send('Input.dispatchTouchEvent', {
      type,
      touchPoints: pts.map(([x, y, id = 0]) => ({ x, y, id, radiusX: 8, radiusY: 8, force: 1 })),
    });
  const nav = async (url = URL_GAME) => {
    await send('Page.navigate', { url });
    await until(`document.readyState==='complete'&&!!window.forceQuit`, 10000, 'game load').catch(
      (e) => {
        throw Error(e.message + ' ' + errors.join('|'));
      },
    );
    await frames(3);
  };
  // press a dialog button with the real mouse
  const press = async (sel) => {
    const p = await call((s) => {
      const b = document.querySelector(s);
      if (!b) return null;
      b.scrollIntoView({ block: 'nearest' });
      const r = b.getBoundingClientRect();
      return [r.left + r.width / 2, r.top + r.height / 2];
    }, sel);
    if (!p) throw Error('no button ' + sel);
    await mouse.click(p[0], p[1]);
    await frames(2);
  };
  const shot = async (f) => {
    fs.mkdirSync(TMP, { recursive: true });
    const p = path.join(TMP, f);
    fs.writeFileSync(p, Buffer.from((await send('Page.captureScreenshot')).data, 'base64'));
    return p;
  };
  const close = async () => {
    try {
      await Promise.race([send('Browser.close'), sleep(2000)]);
    } catch {}
    try {
      ws.close();
    } catch {}
    proc.kill();
    await sleep(400);
    try {
      fs.rmSync(prof, { recursive: true, force: true, maxRetries: 4 });
    } catch {}
  };
  // start a level: opens its message through the hook, then presses the real "Open" button
  const start = async (i) => {
    await kb.clear();
    if (btn) await mouse.up();
    await call((i) => forceQuit.brief(i), i);
    await press('#dlg [data-p]');
    await until(`forceQuit.s.st==='play'`);
  };
  return {
    send,
    ev,
    call,
    frames,
    until,
    on,
    errors,
    requests,
    kb,
    mouse,
    touch,
    screen,
    nav,
    press,
    start,
    shot,
    size,
    motion,
    close,
    port,
  };
}
