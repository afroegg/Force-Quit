// Shortcuts that more than one set of rule tests needs.
import { b, boot, S, at } from './scene.mjs';

export const save = (o) =>
  b.ev(`localStorage.setItem('forcequit2',${JSON.stringify(JSON.stringify(o))})`);

export const wipe = async () => {
  await b.ev('localStorage.clear()');
  await boot();
};

export const BEST = (n) => Array(n).fill({ s: 1, g: 'C' });

export const toExit = (d) =>
  b.ev(
    `(()=>{const s=forceQuit.s;s.me.x=s.exit.w.x+s.exit.w.w/2-${d};s.me.y=s.exit.w.y+s.exit.w.h/2})()`,
  );

export const corner = async (id, dx, dy, v = 300, o) => {
  const [x, y] = await at(
      ...(await S(`[W('${id}').x+W('${id}').w-9,W('${id}').y+W('${id}').h-9]`)),
    ),
    sc = await S('s.scale');
  await b.mouse.move(x, y);
  await b.frames(1);
  await b.mouse.down();
  const l = Math.hypot(dx, dy);
  let d = 0,
    t = performance.now();
  while (d < l) {
    await b.frames(1);
    const n = performance.now();
    d = Math.min(l, d + v * Math.min(0.034, (n - t) / 1e3));
    t = n;
    await b.mouse.move(x + (dx / l) * d * sc, y + (dy / l) * d * sc);
  }
  await b.frames(5);
  if (o !== 'hold') {
    await b.mouse.up();
    await b.frames(2);
  }
};

export const dbl = async (id) => {
  const p = await at(...(await S(`[W('${id}').x+60,W('${id}').y-13]`)));
  await b.mouse.click(...p, 'left', 20);
  await b.mouse.click(...p, 'left', 20);
  await b.frames(3);
};
