// Puts everything where it belongs on the screen, once per frame.
function draw(dt) {
  drawCamera(dt);
  drawPlayer();
  enemies.forEach(drawEnemy);
  items.forEach(drawItem);
  for (const b of bullets) setPos(b.el, b.x, b.y, b.a);
  for (const d of debris) setPos(d.el, d.x, d.y, d.turn);
  for (const f of effects) setPos(f.el, f.x, f.y);
  drawExecutionHint();
  drawWindows();
  if (exitEl) {
    const { x, y } = centerOf(exitEl.w);
    setPos(exitEl, x, y);
  }
  drawPointer();
  $('#hg i').style.transform = `scaleX(${player.grip / 100})`;
}

function drawCamera(dt) {
  const viewW = deskEl.clientWidth;
  const viewH = deskEl.clientHeight;
  const onTitle = state === 'title';
  const fit = min(viewW / WORLD_W, viewH / WORLD_H);
  const fill = max(viewW / WORLD_W, viewH / WORLD_H);
  scale = onTitle ? fill * 0.98 : max(fit, viewW < 600 ? 0.62 : 0.72);

  // look at the player, and a little towards the pointer
  const lean = touch ? 0 : 0.22;
  const x = onTitle ? WORLD_W / 2 : player.x + clamp((mouseX - player.x) * lean, -110, 110);
  const y = onTitle ? WORLD_H / 2 : player.y + clamp((mouseY - player.y) * lean, -80, 80);
  const toX = cameraOffset(viewW, x, WORLD_W);
  const toY = cameraOffset(viewH, y, WORLD_H);
  const far = abs(toX - cameraX) + abs(toY - cameraY) > 500;
  // hold still while the window you stand in is dragged, or the pointer would run away with it
  const ease = grab?.w === player.w ? 0 : far ? 1 : 1 - 0.88 ** (dt * 60);
  cameraX += (toX - cameraX) * ease;
  cameraY += (toY - cameraY) * ease;
  if (!touch) pointerToWorld();

  const shaking = reducedMotion ? 0 : shake;
  const shakeX = cameraX + (random() - 0.5) * shaking;
  const shakeY = cameraY + (random() - 0.5) * shaking;
  worldEl.style.transform = `translate(${shakeX}px,${shakeY}px) scale(${scale})`;
  const beat = reducedMotion ? 0 : music.beat();
  const tilt = reducedMotion ? -9 : -9 + sin(clock * 0.4) * 1.5;
  $('#wall').style.transform = `rotate(${tilt}deg) scale(${1 + beat * 0.018})`;
}

// centre the world if it fits, else keep its edges off the screen
function cameraOffset(view, target, world) {
  const size = world * scale;
  return view >= size ? (view - size) / 2 : clamp(view / 2 - target * scale, view - size, 0);
}

function drawPlayer() {
  const { el, execution } = player;
  setPos(el, player.x, player.y);
  const jab = execution ? sin((execution.t / 0.18) * 2 * PI - 0.8) * 11 : 0;
  el.children[0].style.transform = `rotate(${player.a}rad) translateX(${jab.toFixed(1)}px)`;
  el.classList.toggle('shield', player.shield);
  const blink = player.safeFor > 0 && (reducedMotion || ((clock * 14) | 0) % 2);
  el.style.opacity = blink ? 0.4 : 1;
}

function drawEnemy(e) {
  const { el } = e;
  const hot = e.s === 'hot';
  const winding = e.wind > 0;
  setPos(el, e.x, e.y);
  el.classList.toggle('hot', hot && !isDown(e));
  el.classList.toggle('wind', winding);
  if (isDown(e))
    el.style.setProperty('--dn', ((e.downFor / (e.downTotal || 1)) * 100).toFixed(0) + '%');
  const still = isDown(e) || reducedMotion || e.kind === 'spin';
  const wobble = still ? 0 : sin(clock * (hot ? 22 : 7) + e.x) * (hot ? 0.12 : 0.05);
  const swell = !winding ? 1 : e.kind === 'spin' ? 1.35 : 1.25;
  el.children[0].style.transform = `rotate(${wobble}rad) scale(${swell})`;
  // the arrow that shows where it looks
  const out = ENEMIES[e.kind].radius + (isBoss(e) ? 20 : 12);
  const nose = el.lastElementChild;
  nose.style.transform = `translate(${cos(e.a) * out}px,${sin(e.a) * out}px) rotate(${e.a}rad)`;
}

function drawItem(item) {
  const turn = isFlying(item) ? (clock * 22).toFixed(2) : 0;
  const x = item.x.toFixed(1);
  const y = (item.y - 11).toFixed(1);
  item.el.style.transform = `translate(${x}px,${y}px) translateX(-50%) rotate(${turn}rad)`;
}

function drawExecutionHint() {
  const near = state === 'play' && !player.execution ? nearestDowned() : null;
  for (const e of enemies) e.el.classList.toggle('exable', e === near);
  $('#xbtn').style.display = touch && near ? 'block' : 'none';
}

function drawWindows() {
  for (const w of windows) {
    const isSpent = !!grab && grab.w !== w && usedLinks.has(pairKey(grab.w, w));
    w.el.classList.toggle('hold', grab?.w === w);
    w.el.classList.toggle('spent', isSpent);
  }
  // in dark levels you only see the rooms you are connected to
  const lit = LEVELS[levelIndex].dark && state !== 'clear' ? connectedRooms(player.w) : null;
  const unlit = (w) => !!lit && !lit.has(w);
  for (const w of windows) w.el.classList.toggle('dim', unlit(w));
  for (const o of [...enemies, ...items]) {
    o.el.style.visibility = unlit(o.w) ? 'hidden' : '';
    o.el.classList.toggle('gone', isMinimized(o.w));
  }
}

// the shape of the mouse pointer says what a click would do
function drawPointer() {
  const hovering = !grab && !touch && isActive();
  const onCorner = grab ? grab.resizing : hovering && !!cornerAt(mouseX, mouseY);
  deskEl.classList.toggle('grab', !!grab);
  deskEl.classList.toggle('corner', onCorner);
  deskEl.classList.toggle('overbar', hovering && !onCorner && !!titleBarAt(mouseX, mouseY));
}
