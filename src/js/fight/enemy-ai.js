// How enemies think.
function updateEnemy(e, dt) {
  if (isMinimized(e.w)) return;
  if (isDown(e)) return updateDowned(e, dt);
  const far = distance(player, e);
  const angle = atan2(player.y - e.y, player.x - e.x); // towards the player
  const sees = canSeePlayer(e, far, angle);
  if (e.s === 'idle') return updateIdle(e, sees, dt);
  if (state !== 'play') return;
  e.cooldown -= dt;
  if (sees) turnTowards(e, angle, (ENEMIES[e.kind].turn || 12) * dt);
  if (e.kind === 'sys') updateSystem(e, sees, angle);
  else if (e.kind === 'av') updateAntivirus(e, sees, dt);
  else {
    const busy =
      e.kind === 'toast'
        ? shootAtPlayer(e, sees, far, angle, dt)
        : hitPlayer(e, sees, far, angle, dt);
    if (!busy) chasePlayer(e, sees, far, dt);
  }
}

const turnTowards = (e, angle, most) => (e.a += clamp(angleDiff(angle, e.a), -most, most));

function canSeePlayer(e, far, angle) {
  if (state !== 'play' || far >= 640) return false;
  const inView = e.s !== 'idle' || far < 90 || abs(angleDiff(angle, e.a)) < 1.05;
  return inView && lineOfSight(e.x, e.y, player.x, player.y);
}

function updateDowned(e, dt) {
  e.downFor -= dt;
  if (isDown(e)) return;
  e.el.classList.remove('down', 'stun');
  e.s = 'hot';
  e.cooldown = 0.4;
}

// has not noticed you yet: look around, or walk about
function updateIdle(e, sees, dt) {
  if (sees) {
    e.see += dt;
    if (e.see > hardness.react) wakeUp(e);
  } else e.see = max(0, e.see - dt);
  if (e.walk) {
    const speed = 52 * dt;
    const moved = stepBy(
      e,
      cos(e.turnTo) * speed,
      sin(e.turnTo) * speed,
      ENEMIES[e.kind].radius + 3,
    );
    if (!moved || random() < dt * 0.35) e.turnTo += PI / 2 + random() * PI;
  } else if (levelIndex !== TUTORIAL && random() < dt * 0.5) e.turnTo += (random() - 0.5) * 2.6;
  turnTowards(e, e.turnTo, 3 * dt);
}

// notifications keep their distance and shoot. Returns false if it has to chase you instead
function shootAtPlayer(e, sees, far, angle, dt) {
  if (!sees || far >= 520) {
    e.cooldown = max(e.cooldown, 0.3);
    return false;
  }
  if (e.cooldown <= 0) {
    const aimed = e.a + (random() - 0.5) * 0.1;
    spawnBullet({ from: e, ahead: 20, angle: aimed, muzzle: e.a, speed: 430, life: 3 });
    e.cooldown = (0.72 + random() * 0.35) * hardness.fire;
    sfx('toast');
  }
  if (far > 210 && e.cooldown < 0.4) stepBy(e, cos(angle) * 50 * dt, sin(angle) * 50 * dt, 12);
  else if (far < 130) stepBy(e, -cos(angle) * 60 * dt, -sin(angle) * 60 * dt, 12);
  return true;
}

const WIND_UP = { spin: 0.1, capt: 0.28 }; // seconds before a hit; the rest take 0.17

// everyone else hits you when you are close. Returns false if it has to chase you first
function hitPlayer(e, sees, far, angle, dt) {
  const { radius } = ENEMIES[e.kind];
  if (e.wind > 0) {
    e.wind -= dt;
    if (e.wind <= 0) {
      if (far < radius + 30 && sees) killPlayer(angle);
      e.cooldown = 0.35;
    }
    return true;
  }
  if (!sees || far >= radius + 20 || e.cooldown > 0) return false;
  e.wind = (WIND_UP[e.kind] || 0.17) * hardness.wind;
  return true;
}

function chasePlayer(e, sees, far, dt) {
  const { speed, radius } = ENEMIES[e.kind];
  const straight = sees && lineOfSight(e.x, e.y, player.x, player.y, 13);
  const target = straight ? [player.x, player.y] : nextStepToPlayer(e);
  if (!target) return;
  const angle = atan2(target[1] - e.y, target[0] - e.x);
  if (!sees) turnTowards(e, angle, 8 * dt);
  if (far > radius + 10) {
    const step = speed * hardness.v * dt;
    stepBy(e, cos(angle) * step, sin(angle) * step, 12);
  }
  // do not stand on each other
  for (const other of enemies) {
    if (other === e) continue;
    const dx = e.x - other.x;
    const dy = e.y - other.y;
    const gap = hypot(dx, dy) || 1;
    if (gap < (radius + ENEMIES[other.kind].radius) * 0.85)
      stepBy(e, (dx / gap) * 70 * dt, (dy / gap) * 70 * dt, 12);
  }
}
