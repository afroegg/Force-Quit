// Slams and jiggles: what moving windows does to the people inside.

// A window has just linked to another. If it came in fast, that is a slam: right at the door, popups close
// and tougher things are stunned. Further out, popups only fall over. Bosses ignore it.
// Returns whether anything linked.
function onDocked(w, speed) {
  const fresh = doors.filter((d) => d.fresh && (d.a === w || d.b === w));
  for (const d of fresh) {
    d.fresh = false;
    const x = (d.x0 + d.x1) / 2;
    const y = (d.y0 + d.y1) / 2;
    const isSlam = speed > SLAM.v;
    sfx(isSlam ? 'slam' : 'dock');
    floatText(x, y - 14, isSlam ? 'SLAM' : 'Linked');
    if (isSlam) slam(d, x, y, speed);
  }
  return fresh.length > 0;
}

function slam(door, x, y, speed) {
  shake = max(shake, min(16, speed / 70));
  learned.slam = run.slam = true;
  slamRing(x, y);
  const deadly = speed > SLAM.kill || activeCursor() === 'hand';
  for (const e of [...enemies]) {
    if (e.w !== door.a && e.w !== door.b) continue;
    const { boss, grunt } = ENEMIES[e.kind];
    const far = hypot(max(0, door.x0 - e.x, e.x - door.x1), max(0, door.y0 - e.y, e.y - door.y1));
    if (boss) wakeUp(e);
    else if (far <= SLAM.close) {
      if (grunt && deadly) kill(e, 'slam', atan2(e.y - y, e.x - x));
      else knockDown(e, grunt ? DOWN.slam : DOWN.stun, !grunt);
    } else if (grunt && far < SLAM.far) knockDown(e, DOWN.slam);
    else if (e.s === 'idle') wakeUp(e);
  }
}

// Jiggling a window stuns whoever is inside. It never kills.
// Four quick changes of direction, each after at least 14 px, make a jiggle.
function checkJiggle(w, dx, dy, dt) {
  const j = (grab.jiggle ??= { turns: 0, time: 0, x: 0, y: 0 });
  j.time -= dt;
  if (j.time <= 0) j.turns = 0;
  if (dx * j.x + dy * j.y < 0) {
    if (hypot(j.x, j.y) >= 14) {
      j.turns++;
      j.time = 0.45;
    }
    j.x = dx;
    j.y = dy;
  } else {
    j.x += dx;
    j.y += dy;
  }
  if (j.turns < 4) return;
  j.turns = 0;
  const shaken = enemies.filter(
    (e) => e.w === w && !isBoss(e) && !isDown(e) && clock > (e.jiggleImmuneUntil || 0),
  );
  if (!shaken.length) return;
  run.jiggled = true;
  player.grip = max(0, player.grip - 30);
  sfx('slam');
  shake = max(shake, 8);
  floatText(w.x + w.w / 2, w.y + 20, 'SHAKEN');
  for (const e of shaken) {
    e.jiggleImmuneUntil = clock + 8;
    knockDown(e, DOWN.jiggle, true);
  }
}
