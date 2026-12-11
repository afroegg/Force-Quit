// The keyboard.
const hasModifier = (e) => e.ctrlKey || e.metaKey || e.altKey;

// what each key does, once per press
const KEY_ACTIONS = {
  e: () => pickUpOrThrow(),
  f: () => startExecution(),
  g: () => {
    toggleExecutions();
    floatText(player.x, player.y - 26, executionsLabel().replace(':', ''));
  },
  q: () => minimize(windows.find(underPointer)),
  m: () => toggleMute(),
  p: () => pause(),
  escape: () => pause(),
  ' ': () => {
    if (!grab) grabUnderPointer();
  },
};

addEventListener('keydown', (e) => {
  if (dialogEl.classList.contains('on')) return dialogKey(e);
  if (hasModifier(e)) return;
  const key = e.key.toLowerCase();
  if (key === ' ' || key.startsWith('arrow')) e.preventDefault(); // these would scroll the page
  if (!e.repeat) {
    if (key === 'r' && (isActive() || state === 'dead')) return startLevel();
    KEY_ACTIONS[key]?.();
  }
  keys[key] = true;
});

function dialogKey(e) {
  const key = e.key.toLowerCase();
  if (e.repeat && (key === ' ' || key === 'enter')) e.preventDefault();
  else if (key === 'escape') dialogEl.querySelector('[data-r],[data-b],[data-t]')?.click();
  else if (key === 'm' && !e.repeat && !hasModifier(e)) toggleMute();
  else if (key === 'tab') {
    // stay inside the dialog
    e.preventDefault();
    const buttons = [...dialogEl.querySelectorAll('button:enabled')];
    const next = buttons.indexOf(document.activeElement) + (e.shiftKey ? -1 : 1);
    buttons[(next + buttons.length) % buttons.length]?.focus();
  }
}

addEventListener('keyup', (e) => {
  const key = e.key.toLowerCase();
  keys[key] = false;
  if (key === ' ' && grab?.pointerId === undefined) grab = null;
});

addEventListener('blur', () => {
  for (const key in keys) keys[key] = false;
  pause();
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
});
