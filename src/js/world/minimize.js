// Minimizing: shut a room for a few seconds. Nothing inside moves, and nothing gets in or out.
function minimize(w) {
  if (state !== 'play' || player.execution || !w || isMinimized(w)) return;
  const refusal = whyNotMinimize(w);
  if (refusal) {
    floatText(clamp(w.x + w.w / 2, 60, WORLD_W - 60), w.y - 6, refusal);
    sfx('dry');
    return;
  }
  if (grab?.w === w) grab = null;
  if (ramming?.w === w) stopRamming();
  player.grip -= MINIMIZE.cost;
  w.wasMinimized = run.minimized = true;
  w.minimizedFor = MINIMIZE.time;
  w.linksBefore = doors.filter((d) => d.a === w || d.b === w).map(doorPair);
  w.el.classList.add('mini');
  keepLinks = true;
  settle(w);
  keepLinks = false;
  sfx('dock');
  floatText(w.x + w.w / 2, w.y + 20, 'Minimized');
}

function whyNotMinimize(w) {
  if (w.pinned) return 'Pinned';
  if (w.wasMinimized) return 'Already used';
  const edge = PLAYER_R + 1; // leaning through the door counts as being in it
  const { x, y } = player;
  const spots = [
    [x + edge, y],
    [x - edge, y],
    [x, y + edge],
    [x, y - edge],
  ];
  if (w === player.w || spots.some((spot) => insideWindow(w, ...spot, 0))) return 'You are in it';
  if (player.grip < MINIMIZE.cost) return 'Not enough grip';
}

function updateMinimized(dt) {
  for (const w of windows) {
    if (!isMinimized(w)) continue;
    w.minimizedFor -= dt;
    w.el.style.setProperty('--mz', max(0, (w.minimizedFor / MINIMIZE.time) * 100) + '%');
    if (!isMinimized(w)) restore(w);
  }
}

function restore(w) {
  w.el.classList.remove('mini');
  linkDoors();
  for (const d of doors) if (d.a === w || d.b === w) d.fresh = false;
  // a neighbour that was pulled away in the meantime has broken its link
  if (state === 'play')
    for (const pair of w.linksBefore)
      if (!doors.some((d) => doorPair(d) === pair)) usedLinks.add(pair);
  flowTimer = 0;
  sfx('dock');
}
