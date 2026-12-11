// Windows that touch share a door. Any two windows can connect only once.
const DOOR_MIN = 52; // how much of the two windows must touch
const DOOR_MAX = 66; // half the width of the widest door
const onDoor = (x, y) =>
  doors.some((d) => x >= d.x0 && x <= d.x1 && y >= d.y0 - 4 && y <= d.y1 + 4);

function linkDoors() {
  const old = doors;
  doors = findDoors();
  for (const d of doors) {
    const same = old.find((o) => o.a === d.a && o.b === d.b && o.vertical === d.vertical);
    d.fresh = !same;
    d.el = same ? same.el : makeEl('door', '', worldEl);
    setSize(d.el, d.x1 - d.x0, d.y1 - d.y0);
    setPos(d.el, d.x0, d.y0);
  }
  for (const o of old) {
    if (doors.some((d) => d.el === o.el)) continue;
    o.el.remove();
    const stillLinked = doors.some((d) => doorPair(d) === doorPair(o));
    if (state === 'play' && !keepLinks && !stillLinked) usedLinks.add(doorPair(o));
  }
}

function findDoors() {
  const found = [];
  for (const a of windows)
    for (const b of windows) {
      if (a === b || isMinimized(a) || isMinimized(b) || usedLinks.has(pairKey(a, b))) continue;
      // b is to the right of a
      if (abs(a.x + a.w - b.x) < 1.5) {
        const span = doorSpan(a.y, a.y + a.h, b.y, b.y + b.h);
        if (span)
          found.push({ a, b, vertical: false, x0: b.x - 5, x1: b.x + 5, y0: span[0], y1: span[1] });
      }
      // b is below a: the door cuts through its title bar
      if (abs(a.y + a.h - (b.y - TITLE_BAR)) < 1.5) {
        const span = doorSpan(a.x, a.x + a.w, b.x, b.x + b.w);
        if (span)
          found.push({
            a,
            b,
            vertical: true,
            x0: span[0],
            x1: span[1],
            y0: b.y - TITLE_BAR - 4,
            y1: b.y + 1,
          });
      }
    }
  return found;
}

// the door goes in the middle of where two edges overlap
function doorSpan(a0, a1, b0, b1) {
  const from = max(a0, b0);
  const to = min(a1, b1);
  if (to - from < DOOR_MIN) return null;
  const middle = (from + to) / 2;
  const half = min(DOOR_MAX, (to - from) / 2);
  return [middle - half, middle + half];
}

// every window you can walk to from this one
function connectedRooms(w) {
  const rooms = new Set([w]);
  for (const room of rooms)
    for (const d of doors) {
      if (d.a === room) rooms.add(d.b);
      if (d.b === room) rooms.add(d.a);
    }
  return rooms;
}
