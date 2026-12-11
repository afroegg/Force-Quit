// Progress, kept in the browser. If storage is blocked, the game still works.
let save = { best: [], cur: 'arrow', snd: true, exe: true, tut: false };
const SAVE_KEY = 'forcequit2';
const OLD_SAVE_KEY = 'forcequit1'; // version 1 had five levels, and its last is now the fifteenth

function readSave() {
  const current = JSON.parse(localStorage.getItem(SAVE_KEY));
  if (current) return current;
  const old = JSON.parse(localStorage.getItem(OLD_SAVE_KEY)) || {};
  if (Array.isArray(old.best)) {
    const best = old.best.slice(0, 5);
    old.best = best.slice(0, 4);
    if (best[4]) old.best[LEVEL_COUNT - 1] = best[4];
  }
  return old;
}

const isGrade = (b) => b && ['D', 'C', 'B', 'A', 'A+'].includes(b.g) && Number.isFinite(b.s);

// trust nothing that was stored: copy over only what makes sense
function loadSave() {
  const stored = readSave();
  save.exe = stored.exe !== false;
  save.tut = stored.tut === true;
  save.best = Array.from({ length: LEVEL_COUNT }, (_, i) => {
    const b = stored.best?.[i];
    return isGrade(b) ? { s: b.s, g: b.g } : null;
  });
  const cursor = CURSORS.findIndex((c) => c.id === stored.cur);
  if (cursor > 0 && cursor <= clearedCount()) save.cur = stored.cur;
  save.snd = stored.snd !== false;
  if (['sent', 'closed'].includes(stored.end)) save.end = stored.end;
}

function saveGame() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {}
}

const clearedCount = () => save.best.filter(Boolean).length;
const activeCursor = () => (levelIndex === TUTORIAL ? 'arrow' : save.cur);

function isUnlocked(i) {
  return cheats.all || i === 0 || i === TUTORIAL || !!save.best[i - 1] || !!save.best[i];
}

// the first unlocked level that is not cleared yet
function nextLevel() {
  for (let i = 0; i < LEVEL_COUNT; i++) if (!save.best[i] && isUnlocked(i)) return i;
  return 0;
}

try {
  loadSave();
} catch {}
