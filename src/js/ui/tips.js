// The line of help at the top of the screen.
const learned = {}; // what you have already done: move, pick, drag, kill, slam
let lastTip = '';

function showTip(text) {
  if (text === lastTip) return;
  lastTip = text;
  tipEl.textContent = text;
}

function updateTips() {
  if (state === 'play') showTip(currentTip());
}

function currentTip() {
  if (levelIndex === TUTORIAL) {
    const step = TUTORIAL_STEPS[tutorialStep];
    return `${tutorialStep + 1}/${TUTORIAL_STEPS.length}: ${run.say || ''}${step.tip()}`;
  }
  const cutOff = findCutOff();
  if (cutOff) return `No connection left to reach ${cutOff}. Press R to restart.`;
  if (levelIndex === 0) return firstLevelTip();
  return (run.t < 5 && LEVELS[levelIndex].tip) || '';
}

// the first level teaches as you go
function firstLevelTip() {
  if (!learned.move) return touch ? 'Drag on the left half to move.' : 'Move with W A S D.';
  if (!learned.pick)
    return touch
      ? 'Stand on Delete and press Pick up.'
      : 'Stand on Delete and right-click to pick it up.';
  if (!learned.drag) return 'Drag a window by its title bar until it touches another one.';
  if (!learned.kill && !doors.length)
    return 'Windows that touch open a door. Join Desktop and Inbox.';
  if (!learned.kill)
    return touch
      ? 'A door opened. Drag on the right half to attack.'
      : 'A door opened. Left-click to attack. One hit kills, both ways.';
  if (!learned.slam)
    return 'Drag fast to slam a window into another. Popups near the new door go down. Each pair connects only once.';
  return '';
}

// the name of a window with enemies that no chain of unused connections can reach any more
let cutOffKey = '';
let cutOffName = '';

function findCutOff() {
  if (!usedLinks.size) return '';
  const key = [usedLinks.size, enemies.length, doors.length, player.w.id].join();
  if (key === cutOffKey) return cutOffName; // nothing has changed since last time
  cutOffKey = key;
  const canLink = (a, b) => !usedLinks.has(pairKey(a, b)) && !(a.pinned && b.pinned);
  const reachable = new Set([player.w]);
  for (const a of reachable)
    for (const b of windows)
      if (doors.some((d) => joins(d, a, b)) || canLink(a, b)) reachable.add(b);
  const stranded = enemies.find((e) => !reachable.has(e.w));
  cutOffName = stranded ? stranded.w.el.querySelector('.tb').textContent : '';
  return cutOffName;
}
