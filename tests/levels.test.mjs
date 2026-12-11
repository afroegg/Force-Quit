// Static level check (prompt 7). Reads the LV table out of index.html; no browser, no game code.
// run: node --test tests/levels.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { GAME } from './support/browser.mjs';
const src = fs.readFileSync(GAME, 'utf8');
function grab(name) {
  // the literal after "const name=" up to its matching bracket
  const m = src.match(new RegExp(`(?:const |let |,|\\n)\\s*${name}\\s*=\\s*(?=[\\[{])`));
  assert.ok(m, `no ${name} in index.html`);
  let i = m.index + m[0].length,
    s = i,
    d = 0,
    q = null;
  for (; i < src.length; i++) {
    const c = src[i];
    if (q) {
      if (c === '\\') i++;
      else if (c === q) q = null;
      continue;
    }
    if ('\'"`'.includes(c)) q = c;
    else if ('[{('.includes(c)) d++;
    else if (']})'.includes(c) && !--d) break;
  }
  return JSON.parse(
    JSON.stringify(
      vm.runInNewContext('(' + src.slice(s, i + 1) + ')', { W: 1280, H: 760, TB: 26 }),
    ),
  );
}
const LV = grab('LEVELS'),
  EN = grab('ENEMIES'),
  WP = grab('WEAPONS');
const TB = 26,
  W = 1280,
  H = 760,
  R = 13;
const SPEC = [
  ['Inbox', 4, 5],
  ['Storefront', 6, 7],
  ['Payroll', 6, 10],
  ['Gallery', 10, 13],
  ['Newsletter', 6, 14],
  ['Captcha', 7, 15],
  ['Incognito', 9, 16],
  ['Downloads', 8, 18],
  ['Calendar', 12, 20],
  ['Quarantine', 7, 13],
  ['Group chat', 7, 21],
  ['Terms', 7, 22],
  ['Backup', 10, 23],
  ['Us', 8, 27],
  ['System', 6, 14],
];
test('fifteen levels in order', () =>
  assert.deepEqual(
    LV.map((l) => l.name),
    SPEC.map((s) => s[0]),
  ));
LV.forEach((L, i) =>
  test(`level ${i + 1} ${L.name}`, async (t) => {
    const wins = L.windows.map(([id, title, x, y, w, h, floor, fl = '', bk = []]) => ({
        id,
        title,
        x,
        y,
        w,
        h,
        fl,
        bk,
      })),
      by = Object.fromEntries(wins.map((w) => [w.id, w]));
    await t.test('window and enemy counts', () => {
      assert.equal(wins.length, SPEC[i][1], 'windows');
      assert.equal(L.enemies.length, SPEC[i][2], 'enemies');
    });
    await t.test('window ids are unique', () => assert.equal(Object.keys(by).length, wins.length));
    await t.test('windows with title bars are inside 1280x760', () => {
      for (const w of wins)
        assert.ok(w.x >= 0 && w.y - TB >= 0 && w.x + w.w <= W && w.y + w.h <= H, w.id);
    });
    await t.test('no windows overlap, title bars included', () => {
      for (let a = 0; a < wins.length; a++)
        for (let b = a + 1; b < wins.length; b++) {
          const p = wins[a],
            q = wins[b];
          assert.ok(
            p.x + p.w <= q.x || q.x + q.w <= p.x || p.y + p.h <= q.y - TB || q.y + q.h <= p.y - TB,
            `${p.id} / ${q.id}`,
          );
        }
    });
    await t.test('blocks are inside their windows', () => {
      for (const w of wins)
        for (const b of w.bk)
          assert.ok(b[0] >= 0 && b[1] >= 0 && b[0] + b[2] <= w.w && b[1] + b[3] <= w.h, w.id);
    });
    // circle vs wall and block; enemies use their own drawn radius
    const clear = (k, id, x, y, r) => {
      const w = by[id];
      assert.ok(w, `${k}: no window ${id}`);
      assert.ok(
        x >= r && y >= r && x <= w.w - r && y <= w.h - r,
        `${k} in ${id} at ${x},${y} is in a wall (radius ${r})`,
      );
      for (const b of w.bk) {
        const dx = Math.max(b[0] - x, 0, x - b[0] - b[2]),
          dy = Math.max(b[1] - y, 0, y - b[1] - b[3]);
        assert.ok(
          Math.hypot(dx, dy) >= r,
          `${k} in ${id} at ${x},${y} is in a block (radius ${r})`,
        );
      }
    };
    await t.test('no enemy starts in a wall or block', () => {
      for (const [k, w, x, y] of L.enemies) {
        assert.ok(EN[k], k);
        clear(k, w, x, y, EN[k].radius);
      }
    });
    await t.test('no item starts in a wall or block, and each can be picked up', () => {
      for (const [k, w, x, y] of L.items) {
        assert.ok(WP[k], k);
        clear(k, w, x, y, R);
      }
    });
    await t.test('the player start is clear', () =>
      clear('player', wins[0].id, wins[0].w * 0.4, wins[0].h * 0.5, R),
    );
  }),
);
test('special contents', () => {
  assert.deepEqual(
    [...new Set(LV[0].enemies.map((e) => e[0]))].sort(),
    ['popup', 'toast'],
    'level 1 has only popups and notifications',
  );
  assert.ok(
    LV[1].enemies.some((e) => e[0] === 'spin') && LV[1].items.some((e) => e[0] === 'spray'),
    'level 2 adds spinners and Spray',
  );
  assert.ok(
    !LV[1].enemies.some((e) => e[0] === 'modal') && LV[2].enemies.some((e) => e[0] === 'modal'),
    'level 3 adds dialogs',
  );
  assert.ok(
    LV[2].windows.some((w) => w[7]?.includes('p')),
    'level 3 has a pinned room',
  );
  assert.ok(
    !LV.slice(0, 3).some((l) => l.windows.some((w) => w[7]?.includes('a'))) &&
      LV[3].windows.some((w) => w[7]?.includes('a')),
    'moving windows start at level 4',
  );
  assert.equal(LV[14].enemies.filter((e) => e[0] === 'sys').length, 1, 'one boss');
});
test('tuning numbers', () => {
  assert.equal(EN.sys.hp, 24);
  assert.equal(EN.modal.hp, 3);
  assert.deepEqual([EN.popup.speed, EN.modal.speed, EN.spin.speed], [158, 78, 262]);
  assert.deepEqual([WP.click.reach, WP.del.reach, WP.cut.reach], [44, 62, 50]);
  assert.deepEqual([WP.del.cooldown, WP.cut.cooldown], [0.34, 0.17]);
  assert.deepEqual([WP.send.ammo, WP.spray.ammo, WP.auto.ammo, WP.spray.pellets], [9, 5, 28, 8]);
});
