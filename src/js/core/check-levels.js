// Looks for mistakes in the level data: overlapping windows, or anything that starts inside a wall.
function checkLevels() {
  const problems = [];
  const steps = TUTORIAL_STEPS.map((step, i) => ({ name: 'Tutorial ' + (i + 1), ...step }));
  for (const level of [...LEVELS.slice(0, LEVEL_COUNT), ...steps])
    for (const problem of checkLevel(level)) problems.push(`${level.name}: ${problem}`);
  return problems;
}

function checkLevel(level) {
  const problems = [];
  const rooms = level.windows.map(([id, , x, y, w, h, , , blocks = []]) => ({
    id,
    x,
    y,
    w,
    h,
    blocks,
  }));
  rooms.forEach((a, i) => {
    const [left, top, right, bottom] = frameOf(a);
    if (left < 0 || top < 0 || right > WORLD_W || bottom > WORLD_H)
      problems.push(`${a.id} is outside the world`);
    for (const b of rooms.slice(i + 1))
      if (framesOverlap(frameOf(a), frameOf(b))) problems.push(`${a.id} overlaps ${b.id}`);
  });
  const checkSpot = (kind, id, x, y, r) => {
    const room = rooms.find((b) => b.id === id);
    if (!room) return problems.push(`${kind} has no window ${id}`);
    const inWall = x < r || y < r || x > room.w - r || y > room.h - r;
    const inBlock = ([left, top, w, h]) =>
      x > left - r && x < left + w + r && y > top - r && y < top + h + r;
    if (inWall || room.blocks.some(inBlock))
      problems.push(`${kind} in ${id} at ${x},${y} starts inside a wall`);
  };
  const home = rooms[0];
  checkSpot('player', home.id, home.w * 0.4, home.h * 0.5, PLAYER_R);
  for (const [kind, id, x, y] of level.enemies) checkSpot(kind, id, x, y, ENEMIES[kind].radius);
  for (const [kind, id, x, y] of level.items) checkSpot(kind, id, x, y, 8);
  return problems;
}
