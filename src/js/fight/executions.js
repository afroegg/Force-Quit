// Executions: in close, on something that is down. Slow, loud, and you can be killed while you do it.
const EXECUTION_TIME = 0.66;
const EXECUTION_HITS = [0.12, 0.3, 0.48];

// the nearest downed enemy in reach
function nearestDowned() {
  let nearest = null;
  let best = 56;
  for (const e of enemies) {
    const far = distance(e, player);
    if (!isDown(e) || far >= best || !lineOfSight(player.x, player.y, e.x, e.y)) continue;
    nearest = e;
    best = far;
  }
  return nearest;
}

function startExecution(e = nearestDowned()) {
  if (state !== 'play' || player.execution || !e) return;
  if (save.exe === false) return kill(e, 'execute', atan2(e.y - player.y, e.x - player.x));
  grab = null;
  firing = tapped = false;
  player.execution = { e, t: 0, hits: 0 };
}

function updateExecution(dt) {
  const ex = player.execution;
  const { e } = ex;
  if (state !== 'play' || !enemies.includes(e)) {
    player.execution = null;
    return;
  }
  ex.t += dt;
  e.downFor = max(e.downFor, 0.5);
  run.chainTime += dt; // the chain waits for you
  const angle = atan2(e.y - player.y, e.x - player.x);
  player.a = angle;
  if (distance(e, player) > 28)
    stepBy(player, cos(angle) * 240 * dt, sin(angle) * 240 * dt, PLAYER_R);
  while (ex.t >= EXECUTION_HITS[ex.hits]) executionHit(ex, angle);
  if (ex.t >= EXECUTION_TIME) finishExecution(e, angle);
}

function executionHit(ex, angle) {
  const { e } = ex;
  ex.hits++;
  shake = max(shake, 9);
  sfx(player.weapon === 'cut' ? 'swing' : 'bash');
  if (player.weapon === 'cut') sfx('tick');
  spawnShards(e, angle, 4);
  spawnGuts(e, 3);
  paintStain(e.w, e.x, e.y, random() * 6.28, false, false);
  e.el.classList.add('ex' + ex.hits);
  if (ex.hits === EXECUTION_HITS.length) floatText(e.x - 44, e.y - 64, 'FORCE QUIT');
}

function finishExecution(e, angle) {
  player.execution = null;
  player.cooldown = 0.15;
  firing = tapped = false;
  if (WEAPONS[player.weapon].gun) sfx('spray');
  spawnGuts(e, 12);
  paintStain(e.w, e.x, e.y, angle, true, false);
  // the two halves
  for (const side of [-1, 1]) {
    const el = makeEl('e down ' + e.kind);
    const body = e.el.children[0].cloneNode(true);
    body.style.clipPath = side < 0 ? 'inset(-8px -8px 50% -8px)' : 'inset(50% -8px -8px -8px)';
    el.append(body);
    const vx = -sin(angle) * side * 130;
    const vy = cos(angle) * side * 130;
    effects.push({ el, t: 0.5, x: e.x, y: e.y, vx, vy });
  }
  kill(e, 'execute', angle);
  freeze = 0.11;
  shake = max(shake, 16);
}
