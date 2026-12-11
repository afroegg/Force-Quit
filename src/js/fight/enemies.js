// What happens to enemies: noticing you, falling over, and being closed.
function wakeUp(e) {
  if (e.s === 'hot' || e.downFor > 0) return;
  e.s = 'hot';
  e.cooldown = max(e.cooldown, e.kind === 'toast' ? 0.38 : 0.15);
}

// on the floor for a while. stun: dazed on the spot instead
function knockDown(e, seconds = DOWN.knock, stun = false) {
  if (isBoss(e)) return;
  e.downFor = e.downTotal = seconds;
  e.s = 'hot';
  e.wind = 0;
  e.el.classList.add('down');
  e.el.classList.toggle('stun', stun);
}

// a captcha's shield stops whatever comes at it from the front
function isBlocked(e, angle) {
  if (cheats.god || e.kind !== 'capt' || isDown(e)) return false;
  return abs(angleDiff(e.a, angle + PI)) < 1.05;
}

function damage(e, amount, how, angle = 0) {
  e.hp -= cheats.god ? 999 : amount;
  wakeUp(e);
  if (isBoss(e)) {
    const left = max(0, (e.hp / ENEMIES[e.kind].hp) * 100);
    e.el.children[1].style.setProperty('--hp', left + '%');
  }
  if (e.hp <= 0) return kill(e, how, angle);
  sfx('tick');
  spawnShards(e, angle, 3);
}

// how: what closed it, for the score. angle: which way the bits fly
function kill(e, how, angle) {
  const i = enemies.indexOf(e);
  if (i < 0) return;
  enemies.splice(i, 1);
  e.el.remove();
  scoreKill(e, how);
  showKill(e, angle);
  if (e.kind === 'fork' && !['execute', 'slam'].includes(how)) split(e, angle);
  dropItem(e);
  if (!enemies.length && !exitEl && state === 'play') clearLevel();
  drawHud();
}

function scoreKill(e, how) {
  const wasSlam = how === 'slam' || how === 'squeeze';
  const bonus = wasSlam ? 400 : how === 'execute' ? 300 : 0;
  run.chain++;
  run.chainTime = CHAIN_TIME;
  run.best = max(run.best, run.chain);
  run.kills++;
  run.used.add(how);
  if (wasSlam) run.slams++;
  learned.kill = true;
  const points = (ENEMIES[e.kind].points + bonus) * run.chain;
  run.score += points;
  player.grip = min(100, player.grip + 20);
  floatText(e.x, e.y - 20, `+${points}`);
}

function showKill(e, angle) {
  const big = isBoss(e);
  spawnShards(e, angle, big ? 30 : 8);
  if (big) spawnGuts(e, 24);
  paintStain(e.w, e.x, e.y, angle, big);
  sfx('kill');
  shake = max(shake, big ? 22 : 7);
  freeze = big ? 0.25 : 0.045;
}

// chain mail leaves two popups behind
function split(e, angle) {
  floatText(e.x, e.y, 'Split');
  for (const side of [-1, 1]) {
    const x = e.x - sin(angle) * side * 20;
    const y = e.y + cos(angle) * side * 20;
    const popup = addEnemy('popup', e.w, x, y);
    pushToFloor(popup, 13);
    popup.cooldown = 0.7;
    knockDown(popup, 0.7, true);
    run.total++;
  }
}

function dropItem(e) {
  if (e.kind === 'toast') {
    const ammo = ammoFor(6 + ((random() * 4) | 0));
    addItem(random() < 0.25 ? 'auto' : 'send', e.w, e.x, e.y, ammo);
  } else if (e.kind === 'popup' && random() < 0.16) {
    addItem(random() < 0.5 ? 'del' : 'cut', e.w, e.x, e.y);
  }
}
