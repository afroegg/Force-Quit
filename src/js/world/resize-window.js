// Resizing a window by its bottom-right corner.

// never smaller than its blocks need, and never less than the minimum share of its first size
function minSize(w) {
  let needW = max(110, Math.round(w.w0 * RESIZE.min));
  let needH = max(84, Math.round(w.h0 * RESIZE.min));
  for (const [left, top, width, height] of w.blocks) {
    needW = max(needW, left + width + 30);
    needH = max(needH, top + height + 30);
  }
  return [min(w.w0, needW), min(w.h0, needH)];
}

// Moves the right and bottom walls. They stop at other windows, and snap to one that is close enough to link.
// wantW, wantH: the size the mover wants in the end. Returns how far the corner moved.
function resizeWindow(w, toW, toH, wantW = toW, wantH = toH) {
  const oldW = w.w;
  const oldH = w.h;
  const [minW, minH] = minSize(w);
  let newW = clamp(toW, minW, min(Math.round(w.w0 * RESIZE.max), WORLD_W - 3 - w.x));
  let newH = clamp(toH, minH, min(Math.round(w.h0 * RESIZE.max), WORLD_H - 3 - w.y));

  // gap: the size at which the wall touches the other window. touching: how much of them would touch
  const meet = (size, gap, want, other, touching) => {
    if (size > gap) return gap;
    const near = gap - want <= MAGNET && gap - size <= MAGNET;
    return near && touching >= DOOR_MIN && !usedLinks.has(pairKey(other, w)) ? gap : size;
  };
  for (const o of windows) {
    const beside = w.y - TITLE_BAR < o.y + o.h - 0.01 && w.y + oldH > o.y - TITLE_BAR + 0.01;
    if (o === w || !beside || o.x < w.x + oldW - 1) continue;
    newW = meet(newW, o.x - w.x, wantW, o, min(w.y + oldH, o.y + o.h) - max(w.y, o.y));
  }
  for (const o of windows) {
    const below = w.x < o.x + o.w - 0.01 && w.x + newW > o.x + 0.01;
    if (o === w || !below || o.y - TITLE_BAR < w.y + oldH - 1) continue;
    newH = meet(newH, o.y - TITLE_BAR - w.y, wantH, o, min(w.x + newW, o.x + o.w) - max(w.x, o.x));
  }

  const moved = hypot(newW - oldW, newH - oldH);
  if (moved < 1e-6) return 0;
  w.w = newW;
  w.h = newH;
  setSize(w.el, newW, newH + TITLE_BAR);
  settle();
  // did a wall go as far in as it can, this frame?
  const shutW = newW < oldW && newW <= minW + 0.01;
  const shutH = newH < oldH && newH <= minH + 0.01;
  if (shutW || shutH) grab.shut = [shutW, shutH];
  return moved;
}

// Squeeze: slam a wall shut on the people inside. The rules of a slam, and once per window.
function checkSqueeze(w, speed) {
  if (!grab.shut) return;
  const [shutW, shutH] = grab.shut;
  grab.shut = null;
  if (w.squeezed || speed <= SLAM.v) return;
  const atWall = (e) =>
    (shutW && w.x + w.w - e.x <= SLAM.close) || (shutH && w.y + w.h - e.y <= SLAM.close);
  const caught = enemies.filter((e) => e.w === w && !isBoss(e) && atWall(e));
  if (!caught.length) return;
  w.squeezed = run.squeezed = true;
  w.el.classList.add('squeezed');
  sfx('slam');
  shake = max(shake, 12);
  floatText(w.x + w.w - 60, w.y + w.h - 40, 'SQUEEZE');
  for (const e of caught) {
    const grunt = ENEMIES[e.kind].grunt;
    if (grunt && speed > SLAM.kill) kill(e, 'squeeze', atan2(shutH ? -1 : 0, shutW ? -1 : 0));
    else knockDown(e, grunt ? DOWN.slam : DOWN.stun, !grunt);
  }
}
