// Where you can walk: inside windows and through doors, but not through blocks.
const insideWindow = (w, x, y, r) =>
  x >= w.x + r && x <= w.x + w.w - r && y >= w.y + r && y <= w.y + w.h - r;

// the window's outline, title bar included: left, top, right, bottom
const frameOf = (w) => [w.x, w.y - TITLE_BAR, w.x + w.w, w.y + w.h];
const centerOf = (w) => ({ x: w.x + w.w / 2, y: w.y + w.h / 2 });
const underPointer = (w) =>
  mouseX >= w.x && mouseX <= w.x + w.w && mouseY >= w.y - TITLE_BAR && mouseY <= w.y + w.h;

// is there room here for something of radius r?
function isFloor(x, y, r) {
  const w = windows.find((w) => !isMinimized(w) && insideWindow(w, x, y, r));
  if (w) {
    const inBlock = ([left, top, width, height]) =>
      x > w.x + left - r &&
      x < w.x + left + width + r &&
      y > w.y + top - r &&
      y < w.y + top + height + r;
    return !w.blocks.some(inBlock);
  }
  return doors.some((d) =>
    d.vertical
      ? x >= d.x0 + r && x <= d.x1 - r && y >= d.y0 - r && y <= d.y1 + r
      : y >= d.y0 + r && y <= d.y1 - r && x >= d.x0 - r && x <= d.x1 + r,
  );
}

function lineOfSight(ax, ay, bx, by, r = 2) {
  const l = hypot(bx - ax, by - ay),
    n = Math.ceil(l / min(7, r * 1.9));
  for (let i = 1; i < n; i++)
    if (!isFloor(ax + ((bx - ax) * i) / n, ay + ((by - ay) * i) / n, r)) return false;
  return true;
}

// move something, sliding along walls. Returns whether it moved at all
function stepBy(o, dx, dy, r) {
  const { x, y } = o;
  if (dx && isFloor(o.x + dx, o.y, r)) o.x += dx;
  if (dy && isFloor(o.x, o.y + dy, r)) o.y += dy;
  updateRoom(o);
  return o.x !== x || o.y !== y;
}

// note which window something has walked into
function updateRoom(o) {
  if (insideWindow(o.w, o.x, o.y, 0)) return;
  const w = windows.find((w) => w !== o.w && !isMinimized(w) && insideWindow(w, o.x, o.y, 0));
  if (w) o.w = w;
}

// something is inside a wall: move it to the nearest free spot in its own window
function pushToFloor(o, r) {
  if (isFloor(o.x, o.y, r)) return;
  o.x = clamp(o.x, o.w.x + r + 0.5, o.w.x + o.w.w - r - 0.5);
  o.y = clamp(o.y, o.w.y + r + 0.5, o.w.y + o.w.h - r - 0.5);
  if (isFloor(o.x, o.y, r)) return;
  for (let away = 6; away < 140; away += 6)
    for (let a = 0; a < 6.2; a += 0.4) {
      const x = o.x + cos(a) * away;
      const y = o.y + sin(a) * away;
      if (insideWindow(o.w, x, y, r) && isFloor(x, y, r)) {
        o.x = x;
        o.y = y;
        return;
      }
    }
}

// after the walls have moved: redo the doors, and put everyone back on the floor
function settle(except) {
  linkDoors();
  pushToFloor(player, PLAYER_R);
  for (const e of enemies)
    if (e.w !== except) pushToFloor(e, min(PLAYER_R, ENEMIES[e.kind].radius));
  for (const i of items) if (i.w !== except) pushToFloor(i, 8);
  flowTimer = 0;
}
