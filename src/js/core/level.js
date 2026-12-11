// Building a level from its data.
function loadLevel(index) {
  const level = LEVELS[index];
  levelIndex = index;
  hardness = hardnessOf(index);
  resetState();
  paintDesk(level);
  for (const data of level.windows) addWindow(...data);
  entityLayer = makeEl('', '', worldEl);
  entityLayer.id = 'ents';
  const inWindow = ([kind, id, x, y]) => [
    kind,
    windowById(id),
    windowById(id).x + x,
    windowById(id).y + y,
  ];
  for (const data of level.enemies) addEnemy(...inWindow(data));
  for (const data of level.items) addItem(...inWindow(data));
  addPlayer(windows[0]);
  run = newRun();
  linkDoors();
  for (const d of doors) d.fresh = false;
  placeWindows();
  buildFlow();
  drawHud();
  if (index === TUTORIAL && TUTORIAL_STEPS[tutorialStep].goTo)
    showExit('Go here', windowById(TUTORIAL_STEPS[tutorialStep].goTo));
}

function resetState() {
  worldEl.textContent = '';
  player = grab = exitEl = ramming = null;
  windows = [];
  doors = [];
  enemies = [];
  items = [];
  bullets = [];
  debris = [];
  effects = [];
  usedLinks.clear();
  ramTimer = levelIndex === TUTORIAL ? 2.5 : 6;
  freeze = shake = 0;
  bossCalledHelp = firing = tapped = keepLinks = false;
}

// score and counters for one attempt
function newRun() {
  return {
    t: 0,
    score: 0,
    chain: 0,
    chainTime: 0,
    best: 0,
    kills: 0,
    slams: 0,
    used: new Set(), // ways of closing
    total: enemies.length,
  };
}

function paintDesk(level) {
  const style = document.documentElement.style;
  ['--desk', '--f1', '--f2', '--bar'].forEach((name, i) =>
    style.setProperty(name, level.colors[i]),
  );
  $('#wall').innerHTML = `<b>${(level.name + ' ').repeat(4)}</b>`.repeat(3);
}

function addWindow(id, title, x, y, w, h, floor, flags = '', blocks = []) {
  const pinned = flags.includes('p');
  const hostile = flags.includes('a');
  const blockHtml = blocks.map(
    ([left, top, width, height, kind]) =>
      `<div class="bk ${kind}" style="left:${left}px;top:${top}px;width:${width}px;height:${height}px"></div>`,
  );
  // the canvas holds the stains. It is as big as the window can ever get
  const canvasW = Math.ceil(w * RESIZE.max);
  const canvasH = Math.ceil(h * RESIZE.max);
  const el = makeEl(
    pinned ? 'win pin' : 'win',
    `<div class="tb">${title}<i></i><i></i></div>
    <div class="fl ${floor}"><canvas width="${canvasW}" height="${canvasH}"></canvas>${blockHtml.join('')}</div>
    ${pinned ? '' : '<div class="rz"></div>'}`,
    worldEl,
  );
  setSize(el, w, h + TITLE_BAR);
  const paint = el.querySelector('canvas').getContext('2d');
  windows.push({ id, x, y, w, h, w0: w, h0: h, pinned, hostile, blocks, el, paint });
}

function addPlayer(home) {
  player = {
    x: home.x + home.w * 0.4,
    y: home.y + home.h * 0.5,
    w: home, // the window it is in
    a: 0, // where it points
    weapon: 'click',
    ammo: 0,
    cooldown: 0,
    grip: 100,
    shield: activeCursor() === 'busy',
    el: makeEl('e', '<div class="b"></div><div class="g"></div>'),
  };
  player.el.id = 'me';
  if (activeCursor() === 'cross') equip('send', 14);
}

function addEnemy(kind, w, x, y) {
  const n = enemies.length;
  const a = levelIndex === TUTORIAL ? 0 : random() * 2 * PI;
  const color = ['#1447ff', '#19c24b', '#a02bff'][n % 3];
  const health = ENEMIES[kind].boss ? '<div class="hp" style="--hp:100%"></div>' : '';
  const e = {
    kind,
    w, // the window it is in
    x,
    y,
    a, // where it looks
    turnTo: a,
    hp: ENEMIES[kind].hp,
    s: 'idle', // or 'hot', once it has noticed you
    see: 0, // seconds it has had you in sight
    cooldown: 0.2 + random() * 0.3,
    wind: 0, // seconds until its hit lands
    downFor: 0,
    walk: n % 3 === 1 && !ENEMIES[kind].boss && levelIndex !== TUTORIAL,
    el: makeEl(
      'e ' + (kind === 'av' ? 'sys av' : kind),
      `<div class="b" style="--c:${color}"></div>${health}<div class="nose"></div>`,
    ),
  };
  enemies.push(e);
  return e;
}

// ammo scales with the Crosshair cursor
const ammoFor = (n) => Math.ceil(n * (activeCursor() === 'cross' ? 1.5 : 1));

function addItem(kind, w, x, y, ammo = ammoFor(WEAPONS[kind].ammo || 0)) {
  const { gun, name } = WEAPONS[kind];
  const item = {
    kind,
    w,
    x,
    y,
    ammo,
    vx: 0,
    vy: 0,
    el: makeEl('wp floorwp' + (gun ? ' gun' : ''), name),
  };
  items.push(item);
  return item;
}

function equip(kind, ammo = 0) {
  player.weapon = kind;
  player.ammo = ammo;
  const { gun, name } = WEAPONS[kind];
  player.el.children[1].innerHTML =
    kind === 'click' ? '' : `<div class="wp${gun ? ' gun' : ''}">${name}</div>`;
}

function showExit(label, w) {
  exitEl = makeEl('exit', label, worldEl);
  exitEl.w = w;
}

// nothing left to close
function clearLevel() {
  usedLinks.clear();
  linkDoors();
  for (const d of doors) d.fresh = false;
  state = 'clear';
  music.mode = 0;
  sfx('clear');
  if (levelIndex === TUTORIAL && tutorialStep < TUTORIAL_STEPS.length - 1) {
    run.next = 0.8;
    return;
  }
  showExit('Shut down', windows[0]);
  showTip('Everything is closed. Go back to Desktop and shut down.');
}
