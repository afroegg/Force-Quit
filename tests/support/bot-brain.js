// The bot's eyes and judgement. Injected into the page; it only READS window.forceQuit and
// returns a plan. All acting is done from outside as real mouse and keyboard events.
window.fqBrain = (() => {
  const R = 13,
    TB = 26,
    C = 10,
    GW = 128,
    GH = 76,
    { hypot, atan2, cos, sin, min, max, abs, ceil, PI } = Math;
  const REACH = { click: 44, del: 62, cut: 50 },
    GUN = { send: 1, spray: 1, auto: 1 },
    RAD = { popup: 16, toast: 15, modal: 26, spin: 14, sys: 44, capt: 18, fork: 18, av: 44 },
    V = { popup: 158, toast: 105, modal: 78, spin: 262, sys: 0, capt: 95, fork: 130, av: 0 };
  const F = () => window.forceQuit;
  let grid = null,
    gridAt = 0,
    sig = '',
    avoid = new Map();
  const i$ = (x, y) => y * GW + x;
  function build(s) {
    const g = F().wins;
    const now = performance.now(),
      k = s.wins.map((w) => w.x + ',' + w.y).join() + s.li;
    if (grid && k === sig && now - gridAt < 3000) return grid;
    sig = k;
    gridAt = now;
    grid = new Uint8Array(GW * GH);
    for (let y = 0; y < GH; y++)
      for (let x = 0; x < GW; x++) grid[i$(x, y)] = F().ok(x * C + 5, y * C + 5, R) ? 1 : 0;
    return grid;
  }
  function near(g, x, y, r = 2) {
    const cx = (x / C) | 0,
      cy = (y / C) | 0;
    let b = -1,
      bd = 1e9;
    for (let Y = max(0, cy - r); Y <= min(GH - 1, cy + r); Y++)
      for (let X = max(0, cx - r); X <= min(GW - 1, cx + r); X++)
        if (g[i$(X, Y)]) {
          const d = hypot(X * C + 5 - x, Y * C + 5 - y);
          if (d < bd) {
            bd = d;
            b = i$(X, Y);
          }
        }
    return b;
  }
  function field(g, x, y) {
    const D = new Int16Array(GW * GH).fill(-1),
      P = new Int32Array(GW * GH).fill(-1),
      s = near(g, x, y, 3);
    if (s < 0) return { D, P };
    const q = [s];
    D[s] = 0;
    for (let h = 0; h < q.length; h++) {
      const c = q[h],
        X = c % GW,
        Y = (c / GW) | 0;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const x = X + dx,
            y = Y + dy;
          if (x < 0 || y < 0 || x >= GW || y >= GH) continue;
          const n = i$(x, y);
          if (!g[n] || D[n] >= 0) continue;
          if (dx && dy && (!g[i$(x, Y)] || !g[i$(X, y)])) continue;
          D[n] = D[c] + 1;
          P[n] = c;
          q.push(n);
        }
    }
    return { D, P };
  }
  function path(f, t) {
    const a = [];
    for (let c = t; c >= 0; c = f.P[c]) a.push([(c % GW) * C + 5, ((c / GW) | 0) * C + 5]);
    return a.reverse();
  }
  // waypoint: the farthest point of the path that a 13 px body can walk straight to
  function waypoint(me, p) {
    let w = p[min(1, p.length - 1)];
    for (let k = 2; k < min(p.length, 40); k++) {
      if (F().los(me.x, me.y, p[k][0], p[k][1], R)) w = p[k];
      else break;
    }
    return w;
  }
  const rect = (w, x = w.x, y = w.y) => [x, y - TB, x + w.w, y + w.h];
  // plan dragging window A so that it touches one of `goals`: breadth-first over positions
  function planDrag(s, A, goals, S = 10) {
    const o = s.wins.filter((w) => w !== A).map((w) => rect(w)),
      gs = goals.map((w) => rect(w)),
      ax = A.x,
      ay = A.y;
    const x0 = ceil((3 - ax) / S),
      x1 = ((1277 - A.w - ax) / S) | 0,
      y0 = ceil((TB + 3 - ay) / S),
      y1 = ((757 - A.h - ay) / S) | 0;
    const free = (x, y) => {
      const r = rect(A, x, y);
      return !o.some(
        (q) => r[0] < q[2] - 0.5 && r[2] > q[0] + 0.5 && r[1] < q[3] - 0.5 && r[3] > q[1] + 0.5,
      );
    };
    const touch = (x, y) => {
      const r = rect(A, x, y);
      for (const q of gs) {
        const oy = min(r[3], q[3]) - max(r[1], q[1]) - TB,
          ox = min(r[2], q[2]) - max(r[0], q[0]),
          gx = max(q[0] - r[2], r[0] - q[2]),
          gy = max(q[1] - r[3], r[1] - q[3]);
        if (oy > 72 && gx >= -0.5 && gx < 12) return [r[2] <= q[0] + 0.5 ? 1 : -1, 0];
        if (ox > 72 && gy >= -0.5 && gy < 12) return [0, r[3] <= q[1] + 0.5 ? 1 : -1];
      }
      return null;
    };
    const key = (a, b) => a + ',' + b,
      seen = new Map([[key(0, 0), null]]),
      q = [[0, 0]];
    for (let h = 0; h < q.length && h < 12000; h++) {
      const [a, b] = q[h],
        x = ax + a * S,
        y = ay + b * S,
        t = touch(x, y);
      if (t && !avoid.has(A.id + key(Math.round(x / 40), Math.round(y / 40)))) {
        const pts = [[x + t[0] * 12, y + t[1] * 12]];
        for (let c = key(a, b); c; c = seen.get(c)) {
          const [p, r] = c.split(',').map(Number);
          pts.push([ax + p * S, ay + r * S]);
        }
        pts.reverse();
        return {
          pts,
          cost: q.length && pts.length * S,
          at: A.id + key(Math.round(x / 40), Math.round(y / 40)),
        };
      }
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const n = a + dx,
          m = b + dy;
        if (
          n < x0 ||
          n > x1 ||
          m < y0 ||
          m > y1 ||
          seen.has(key(n, m)) ||
          !free(ax + n * S, ay + m * S)
        )
          continue;
        seen.set(key(n, m), key(a, b));
        q.push([n, m]);
      }
    }
    return null;
  }
  const bar = (s, x, y, p = 6) =>
    !!F().cornerAt(x, y, p) ||
    (!s.doors.some((d) => x >= d.x0 - 2 && x <= d.x1 + 2 && y >= d.y0 - 2 && y <= d.y1 + 2) &&
      !s.ens.some((e) => hypot(e.x - x, e.y - y) < RAD[e.kind] + 9) &&
      s.wins.some((w) => x >= w.x - p && x <= w.x + w.w + p && y >= w.y - TB - p && y <= w.y + p));
  // an aim point in the wanted direction that is not on a title bar (a click there would drag)
  function aimAt(s, tx, ty) {
    const a = atan2(ty - s.me.y, tx - s.me.x),
      l = hypot(tx - s.me.x, ty - s.me.y);
    for (const d of [l, 60, 45, 90, 30, 130, 200, 20])
      if (d >= 12) {
        const x = s.me.x + cos(a) * d,
          y = s.me.y + sin(a) * d;
        if (x > 4 && y > 4 && x < 1276 && y < 756 && !bar(s, x, y, 5)) return [x, y];
      }
    return null;
  }
  function steer(s, wp, opt) {
    // try nine directions, simulate 0.5 s, keep the safest one that also makes progress
    const me = s.me,
      c = (WP) => WP;
    let best = null,
      bs = -1e18;
    const reach = REACH[me.weapon] || 0,
      canHit = reach && me.cooldown < 0.1;
    for (let k = 0; k < 9; k++) {
      const dx = k < 8 ? Math.round(cos((k * PI) / 4)) : 0,
        dy = k < 8 ? Math.round(sin((k * PI) / 4)) : 0,
        l = hypot(dx, dy) || 1;
      let x = me.x,
        y = me.y,
        sc = 0,
        cl = 1e9,
        at = 0;
      for (let t = 0.04; t <= 0.52; t += 0.04) {
        const mx = (dx / l) * 248 * 0.04,
          my = (dy / l) * 248 * 0.04;
        if (mx && F().ok(x + mx, y, R)) x += mx;
        if (my && F().ok(x, y + my, R)) y += my;
        if (wp) {
          const q = hypot(x - wp[0], y - wp[1]);
          if (q < cl - 1) {
            cl = q;
            at = t;
          }
        }
        for (const b of s.buls)
          if (!b.mine) {
            const d = hypot(b.x + b.vx * t - x, b.y + b.vy * t - y);
            if (d < 20) sc -= 4000 * (1.1 - t);
            else if (d < 34) sc -= 500 * (1 - t);
          }
        for (const e of s.ens) {
          if (e.kind === 'toast' || e.s !== 'hot' || e.downFor > t) continue;
          const d0 = hypot(e.x - me.x, e.y - me.y);
          if (d0 > 340) continue;
          const a = atan2(y - e.y, x - e.x),
            d = hypot(x - e.x, y - e.y) - V[e.kind] * t * 0.9,
            lim =
              e.kind === 'sys' || e.kind === 'av'
                ? 100
                : RAD[e.kind] + (opt.gun ? 60 : canHit && e.kind !== 'modal' ? 30 : 46);
          if (d < lim) sc -= (lim - d) * (opt.gun ? 9 : 6) * (1.1 - t);
        }
      }
      if (wp) sc -= (cl + at * 30) * (opt.pull || 4);
      else if (k === 8) sc += 10;
      if (sc > bs) {
        bs = sc;
        best = [dx, dy];
      }
    }
    return best;
  }
  function think(opt = {}) {
    const f = F(),
      s = f.s,
      me = s.me,
      out = { st: s.st, keys: [], fire: false, hold: false };
    if (s.st !== 'play' && s.st !== 'clear') return out;
    const g = build(s),
      fd = field(g, me.x, me.y),
      reach = (x, y, r = 3) => {
        const c = near(g, x, y, r);
        return c >= 0 && fd.D[c] >= 0 ? c : -1;
      };
    out.n = s.ens.length;
    out.weapon = me.weapon;
    out.ammo = me.ammo;
    out.grip = me.grip;
    const gun = GUN[me.weapon] && me.ammo > 0,
      rng = me.weapon === 'spray' ? 210 : 540;
    const shielded = (e) =>
      e.kind === 'capt' &&
      !(e.downFor > 0) &&
      abs(
        atan2(sin(e.a - atan2(me.y - e.y, me.x - e.x)), cos(e.a - atan2(me.y - e.y, me.x - e.x))),
      ) < 1.1;
    const vis = s.ens
      .map((e) => ({ e, l: hypot(e.x - me.x, e.y - me.y) }))
      .filter((o) => o.l < 620 && f.los(me.x, me.y, o.e.x, o.e.y, 3))
      .sort(
        (a, b) =>
          a.l +
          (a.e.downFor > 0 ? 150 : 0) +
          (a.e.s === 'idle' ? 200 : 0) -
          (b.l + (b.e.downFor > 0 ? 150 : 0) + (b.e.s === 'idle' ? 200 : 0)),
      );
    out.danger =
      vis.some((o) => o.e.s === 'hot' && !(o.e.downFor > 0) && o.l < 420) ||
      s.buls.some((b) => !b.mine);
    let wp = null,
      why = '';
    if (s.st === 'clear') {
      const w = s.exit.w || s.wins[0],
        c = reach(w.x + w.w / 2, w.y + w.h / 2, 4);
      if (c >= 0) {
        wp = waypoint(me, path(fd, c));
        if (hypot(me.x - w.x - w.w / 2, me.y - w.y - w.h / 2) < 40)
          wp = [w.x + w.w / 2, w.y + w.h / 2];
        why = 'exit';
      } else {
        why = 'exit by dragging';
        out.drag = chooseDrag(s, fd, g, [w]);
      }
    } else {
      // attack
      if (gun) {
        const t = vis.find(
          (o) => !shielded(o.e) && (o.l < rng || (me.weapon === 'spray' && o.l < 120)),
        );
        if (t) {
          out.aim = aimAt(s, t.e.x, t.e.y);
          out.fire = !!out.aim && me.cooldown <= 0.03;
          out.hold = me.weapon === 'auto';
          if (!out.aim) {
            wp = [me.x + (me.x > 640 ? -30 : 30), me.y + (me.y > 380 ? -30 : 30)];
          }
        }
      } else if (GUN[me.weapon]) {
        const t = vis.find((o) => o.l < 330);
        const a = t ? aimAt(s, t.e.x, t.e.y) : aimAt(s, me.x + 50, me.y);
        if (a) {
          out.aim = a;
          out.use = true;
        }
      } else {
        const t = vis.filter(
          (o) =>
            o.l <= REACH[me.weapon] + RAD[o.e.kind] * 0.7 - 3 &&
            (o.e.kind !== 'modal' || o.e.downFor > 0) &&
            !shielded(o.e),
        )[0];
        if (t) {
          out.aim = aimAt(s, t.e.x, t.e.y);
          out.fire = !!out.aim && me.cooldown <= 0.03;
        }
      }
      // fetch
      const dn = vis.find((o) => o.e.downFor > 0 && o.l < 150);
      const want =
        dn && me.weapon === 'click'
          ? null
          : s.items
              .filter(
                (i) =>
                  !i.vx &&
                  !i.vy &&
                  (GUN[i.kind]
                    ? i.ammo > 0 && !gun
                    : me.weapon === 'click' || (me.weapon === 'cut' && i.kind === 'del')),
              )
              .map((i) => ({ i, c: reach(i.x, i.y) }))
              .filter((o) => o.c >= 0)
              .map((o) => ({
                ...o,
                steps: fd.D[o.c] + (GUN[o.i.kind] ? 0 : 30) + (opt.hate === o.i ? 500 : 0),
              }))
              .sort((a, b) => a.steps - b.steps)[0];
      const l = want ? hypot(want.i.x - me.x, want.i.y - me.y) : 1e9;
      if (want && l < 40 && !GUN[me.weapon]) {
        const nearest = s.items
          .filter((i) => !i.vx && !i.vy)
          .sort((a, b) => hypot(a.x - me.x, a.y - me.y) - hypot(b.x - me.x, b.y - me.y))[0];
        if (nearest === want.i) {
          out.use = true;
          out.aim = null;
          out.fire = false;
        }
      }
      const bite =
        dn && me.weapon === 'click'
          ? dn
          : !gun &&
            !GUN[me.weapon] &&
            vis.find((o) => o.l < 130 && (o.e.kind !== 'modal' || o.e.downFor > 0));
      if (gun && vis.some((o) => o.l < rng)) {
        why = 'shooting';
        const t = vis.find((o) => o.l < rng);
        if (me.weapon === 'spray' && t.l > 150) wp = [t.e.x, t.e.y];
      } else if (want && !(bite && want.steps > 12)) {
        wp = waypoint(me, path(fd, want.c));
        if (l < 34) wp = [want.i.x, want.i.y];
        why = 'fetching ' + want.i.kind;
      } else if (bite && bite.l > 30) {
        wp = [bite.e.x, bite.e.y];
        why = 'melee';
      } else {
        const t = s.ens
          .filter((e) => gun || e.kind !== 'modal' || e.downFor > 0)
          .map((e) => ({ e, c: reach(e.x, e.y, 4) }))
          .filter((o) => o.c >= 0)
          .sort((a, b) => fd.D[a.c] - fd.D[b.c])[0];
        if (t) {
          const p = path(fd, t.c);
          wp = waypoint(me, p);
          if (hypot(t.e.x - me.x, t.e.y - me.y) < 60) wp = [t.e.x, t.e.y];
          why = 'hunting ' + t.e.kind;
          out.tgt = [t.e.x, t.e.y];
        } else {
          why = s.ens.some((e) => reach(e.x, e.y, 4) >= 0)
            ? 'no weapon for the reachable dialog'
            : 'no route';
          const wins = s.wins.filter(
            (w) =>
              s.ens.some((e) => e.w === w && reach(e.x, e.y, 4) < 0) ||
              s.items.some((i) => GUN[i.kind] && i.ammo > 0 && i.w === w && reach(i.x, i.y) < 0),
          );
          out.drag = chooseDrag(s, fd, g, wins);
          if (!out.drag) {
            const slam = s.ens.find((e) => e.kind === 'modal' && reach(e.x, e.y, 4) >= 0);
            if (slam) out.needSlam = true;
          }
        }
      }
    }
    {
      const c = vis.find((o) => shielded(o.e) && o.l < 150 && o.e.s === 'hot');
      if (
        c &&
        !vis.some((o) => o.e !== c.e && o.e.s === 'hot' && !(o.e.downFor > 0) && o.l < 160)
      ) {
        const a = atan2(me.y - c.e.y, me.x - c.e.x) + 0.9;
        wp = [c.e.x + cos(a) * 72, c.e.y + sin(a) * 72];
        why = 'flanking';
        if (me.weapon !== 'click' && c.l < 140) {
          const q = aimAt(s, c.e.x, c.e.y);
          if (q) {
            out.aim = q;
            out.use = true;
            out.fire = out.hold = false;
          }
        }
      }
    }
    if (opt.hide) {
      wp = opt.hide;
      out.drag = s.ens.some((e) => reach(e.x, e.y, 4) >= 0)
        ? null
        : chooseDrag(
            s,
            fd,
            g,
            s.wins.filter((w) => s.ens.some((e) => e.w === w)),
          );
    }
    const d = opt.still ? [0, 0] : steer(s, wp, { gun, pull: why === 'exit' ? 6 : 4 });
    if (d) {
      if (d[0] > 0) out.keys.push('d');
      if (d[0] < 0) out.keys.push('a');
      if (d[1] > 0) out.keys.push('s');
      if (d[1] < 0) out.keys.push('w');
    }
    // too near a wall corner to make progress by 8-way steering: nudge
    out.why = why;
    out.wp2 = wp;
    out.pos = [Math.round(me.x), Math.round(me.y)];
    if (out.aim) out.aim = scr(s, out.aim);
    return out;
  }
  const scr = (s, [x, y]) => {
    const r = document.querySelector('#desk').getBoundingClientRect();
    return [r.left + s.camx + x * s.scale, r.top + s.camy + y * s.scale];
  };
  function chooseDrag(s, fd, g, targets) {
    const used = (a, b) => s.spent.has([a.id, b.id].sort().join());
    const mine = s.wins.filter((w) => {
      for (let y = w.y + 18; y < w.y + w.h; y += 20)
        for (let x = w.x + 18; x < w.x + w.w; x += 20) {
          const c = near(g, x, y, 1);
          if (c >= 0 && fd.D[c] >= 0 && x > w.x + 10) return true;
        }
      return false;
    });
    const c = [];
    for (const t of targets) {
      if (mine.includes(t)) continue;
      if (!t.pinned) {
        const p = planDrag(
          s,
          t,
          mine.filter((m) => !used(m, t)),
        );
        if (p) c.push({ w: t, ...p });
      }
      if (!s.me.w.pinned && !used(s.me.w, t)) {
        const p = planDrag(s, s.me.w, [t]);
        if (p)
          c.push({
            w: s.me.w,
            ...p,
            cost:
              p.cost + 60 + 300 * s.doors.filter((d) => d.a === s.me.w || d.b === s.me.w).length,
          });
      }
      for (const m of mine)
        if (!m.pinned && m !== s.me.w && !used(m, t)) {
          const p = planDrag(s, m, [t]);
          if (p)
            c.push({
              w: m,
              ...p,
              cost: p.cost + 200 + 300 * s.doors.filter((d) => d.a === m || d.b === m).length,
            });
        }
    }
    c.sort((a, b) => a.cost - b.cost);
    for (const o of c.slice(0, 4)) {
      const w = o.w;
      let h = null,
        hard = 1e9;
      for (let x = w.x + 14; x < w.x + w.w - 12; x += 12) {
        const y = w.y - 13;
        if (bar({ ...s, doors: s.doors }, x, y, 0)) {
          const [sx, sy] = scr(s, [x, y]);
          if (
            sx > 3 &&
            sy > 3 &&
            sx < innerWidth - 3 &&
            sy < document.querySelector('#desk').clientHeight - 3
          ) {
            const d = abs(x - w.x - w.w / 2);
            if (d < hard) {
              hard = d;
              h = [x, y];
            }
          }
        }
      }
      if (h)
        return {
          id: w.id,
          from: [w.x, w.y],
          grab: scr(s, h),
          pts: o.pts.map((p) => scr(s, [h[0] + p[0] - w.x, h[1] + p[1] - w.y])),
          cost: o.cost,
          at: o.at,
        };
    }
    return null;
  }
  return {
    think,
    field,
    build,
    path,
    waypoint,
    near,
    reachable: (x, y) => {
      const s = F().s,
        g = build(s),
        f = field(g, s.me.x, s.me.y),
        c = near(g, x, y, 3);
      return c >= 0 && f.D[c] >= 0;
    },
    avoid: (k) => avoid.set(k, 1),
    forget: () => avoid.clear(),
    walk: (x, y) => {
      const s = F().s,
        g = build(s),
        f = field(g, s.me.x, s.me.y),
        c = near(g, x, y, 3);
      if (c < 0 || f.D[c] < 0) return null;
      const w = waypoint(s.me, path(f, c)),
        dx = w[0] - s.me.x,
        dy = w[1] - s.me.y,
        k = [];
      if (abs(dx) > 3) k.push(dx > 0 ? 'd' : 'a');
      if (abs(dy) > 3) k.push(dy > 0 ? 's' : 'w');
      return { kind: k, l: hypot(x - s.me.x, y - s.me.y) };
    },
    pos: (id) => {
      const w = F().s.wins.find((w) => w.id === id);
      return w && [w.x, w.y];
    },
  };
})();
