// The player: moving, attacking, picking up and dying.
function updatePlayer(dt) {
  player.cooldown -= dt;
  if (player.safeFor > 0) player.safeFor -= dt;
  if (player.execution) updateExecution(dt);
  else {
    movePlayer(dt);
    aimPlayer();
  }
  updateMinimized(dt);
  updateDrag(dt);
  if (!grab) player.grip = min(100, player.grip + 11 * dt);
  const stickFiring = aimStick && hypot(aimStick.dx, aimStick.dy) > 26;
  if (state === 'play' && !player.execution && (firing || tapped || stickFiring)) {
    playerAttack();
    if (player.weapon !== 'auto' && !aimStick) firing = false; // one click, one attack
  }
  tapped = false;
}

// which way the keys or the stick point, at most 1 long
function moveInput() {
  if (moveStick && hypot(moveStick.dx, moveStick.dy) > 8) {
    const far = max(45, hypot(moveStick.dx, moveStick.dy));
    return [moveStick.dx / far, moveStick.dy / far];
  }
  const dx = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0);
  const dy = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0);
  const long = max(1, hypot(dx, dy));
  return [dx / long, dy / long];
}

function movePlayer(dt) {
  const [dx, dy] = moveInput();
  if (!dx && !dy) return;
  const { x, y } = player;
  stepBy(player, dx * PLAYER_SPEED * dt, dy * PLAYER_SPEED * dt, PLAYER_R);
  learned.move = true;
  // corner assist: slide into a doorway you are just missing
  const slide = 109.2 * dt;
  if (abs(dx) > 0.5 && player.x === x) {
    const off = [4, -4, 9, -9, 15, -15].find((o) =>
      isFloor(x + sign(dx) * 5, player.y + o, PLAYER_R),
    );
    if (off) stepBy(player, 0, sign(off) * slide, PLAYER_R);
  } else if (abs(dy) > 0.5 && player.y === y) {
    const off = [4, -4, 9, -9, 15, -15].find((o) =>
      isFloor(player.x + o, y + sign(dy) * 5, PLAYER_R),
    );
    if (off) stepBy(player, sign(off) * slide, 0, PLAYER_R);
  }
}

function aimPlayer() {
  if (aimStick && hypot(aimStick.dx, aimStick.dy) > 10) player.a = atan2(aimStick.dy, aimStick.dx);
  else if (!touch) player.a = atan2(mouseY - player.y, mouseX - player.x);
}

function playerAttack() {
  if (player.cooldown > 0) return;
  if (WEAPONS[player.weapon].gun) fireGun();
  else swing();
}

function fireGun() {
  const gun = WEAPONS[player.weapon];
  if (player.ammo <= 0) {
    sfx('dry');
    player.cooldown = 0.25;
    if (!player.toldEmpty) {
      player.toldEmpty = true;
      floatText(player.x, player.y - 26, 'Empty. Throw it');
    }
    return;
  }
  player.ammo--;
  player.cooldown = gun.cooldown;
  for (let i = 0; i < (gun.pellets || 1); i++)
    spawnBullet({
      from: player,
      ahead: 16,
      angle: player.a + (random() - 0.5) * 2 * gun.spread,
      muzzle: player.a,
      speed: 900 * (gun.pellets ? 0.85 + random() * 0.3 : 1),
      life: gun.life,
      mine: true,
      kind: player.weapon,
    });
  shake = max(shake, gun.pellets ? 9 : 3);
  sfx(gun.pellets ? 'spray' : 'shot');
  const inEarshot = connectedRooms(player.w);
  for (const e of enemies) if (e.s === 'idle' && inEarshot.has(e.w)) wakeUp(e);
  drawHud();
}

function swing() {
  const { reach, cooldown } = WEAPONS[player.weapon];
  player.cooldown = cooldown;
  sfx('swing');
  const x = player.x + cos(player.a) * reach * 0.6;
  const y = player.y + sin(player.a) * reach * 0.6;
  showBox(x, y, reach * 0.95, 0.09);
  for (const e of [...enemies]) if (canSwingAt(e) && hitBySwing(e) === 'stop') return;
}

function canSwingAt(e) {
  const { reach, arc } = WEAPONS[player.weapon];
  const far = distance(e, player);
  if (far > reach + ENEMIES[e.kind].radius * 0.7) return false;
  const off = abs(angleDiff(atan2(e.y - player.y, e.x - player.x), player.a));
  if (far > 24 && off > arc) return false;
  return lineOfSight(player.x, player.y, e.x, e.y);
}

function hitBySwing(e) {
  const a = atan2(e.y - player.y, e.x - player.x);
  const bare = player.weapon === 'click' && activeCursor() !== 'caret';
  const shrugOff = (text) => {
    floatText(e.x, e.y - 30, text);
    sfx('dry');
    wakeUp(e);
  };
  if (isDown(e)) {
    if (!bare) return kill(e, player.weapon, a);
    startExecution(e);
    return 'stop';
  }
  if (isBlocked(e, a)) shrugOff('Blocked');
  else if (isBoss(e)) damage(e, 1, player.weapon, a);
  else if (e.kind === 'modal' && !cheats.god) shrugOff('Are you sure?');
  else if (bare && !cheats.god) knockDown(e);
  else kill(e, player.weapon, a);
}

// pick up what is at your feet, or throw what you hold
function pickUpOrThrow() {
  if (!isActive() || player.execution) return;
  const { weapon, ammo } = player;
  const held = weapon !== 'click';
  const found = itemInReach();
  if (found) {
    items.splice(items.indexOf(found), 1);
    found.el.remove();
    const empty = WEAPONS[weapon].gun && !ammo;
    if (held && !empty) addItem(weapon, player.w, player.x, player.y, ammo);
    equip(found.kind, found.ammo);
    sfx('pick');
    learned.pick = true;
  } else if (held) {
    const item = addItem(weapon, player.w, player.x, player.y, ammo);
    item.vx = cos(player.a) * 720;
    item.vy = sin(player.a) * 720;
    item.t = 0.55;
    equip('click');
    sfx('swing');
  }
  drawHud();
}

function itemInReach() {
  let nearest = null;
  let best = 44;
  for (const item of items) {
    const far = distance(item, player);
    if (isMinimized(item.w) || isFlying(item) || far >= best) continue;
    nearest = item;
    best = far;
  }
  return nearest;
}

const DEATH_NOTES = [
  'Unsaved changes were lost.',
  'It happens to every cursor.',
  'They got the last word.',
  'You stood still.',
  'Try moving the wall.',
  'Executions take time. They noticed.',
];

// a: the angle the hit came from
function killPlayer(a) {
  if (state !== 'play' || cheats.god) return;
  if (player.shield) {
    player.shield = false;
    player.safeFor = 1;
    shake = 12;
    sfx('slam');
    floatText(player.x, player.y - 24, 'Retrying');
    return;
  }
  if (player.safeFor > 0) return;
  state = 'dead';
  player.el.style.display = 'none';
  spawnShards(player, a, 16);
  paintStain(player.w, player.x, player.y, a);
  shake = 16;
  sfx('die');
  grab = null;
  music.mode = 0;
  const note = DEATH_NOTES[(random() * DEATH_NOTES.length) | 0];
  $('#dead').style.display = 'block';
  $('#deadt').textContent = `${touch ? 'Tap' : 'Click or press R'} to restart. ${note}`;
}
