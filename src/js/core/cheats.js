// Cheat codes, for debugging: type one anywhere. Kept in memory only, so a reload turns them off.
const CHEAT_CODES = { sudo: 'god', unlock: 'all' };
const CHEAT_NAMES = { god: 'God mode', all: 'Unlock all' };
const cheats = { god: false, all: false };
const cheatsSeen = {};
let typed = '';

function toggleCheat(name) {
  cheats[name] = !cheats[name];
  cheatsSeen[name] = true;
  startAudio();
  sfx(cheats[name] ? 'clear' : 'dry');
  if (run) run.cheat = true;
  if (!cheats.all && CURSORS.findIndex((c) => c.id === save.cur) > clearedCount())
    save.cur = 'arrow';
  for (const id in CHEAT_NAMES) {
    const button = $('#ch-' + id);
    button.hidden = !cheatsSeen[id];
    button.textContent = `${CHEAT_NAMES[id]}: ${cheats[id] ? 'on' : 'off'}`;
    button.setAttribute('aria-pressed', cheats[id]);
  }
  if (state === 'title' && dialogEl.querySelector('.lv')) showTitle();
  else if (state === 'msg') showBriefing(levelIndex);
}

for (const name in CHEAT_NAMES)
  $('#ch-' + name).onclick = () => {
    toggleCheat(name);
    if (!dialogEl.classList.contains('on')) deskEl.focus();
  };

addEventListener('keydown', (e) => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return;
  typed = (typed + e.key.toLowerCase()).slice(-8);
  for (const code in CHEAT_CODES)
    if (typed.endsWith(code)) {
      typed = '';
      toggleCheat(CHEAT_CODES[code]);
    }
});
