// The mouse and the touch screen.

// where the pointer is on the desk
function deskPoint(e) {
  const r = deskEl.getBoundingClientRect();
  return [e.clientX - r.left, e.clientY - r.top];
}

const toWorld = (x, y) => [(x - cameraX) / scale, (y - cameraY) / scale];

function pointerToWorld() {
  [mouseX, mouseY] = toWorld(pointerX, pointerY);
}

function setTouch(on) {
  touch = on;
  document.body.classList.toggle('touch', on);
}

// buttons and dialogs look after themselves
const isOverButton = (el) => dialogEl.contains(el) || !!el.closest?.('#tbtn,#xbtn,#cheats');

deskEl.addEventListener('pointerdown', (e) => {
  setTouch(e.pointerType === 'touch');
  if (isOverButton(e.target)) return;
  e.preventDefault();
  deskEl.focus();
  startAudio();
  if (state === 'dead') return startLevel();
  if (!isActive()) return;
  if (touch) touchDown(e);
  else mouseDown(e);
});

deskEl.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch') return touchMove(e);
  setTouch(false);
  [pointerX, pointerY] = deskPoint(e);
  pointerToWorld();
});

function onPointerUp(e) {
  if (e.pointerType === 'touch') touchUp(e);
  else if (e.button === 0 || e.type === 'pointercancel') {
    firing = false;
    if (!keys[' ']) grab = null;
  }
}
addEventListener('pointerup', onPointerUp);
addEventListener('pointercancel', onPointerUp);
deskEl.addEventListener('contextmenu', (e) => e.preventDefault());

// ---- mouse
function mouseDown(e) {
  [pointerX, pointerY] = deskPoint(e);
  pointerToWorld();
  if (e.button === 2) return pickUpOrThrow();
  if (e.button) return;
  if (!pressWindow(mouseX, mouseY, pointerX, pointerY)) firing = tapped = true;
}

// Press on a window's corner or title bar, if there is one here. Fingers get more slack.
function pressWindow(worldX, worldY, x, y) {
  const corner = cornerAt(worldX, worldY, touch ? 12 : 4);
  const bar = corner ? null : titleBarAt(worldX, worldY, touch ? 14 : 4);
  if (corner) startGrab(corner, true);
  else if (bar) pressTitleBar(bar, x, y);
  return corner || bar;
}

// once to drag, twice on the same spot to minimize
let lastPress = null;

function pressTitleBar(w, x, y) {
  const time = performance.now();
  const isDouble =
    lastPress?.w === w &&
    time - lastPress.time < 350 &&
    hypot(x - lastPress.x, y - lastPress.y) < 10 &&
    !(lastPress.grab?.moved > 3);
  if (isDouble && state === 'play') {
    lastPress = null;
    minimize(w);
    return;
  }
  startGrab(w);
  lastPress = { w, time, x, y, grab };
}

// ---- touch: the left half of the screen moves, the right half aims
function touchDown(e) {
  const [x, y] = deskPoint(e);
  const [worldX, worldY] = toWorld(x, y);
  try {
    deskEl.setPointerCapture(e.pointerId);
  } catch {}
  if (!grab) {
    const before = [mouseX, mouseY];
    [mouseX, mouseY] = [worldX, worldY];
    if (pressWindow(worldX, worldY, x, y)) {
      if (grab) grab.pointerId = e.pointerId;
      return;
    }
    [mouseX, mouseY] = before;
  }
  const stick = { id: e.pointerId, x, y, dx: 0, dy: 0, time: performance.now() };
  if (x < deskEl.clientWidth / 2) {
    if (moveStick) return;
    moveStick = stick;
    drawStick('#s1', stick);
  } else if (!aimStick) {
    aimStick = stick;
    drawStick('#s2', stick);
  }
}

function touchMove(e) {
  const [x, y] = deskPoint(e);
  if (grab?.pointerId === e.pointerId) [mouseX, mouseY] = toWorld(x, y);
  const pull = (stick, id) => {
    if (stick?.id !== e.pointerId) return;
    stick.dx = x - stick.x;
    stick.dy = y - stick.y;
    drawStick(id, stick);
  };
  pull(moveStick, '#s1');
  pull(aimStick, '#s2');
}

function touchUp(e) {
  if (grab?.pointerId === e.pointerId) grab = null;
  if (moveStick?.id === e.pointerId) {
    moveStick = null;
    drawStick('#s1');
  }
  if (aimStick?.id === e.pointerId) {
    const { x, y, dx, dy, time } = aimStick;
    const isTap = hypot(dx, dy) <= 10 && performance.now() - time < 250;
    if (isTap && e.type === 'pointerup') {
      const [worldX, worldY] = toWorld(x, y);
      player.a = atan2(worldY - player.y, worldX - player.x);
      tapped = true;
    }
    aimStick = null;
    drawStick('#s2');
  }
}

// show a stick under the thumb, or hide it
function drawStick(id, stick) {
  const el = $(id);
  el.style.display = stick ? 'block' : 'none';
  if (!stick) return;
  el.style.transform = `translate(${stick.x}px,${stick.y}px)`;
  const far = max(1, hypot(stick.dx, stick.dy) / 45);
  el.firstChild.style.transform = `translate(${stick.dx / far}px,${stick.dy / far}px)`;
}

function onTouchButton(id, action) {
  $(id).addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    action();
  });
}
onTouchButton('#tbtn', () => pickUpOrThrow());
onTouchButton('#xbtn', () => startExecution());
