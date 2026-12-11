// Bullets and thrown weapons.

// from: who shoots. ahead: how far in front of it the bullet starts, in the direction of muzzle.
function spawnBullet({
  from,
  ahead = 0,
  angle,
  muzzle = angle,
  speed,
  life = 2,
  mine = false,
  kind,
}) {
  const x = from.x + cos(muzzle) * ahead;
  const y = from.y + sin(muzzle) * ahead;
  // no shooting through a wall you are standing against
  for (let d = 2; d < ahead; d += 2)
    if (!isFloor(from.x + cos(muzzle) * d, from.y + sin(muzzle) * d, 2)) return;
  if (!mine) speed *= hardness.bul;
  const el = makeEl(mine ? 'bul' : 'bad');
  bullets.push({
    x,
    y,
    a: angle,
    vx: cos(angle) * speed,
    vy: sin(angle) * speed,
    mine,
    kind,
    t: life,
    el,
  });
}

function updateBullets(dt) {
  for (const b of [...bullets]) {
    b.t -= dt;
    if (b.t > 0 && !moveBullet(b, dt)) continue;
    b.el.remove();
    bullets.splice(bullets.indexOf(b), 1);
  }
}

// moves in small steps, so nothing is skipped. Returns true when it has hit something
function moveBullet(b, dt) {
  const steps = Math.ceil((hypot(b.vx, b.vy) * dt) / 3.5);
  for (let i = 0; i < steps; i++) {
    b.x += (b.vx * dt) / steps;
    b.y += (b.vy * dt) / steps;
    if (!isFloor(b.x, b.y, 2)) return true;
    if (!b.mine && distance(player, b) < PLAYER_R + 3) {
      killPlayer(b.a);
      return true;
    }
    const e = b.mine && enemies.find((e) => distance(e, b) < ENEMIES[e.kind].radius + 5);
    if (e) {
      bulletHits(b, e);
      return true;
    }
  }
  return false;
}

function bulletHits(b, e) {
  if (!isBlocked(e, b.a)) return damage(e, isDown(e) ? 9 : 1, b.kind, b.a);
  sfx('dry');
  wakeUp(e);
  floatText(e.x, e.y - 30, 'Blocked');
}

const isFlying = (item) => item.vx || item.vy;

function updateThrownItems(dt) {
  for (const item of items) {
    if (!isFlying(item)) continue;
    item.t -= dt;
    for (let i = 0; i < 3 && isFlying(item); i++) {
      const x = item.x + (item.vx * dt) / 3;
      const y = item.y + (item.vy * dt) / 3;
      if (item.t <= 0 || !isFloor(x, y, 8)) land(item);
      else {
        item.x = x;
        item.y = y;
        updateRoom(item);
      }
    }
    const e =
      isFlying(item) && enemies.find((e) => distance(e, item) < ENEMIES[e.kind].radius + 12);
    if (e) itemHits(item, e);
  }
  for (const item of items) if (item.gone) item.el.remove();
  items = items.filter((item) => !item.gone);
}

function itemHits(item, e) {
  sfx('slam');
  if (isBoss(e)) damage(e, 2, 'throw');
  else if (cheats.god) kill(e, 'throw', atan2(item.vy, item.vx));
  else knockDown(e);
  land(item);
}

// an empty gun breaks when it lands
function land(item) {
  item.vx = item.vy = 0;
  if (WEAPONS[item.kind].gun && !item.ammo) item.gone = true;
}
