// The menu screens: title, how to play, the message before a level, and pause.
function titleLine() {
  if (save.end === 'sent') return 'Sent. Mara is typing.';
  if (save.end === 'closed') return 'The desktop is clean. You could always open it again.';
  return "You are a cursor. Every room is a window. Close everything inside, and if you don't like the floor plan, drag it.";
}

function levelButton(level, i) {
  const act = i % 5 ? '' : `<b class="act">${ACTS[i / 5]}</b>`;
  const grade = save.best[i]?.g || (isUnlocked(i) ? 'New' : 'Locked');
  const disabled = isUnlocked(i) ? '' : 'disabled';
  return `${act}<button data-l="${i}" style="--lc:${level.colors[0]}" ${disabled}>${level.name}<small>${grade}</small></button>`;
}

function showTitle() {
  state = 'title';
  music.mode = 0;
  loadLevel(nextLevel());
  const hasPlayed = clearedCount() || save.tut;
  const buttons = hasPlayed
    ? [
        mainButton('Continue', `data-l="${nextLevel()}"`),
        button('Tutorial', `data-l="${TUTORIAL}"`),
      ]
    : [mainButton('Start', `data-l="${TUTORIAL}"`), button('Skip tutorial', 'data-l="0"')];
  if (clearedCount()) buttons.push(button('The letter', 'data-w'));
  buttons.push(button('How to play', 'data-h'), executionsButton());
  openDialog(
    ['forcequit.exe', 'v3.0'],
    `<h1>Force Quit</h1>
    <p>${titleLine()}</p>
    <div class="lv">${LEVELS.slice(0, LEVEL_COUNT).map(levelButton).join('')}</div>
    ${buttonRow(...buttons)}`,
  );
}

const HOW_TO_PLAY = [
  ['W A S D', 'Move'],
  ['Left click', 'Attack with what you hold. A bare click only knocks down.'],
  [
    'F, or click, on the downed',
    'Execute. It pays extra, but you can be hit while you do it. G switches the animation off.',
  ],
  ['Right click or E', 'Pick up a tool, or throw the one you hold'],
  ['Drag a title bar', 'Move that window. Space grabs the window under the pointer.'],
  [
    'Touching windows',
    'Share a door. Each pair connects only once: pull them apart and that link is gone for good.',
  ],
  [
    'Fast contact',
    'A slam. Popups right at the edge close if it is very fast, popups nearby fall over, tougher ones are stunned only right at the edge. Bosses do not care.',
  ],
  ['Jiggle a window', 'Stuns everyone inside. Costs a lot of grip.'],
  [
    'Drag a corner',
    'Resize that window. Stretch it to reach another, or squeeze it as small as it goes: shut fast, it closes popups caught at the wall and stuns the rest. Once per window.',
  ],
  [
    'Q, or double-click a title bar',
    'Minimize that window for 4 seconds. Nothing in it moves, and nothing gets in or out. Once per window.',
  ],
  ['Grip', 'Dragging spends it. Closing things refills it.'],
  ['R, M, Esc', 'Restart, mute, pause'],
  ['On a phone', 'Left half moves, right half aims and attacks, title bars drag.'],
];

// back: where the Back button goes, title or pause
function showHowTo(back) {
  const rows = HOW_TO_PLAY.map(([what, text]) => `<dt>${what}</dt><dd>${text}</dd>`);
  openDialog(
    ['readme.txt'],
    `<h2>How to play</h2>
    <dl class="keys">${rows.join('')}</dl>
    ${buttonRow(mainButton('Back', `data-b="${back}"`))}`,
  );
}

const icon = (path) =>
  `<svg viewBox="0 0 26 26" aria-hidden="true"><path d="${path}" fill="currentColor"/></svg>`;

function cursorPicker() {
  const choices = CURSORS.map((c, i) => {
    const disabled = cheats.all || i <= clearedCount() ? '' : 'disabled';
    const pressed = save.cur === c.id;
    return `<button class="cu" data-c="${c.id}" aria-pressed="${pressed}" ${disabled}>${icon(c.icon)}${c.name}</button>`;
  });
  const more = clearedCount() < 4 ? ' Clear a level to unlock another.' : '';
  return `<p class="pick">Choose a cursor</p>
    <div class="cus">${choices.join('')}</div>
    <p id="perk">${CURSORS.find((c) => c.id === save.cur).perk}${more}</p>`;
}

function showBriefing(i) {
  state = 'msg';
  loadLevel(i);
  music.mode = 1;
  const { name, message } = LEVELS[i];
  const isTutorial = i === TUTORIAL;
  const place = isTutorial ? 'Tutorial' : `${ACTS[(i / 5) | 0]}, ${i + 1} of ${LEVEL_COUNT}`;
  openDialog(
    ['1 new message', place],
    `<h2>${message[0]}</h2>
    <p>${message[1]}</p>
    ${isTutorial ? '' : cursorPicker()}
    ${buttonRow(mainButton(isTutorial ? 'Start' : 'Open ' + name, 'data-p'), button('Back', 'data-t'))}`,
  );
}

function startLevel() {
  closeDialog();
  loadLevel(levelIndex);
  state = 'play';
  $('#dead').style.display = 'none';
  music.mode = 1;
  deskEl.focus();
}

function pause() {
  if (!isActive()) return;
  const was = state;
  state = 'pause';
  grab = null;
  firing = tapped = false;
  music.mode = 0;
  const buttons = [mainButton('Resume', `data-r="${was}"`), button('Restart level', 'data-p')];
  if (levelIndex === TUTORIAL) buttons.push(button('Skip step', 'data-k'));
  buttons.push(
    executionsButton(),
    button('How to play', 'data-h="pause"'),
    button('Quit to menu', 'data-t'),
  );
  openDialog(['Paused'], `<h2>${LEVELS[levelIndex].name} is waiting</h2>${buttonRow(...buttons)}`);
  dialogEl.dataset.was = was;
}
