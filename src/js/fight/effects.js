// Things that fly, float and stain. None of it changes the fight.
const INK = '#14101c';
const PAPER = '#fffdf6';
const BLUE = '#1447ff';
const GUTS = ['{', '}', ';', '0', '1', '404', 'NaN', 'null', '</>', '?!'];
const levelColor = () => LEVELS[levelIndex].colors[3];

function spawnDebris(from, angle, speed, t, look) {
  const vx = cos(angle) * speed;
  const vy = sin(angle) * speed;
  debris.push({ x: from.x, y: from.y, w: from.w, vx, vy, turn: random() * 6, t, ...look });
}

function spawnShards(from, angle, count) {
  const colors = [PAPER, levelColor(), BLUE, '#ffe23d'];
  for (let i = 0; i < count && debris.length < 110; i++) {
    const el = makeEl('deb');
    const color = colors[i % 4];
    el.style.background = color;
    const spread = angle + (random() - 0.5) * 2;
    spawnDebris(from, spread, 120 + random() * 380, 0.35 + random() * 0.3, { el, color });
  }
}

function spawnGuts(from, count) {
  const colors = [INK, levelColor(), BLUE, PAPER];
  for (let i = 0; i < count && debris.length < 130; i++) {
    const el = makeEl('deb gut');
    const text = GUTS[(random() * GUTS.length) | 0];
    const color = colors[i % 4];
    el.textContent = text;
    el.style.color = color;
    spawnDebris(from, random() * 6.28, 160 + random() * 420, 0.4 + random() * 0.35, {
      el,
      color,
      text,
    });
  }
}

function updateDebris(dt) {
  const friction = 0.94 ** (dt * 60);
  for (const d of [...debris]) {
    d.t -= dt;
    const x = d.x + d.vx * dt;
    const y = d.y + d.vy * dt;
    if (isFloor(x, y, 3)) {
      d.x = x;
      d.y = y;
    }
    d.vx *= friction;
    d.vy *= friction;
    d.turn += 9 * dt;
    if (d.t > 0) continue;
    paintDebris(d);
    d.el.remove();
    debris.splice(debris.indexOf(d), 1);
  }
}

// it comes to rest: draw it on the floor
function paintDebris(d) {
  const w = windows.find((w) => insideWindow(w, d.x, d.y, 0));
  if (!w) return;
  const { paint } = w;
  paint.save();
  paint.translate(d.x - w.x, d.y - w.y);
  paint.rotate(d.turn);
  if (d.text) {
    paint.fillStyle = d.color;
    paint.font = '22px "Jersey 10",monospace';
    paint.fillText(d.text, -6, 6);
  } else {
    paint.fillStyle = INK;
    paint.fillRect(-6, -5, 12, 10);
    paint.fillStyle = d.color;
    paint.fillRect(-4, -3, 8, 6);
  }
  paint.restore();
}

// splash the floor, and leave a crossed-out box where it happened
function paintStain(w, x, y, angle, big, withBox = true) {
  const { paint } = w;
  const snapTo = (n) => ((n / 4) | 0) * 4; // in blocks of 4 px, to match the lettering
  paint.fillStyle = levelColor();
  paint.globalAlpha = 0.85;
  for (let i = 0; i < (big ? 60 : 26); i++) {
    const a = angle + (random() - 0.5) * 1.6;
    const far = random() * random() * (big ? 170 : 105);
    const size = 4 + ((random() * 4) | 0) * 4;
    paint.fillRect(snapTo(x - w.x + cos(a) * far), snapTo(y - w.y + sin(a) * far), size, size);
  }
  paint.globalAlpha = 1;
  if (!withBox) return;
  paint.save();
  paint.translate(x - w.x, y - w.y);
  paint.rotate(angle + 0.4);
  paint.fillStyle = PAPER;
  paint.strokeStyle = INK;
  paint.lineWidth = 3;
  paint.fillRect(-16, -13, 32, 26);
  paint.strokeRect(-16, -13, 32, 26);
  paint.beginPath();
  paint.moveTo(-8, -6);
  paint.lineTo(8, 6);
  paint.moveTo(8, -6);
  paint.lineTo(-8, 6);
  paint.stroke();
  paint.restore();
}

function floatText(x, y, text) {
  const el = makeEl('fly');
  el.textContent = text;
  effects.push({ el, t: 0.7, x, y, vx: 0, vy: -46 });
}

// a dashed box: a swing, or the shock of a slam
function showBox(x, y, size, t) {
  const el = makeEl('mq');
  setSize(el, size, size);
  effects.push({ el, t, x: x - size / 2, y: y - size / 2, vx: 0, vy: 0 });
}

const slamRing = (x, y) => showBox(x, y, 150, 0.14);

function updateEffects(dt) {
  for (const f of effects) {
    f.t -= dt;
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    if (f.t <= 0) f.el.remove();
  }
  effects = effects.filter((f) => f.t > 0);
}
