// Dragging windows with the pointer.
const nearEnemy = (x, y) =>
  enemies.some((e) => hypot(e.x - x, e.y - y) < ENEMIES[e.kind].radius + 6);

// the window whose title bar is here. Doors and enemies come first, so a click there attacks
function titleBarAt(x, y, slack = 4) {
  if (onDoor(x, y) || nearEnemy(x, y)) return;
  return windows.find(
    (w) =>
      x >= w.x - slack &&
      x <= w.x + w.w + slack &&
      y >= w.y - TITLE_BAR - slack &&
      y <= w.y + (slack > 4 ? 4 : 0),
  );
}

// the window whose resize corner is here
function cornerAt(x, y, slack = 4) {
  if (onDoor(x, y) || nearEnemy(x, y)) return;
  return windows.find((w) => {
    const dx = x - (w.x + w.w);
    const dy = y - (w.y + w.h);
    return (
      !w.pinned &&
      !isMinimized(w) &&
      dx >= -24 - slack &&
      dx <= slack &&
      dy >= -24 - slack &&
      dy <= slack
    );
  });
}

function grabUnderPointer() {
  const w = windows.findLast(underPointer);
  if (w) startGrab(w);
}

function startGrab(w, resizing = false) {
  if (isMinimized(w) || !isActive() || player.execution) return;
  if (w.pinned) {
    floatText(w.x + w.w / 2, w.y - 6, 'Pinned');
    sfx('dry');
    return;
  }
  if (ramming?.w === w) stopRamming();
  grab = {
    w,
    resizing,
    offX: mouseX - (resizing ? w.w : w.x),
    offY: mouseY - (resizing ? w.h : w.y),
    moved: 0, // pixels so far
    speed: 0,
    log: [], // the last few frames: [seconds, pixels]
    free: true, // not pushing against anything
  };
  sfx('pick');
}

function updateDrag(dt) {
  if (!grab) return;
  if (player.grip <= 0) {
    grab = null;
    floatText(player.x, player.y - 26, 'Lost grip');
    return;
  }
  const { w, resizing } = grab;
  const { x, y } = w;
  const wantX = mouseX - grab.offX;
  const wantY = mouseY - grab.offY;
  const fromX = resizing ? w.w : w.x;
  const fromY = resizing ? w.h : w.y;
  const far = hypot(wantX - fromX, wantY - fromY);
  const step = min(1, (DRAG_SPEED * dt) / far);
  const toX = fromX + (wantX - fromX) * step;
  const toY = fromY + (wantY - fromY) * step;
  const change = resizing ? resizeWindow : moveWindow;
  const moved = far > 0.5 ? change(w, toX, toY, wantX, wantY) : 0;
  player.grip = max(0, player.grip - moved * GRIP_COST * (activeCursor() === 'hand' ? 0.5 : 1));
  grab.moved += moved;
  measureSpeed(dt, min(far, DRAG_SPEED * dt), moved);
  if (resizing) {
    checkSqueeze(w, grab.speed);
    if (moved && onDocked(w, 0)) grab = null;
    return;
  }
  if (grab.moved > 12) learned.drag = true;
  checkJiggle(w, w.x - x, w.y - y, dt);
  // linking two windows lets go of the one you hold
  if (moved && onDocked(w, grab.speed)) grab = null;
}

// Speed over the last two 60 fps frames (33 ms), whatever the frame rate.
// Pushing against something solid does not count.
function measureSpeed(dt, wanted, moved) {
  const free = moved >= wanted * 0.6;
  grab.log.unshift([dt, free || grab.free ? wanted : min(moved, wanted)]);
  grab.free = free;
  let time = 0;
  let pixels = 0;
  let n = 0;
  while (n < grab.log.length && time < 0.032) {
    time += grab.log[n][0];
    pixels += grab.log[n][1];
    n++;
  }
  grab.log.length = n;
  grab.speed = max(time ? pixels / time : 0, grab.speed * 0.86 ** (dt * 60));
}
