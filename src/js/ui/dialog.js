// The box in the middle of the screen: how it is built, and what its buttons do.

// header: one or two bits of text. body: html
function openDialog(header, body) {
  const bar = header.map((text) => `<span>${text}</span>`).join('');
  dialogEl.innerHTML = `<div class="box"><header>${bar}</header><div class="in">${body}</div></div>`;
  dialogEl.classList.add('on');
  dialogEl.scrollTop = 0;
  showTip('');
  $('#dead').style.display = 'none';
  moveStick = aimStick = null;
  drawStick('#s1');
  drawStick('#s2');
  setTimeout(() => dialogEl.querySelector('.go')?.focus({ preventScroll: true }), 30);
}

function closeDialog() {
  dialogEl.classList.remove('on');
  dialogEl.innerHTML = '';
  deskEl.focus();
}

// action: one of the attributes in BUTTONS below. main: the blue one
const button = (label, action, main = false) =>
  `<button class="bt${main ? ' go' : ''}" ${action}>${label}</button>`;
const mainButton = (label, action) => button(label, action, true);
const buttonRow = (...buttons) => `<div class="row">${buttons.join('')}</div>`;

const executionsLabel = () => `Executions: ${save.exe ? 'on' : 'off'}`;
const executionsButton = () => button(executionsLabel(), `data-x aria-pressed="${save.exe}"`);

function toggleExecutions() {
  save.exe = !save.exe;
  saveGame();
}

// what a button does, by its attribute: data-l="3" opens level 3
const BUTTONS = {
  l: (value) => openLevel(+value),
  p: () => startLevel(),
  r: (value) => resume(value),
  t: () => showTitle(),
  h: (value) => showHowTo(value || 'title'),
  b: (value) => goBack(value),
  w: () => showLetter(),
  e: () => showFinalChoice(),
  f: (value) => showEnding(value === '1'),
  k: () => skipTutorialStep(),
  c: (value) => chooseCursor(value),
  x: (value, el) => {
    toggleExecutions();
    el.textContent = executionsLabel();
    el.setAttribute('aria-pressed', save.exe);
  },
};

dialogEl.addEventListener('click', (e) => {
  const el = e.target.closest('button');
  if (!el) return;
  startAudio();
  sfx('pick');
  const action = Object.keys(BUTTONS).find((name) => name in el.dataset);
  BUTTONS[action]?.(el.dataset[action], el);
});

function openLevel(index) {
  tutorialStep = 0;
  if (index === 0 && !clearedCount()) {
    save.tut = true;
    saveGame();
  }
  showBriefing(index);
}

function resume(previousState) {
  closeDialog();
  state = previousState;
  lastTip = '';
  if (state === 'clear') showTip('Everything is closed. Go back to Desktop and shut down.');
}

// from How to play: to the pause menu, or to the title
function goBack(where) {
  if (where !== 'pause') return showTitle();
  state = dialogEl.dataset.was;
  pause();
}

function chooseCursor(id) {
  save.cur = id;
  saveGame();
  for (const el of dialogEl.querySelectorAll('.cu'))
    el.setAttribute('aria-pressed', el.dataset.c === id);
  $('#perk').textContent = CURSORS.find((c) => c.id === id).perk;
}
