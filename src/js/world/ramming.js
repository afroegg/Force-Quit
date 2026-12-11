// Hostile windows: every few seconds one flashes, then rams the window you are in.
const RAM_SPEED = 620;
const RAM_WARNING = 1.1; // seconds of flashing
const RAM_PATIENCE = 2.2; // seconds before it gives up

function updateRamming(dt) {
  if (ramming) {
    ramming.t -= dt;
    if (ramming.t <= 0) ram(ramming.w, dt);
    return;
  }
  ramTimer -= dt;
  if (ramTimer > 0) return;
  ramTimer = levelIndex === LEVEL_COUNT - 1 ? 6 : 7.5;
  const ready = windows.filter(canRam);
  if (!ready.length) return;
  const w = ready[(random() * ready.length) | 0];
  ramming = { w, t: RAM_WARNING };
  w.el.classList.add('warn');
  sfx('warn');
}

function canRam(w) {
  const target = player.w;
  return (
    w.hostile &&
    !isMinimized(w) &&
    w !== target &&
    !usedLinks.has(pairKey(w, target)) &&
    grab?.w !== w &&
    enemies.some((e) => e.w === w) &&
    !doors.some((d) => joins(d, w, target))
  );
}

function stopRamming() {
  ramming.w.el.classList.remove('warn');
  ramming = null;
}

function ram(w, dt) {
  const target = player.w;
  w.el.classList.remove('warn');
  if (target === w || ramming.t < -RAM_PATIENCE) return stopRamming();
  // aim for the nearest side of the target
  const x = target.x + target.w / 2 - w.w / 2;
  const y = target.y + target.h / 2 - w.h / 2;
  const sides = [
    { x: target.x - w.w, y },
    { x: target.x + target.w, y },
    { x, y: target.y - TITLE_BAR - w.h },
    { x, y: target.y + target.h + TITLE_BAR },
  ];
  const side = sides.sort((a, b) => distance(a, w) - distance(b, w))[0];
  const far = distance(side, w);
  if (far < 1 || doors.some((d) => joins(d, w, target))) {
    stopRamming();
    for (const e of enemies) if (e.w === w) wakeUp(e);
    return;
  }
  const step = min(far, RAM_SPEED * dt) / far;
  keepLinks = true;
  moveWindow(w, w.x + (side.x - w.x) * step, w.y + (side.y - w.y) * step, side.x, side.y);
  keepLinks = false;
  for (const d of doors)
    if (d.fresh && (d.a === w || d.b === w)) {
      d.fresh = false;
      shake = max(shake, 8);
      sfx('slam');
    }
}
