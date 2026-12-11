// Moving a window. It stops at other windows, and snaps to one that is close enough to link.
const MAGNET = 14; // pixels

function placeWindows() {
  for (const w of windows) setPos(w.el, w.x, w.y - TITLE_BAR);
}

// wantX, wantY: where the mover wants to end up. The magnet lets go when that is out of its reach.
// Returns how far the window moved.
function moveWindow(w, toX, toY, wantX = toX, wantY = toY) {
  const { x, y } = w;
  const sidewaysLast = abs(toX - x) > abs(toY - y);
  if (sidewaysLast) {
    slideY(w, toY);
    slideX(w, toX);
  } else {
    slideX(w, toX);
    slideY(w, toY);
  }
  snap(w, wantX, wantY);
  const dx = w.x - x;
  const dy = w.y - y;
  if (hypot(dx, dy) < 1e-6) {
    w.x = x;
    w.y = y;
    return 0;
  }
  for (const o of [player, ...enemies, ...items, ...debris])
    if (o.w === w) {
      o.x += dx;
      o.y += dy;
    }
  settle();
  placeWindows();
  return hypot(dx, dy);
}

function slideX(w, to) {
  to = clamp(to, 3, WORLD_W - w.w - 3);
  for (const other of windows) {
    if (other === w) continue;
    const a = frameOf(w);
    const b = frameOf(other);
    if (a[1] >= b[3] - 0.01 || a[3] <= b[1] + 0.01) continue;
    if (to > w.x && w.x + w.w <= b[0] + 1) to = min(to, b[0] - w.w);
    if (to < w.x && w.x >= b[2] - 1) to = max(to, b[2]);
  }
  w.x = to;
}

function slideY(w, to) {
  to = clamp(to, TITLE_BAR + 3, WORLD_H - w.h - 3);
  for (const other of windows) {
    if (other === w) continue;
    const a = frameOf(w);
    const b = frameOf(other);
    if (a[0] >= b[2] - 0.01 || a[2] <= b[0] + 0.01) continue;
    if (to > w.y && w.y + w.h <= b[1] + 1) to = min(to, b[1] - w.h);
    if (to < w.y && w.y - TITLE_BAR >= b[3] - 1) to = max(to, b[3] + TITLE_BAR);
  }
  w.y = to;
}

// close a small gap to another window
function snap(w, wantX, wantY) {
  const inReach = (gap, wantedGap) => gap > 0 && gap <= MAGNET && wantedGap <= MAGNET;
  for (const other of windows) {
    if (other === w || isMinimized(other) || usedLinks.has(pairKey(other, w))) continue;
    const a = frameOf(w);
    const b = frameOf(other);
    const overlapY = min(w.y + w.h, other.y + other.h) - max(w.y, other.y);
    const overlapX = min(a[2], b[2]) - max(a[0], b[0]);
    let dx = 0;
    let dy = 0;
    if (overlapY > 50) {
      const right = b[0] - a[2];
      const left = a[0] - b[2];
      if (inReach(right, b[0] - wantX - w.w)) dx = right;
      else if (inReach(left, wantX - b[2])) dx = -left;
    }
    if (!dx && overlapX > 50) {
      const below = b[1] - a[3];
      const above = a[1] - b[3];
      if (inReach(below, b[1] - wantY - w.h)) dy = below;
      else if (inReach(above, wantY - TITLE_BAR - b[3])) dy = -above;
    }
    if (!dx && !dy) continue;
    const moved = [a[0] + dx, a[1] + dy, a[2] + dx, a[3] + dy];
    if (windows.some((o) => o !== w && framesOverlap(moved, frameOf(o)))) continue;
    w.x += dx;
    w.y += dy;
    return;
  }
}

const framesOverlap = (a, b) =>
  a[0] < b[2] - 0.01 && a[2] > b[0] + 0.01 && a[1] < b[3] - 0.01 && a[3] > b[1] + 0.01;
