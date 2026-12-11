// The tutorial: each step is a tiny level that teaches one thing.
// tip: the help shown. need: what you must have done. miss: what to say if you did not. goTo: the window to walk to
const TUTORIAL_STEPS = [
  {
    tip: () =>
      touch
        ? 'Drag on the left half of the screen to move. Walk through the door to the green mark.'
        : 'Move with W A S D. Walk through the door to the green mark.',
    windows: [
      ['home', 'Desktop', 330, 250, 300, 260, 'line'],
      ['b', 'Next door', 630, 250, 300, 260, 'dots'],
    ],
    enemies: [],
    items: [],
    goTo: 'b',
  },
  {
    tip: () =>
      player.weapon === 'click' && !learned.pick
        ? 'Stand on Delete and ' + (touch ? 'press Pick up.' : 'right-click to pick it up.')
        : (touch ? 'Aim and attack with the right half.' : 'Get close and left-click.') +
          ' One hit kills, both ways. Its arrow shows where it is looking, so come from behind.',
    windows: [['home', 'Desktop', 340, 200, 600, 360, 'line']],
    enemies: [['popup', 'home', 480, 180]],
    items: [['del', 'home', 150, 90]],
  },
  {
    tip: () =>
      enemies.some((e) => e.downFor > 0)
        ? 'It is down while the yellow bar lasts. Stand next to it and ' +
          (touch ? 'press Execute.' : 'press F to execute it.')
        : 'Pick up Delete, then ' +
          (touch ? 'press the button' : 'right-click') +
          ' again to throw it at the popup. A bare click knocks it down too.',
    windows: [['home', 'Desktop', 340, 200, 600, 360, 'check']],
    enemies: [['popup', 'home', 480, 180]],
    items: [['del', 'home', 150, 90]],
    need: () => run.used.has('execute'),
    miss: 'Closed, but not executed. Knock it down first, then ',
  },
  {
    tip: () =>
      'Yellow chips are guns. Notifications shoot: hide behind the block. The SURE? dialog ignores swings and takes three bullets.',
    windows: [
      ['home', 'Shooting range', 240, 160, 800, 440, 'grid', '', [[380, 150, 60, 130, 'text']]],
    ],
    enemies: [
      ['toast', 'home', 660, 110],
      ['modal', 'home', 660, 340],
    ],
    items: [
      ['send', 'home', 120, 100],
      ['send', 'home', 120, 340],
    ],
  },
  {
    tip: () =>
      !doors.length
        ? 'Drag a title bar until two windows touch. Any two windows can connect only ONCE, so choose. Dragging uses the blue Grip bar.'
        : 'Linked! Go in and close it.',
    windows: [
      ['home', 'Desktop', 120, 260, 300, 240, 'line'],
      ['b', 'Far room', 760, 240, 340, 280, 'dots'],
    ],
    enemies: [['popup', 'b', 240, 140]],
    items: [['del', 'home', 200, 60]],
  },
  {
    tip: () =>
      !doors.length
        ? 'Now SLAM it: throw a window hard into the other. Popups right at the edge close. Popups a bit further fall over. Tougher ones only get stunned, right at the edge.'
        : run.slam
          ? 'Good slam. Finish what is left before it gets up.'
          : 'Too gentle, that was not a slam. Press R to try again.',
    windows: [
      ['home', 'Desktop', 120, 240, 300, 260, 'line'],
      ['b', 'Slam me', 720, 240, 420, 260, 'diag'],
    ],
    enemies: [
      ['popup', 'b', 22, 110],
      ['modal', 'b', 40, 170],
      ['popup', 'b', 85, 90],
    ],
    items: [
      ['send', 'home', 200, 60],
      ['del', 'home', 200, 200],
    ],
    need: () => run.slam,
    miss: 'That was not a slam. Throw the window harder. ',
  },
  {
    tip: () =>
      !run.jiggled
        ? 'Grab the Shake me window and jiggle it quickly, side to side. It never kills, but everyone inside is stunned. It eats a lot of grip.'
        : 'Stunned! Connect, get in, and finish them.',
    windows: [
      ['home', 'Desktop', 120, 240, 300, 260, 'line'],
      ['b', 'Shake me', 560, 240, 380, 260, 'check'],
    ],
    enemies: [
      ['popup', 'b', 100, 100],
      ['toast', 'b', 280, 170],
    ],
    items: [
      ['del', 'home', 200, 60],
      ['send', 'home', 200, 200],
    ],
    need: () => run.jiggled,
    miss: 'You never jiggled it. ',
  },
  {
    tip: () =>
      !usedLinks.size
        ? 'These two are linked. Pull the windows apart to shut them out.'
        : 'That link is gone for good. Use the spare window as a bridge to reach them.',
    windows: [
      ['home', 'Desktop', 100, 250, 260, 220, 'line'],
      ['b', 'Them', 360, 250, 280, 220, 'diag'],
      ['c', 'Spare window', 760, 540, 320, 160, 'dots'],
    ],
    enemies: [
      ['popup', 'b', 230, 60],
      ['popup', 'b', 230, 170],
    ],
    items: [['cut', 'home', 60, 60]],
    need: () => usedLinks.size,
    miss: 'You did not break the link. Pull the windows apart first. ',
  },
  {
    tip: () =>
      run.squeezed
        ? 'Squeezed! Connect and finish the rest. Stretching a window the same way can reach a far room.'
        : 'Windows have a corner you can drag. Pull the marked corner of Squeeze me inward, FAST, until it stops. Popups caught at the wall close. Once per window.',
    windows: [
      ['home', 'Desktop', 120, 240, 300, 260, 'line'],
      ['b', 'Squeeze me', 560, 220, 400, 280, 'check'],
    ],
    enemies: [
      ['popup', 'b', 375, 90],
      ['popup', 'b', 70, 200],
    ],
    items: [['del', 'home', 200, 60]],
    need: () => run.squeezed,
    miss: 'You never squeezed it. Pull the corner in fast, all the way. ',
  },
  {
    tip: () =>
      run.minimized
        ? 'Frozen for 4 seconds. Get ready, or fight someone else. It works once per window.'
        : (touch ? 'Double-tap' : 'Double-click') +
          ' the title bar of Noisy to minimize it' +
          (touch ? '.' : ', or point at it and press Q.') +
          ' Nothing inside can move, and nothing gets in or out.',
    windows: [
      ['home', 'Desktop', 200, 260, 320, 260, 'line'],
      ['b', 'Noisy', 520, 240, 360, 280, 'dots'],
    ],
    enemies: [
      ['toast', 'b', 250, 70],
      ['toast', 'b', 250, 220],
    ],
    items: [
      ['send', 'home', 100, 50],
      ['del', 'home', 100, 210],
    ],
    need: () => run.minimized,
    miss: 'You never minimized it. ',
  },
  {
    tip: () =>
      'Striped windows are pinned and never move. Yellow flashing ones will ram you: grab it to stop it, or be ready. Last one!',
    windows: [
      ['home', 'Desktop', 120, 240, 300, 240, 'line'],
      ['p', 'Pinned', 520, 60, 300, 160, 'grid', 'p'],
      ['h', 'Hostile', 860, 320, 300, 220, 'diag', 'a'],
    ],
    enemies: [
      ['popup', 'h', 80, 80],
      ['popup', 'h', 220, 150],
    ],
    items: [['send', 'home', 200, 60]],
  },
];

let tutorialStep = 0;

// It is kept after the real levels, and shows whichever step you are on.
const TUTORIAL = LEVEL_COUNT;
LEVELS.push({
  name: 'Tutorial',
  colors: ['#0fa59a', '#ffe9f2', '#ffd3e4', '#1d4ed8'],
  root: 45,
  message: [
    'Front Desk',
    'Welcome to the night shift. Eleven quick things, then the desktop is yours. You can die here as often as you like.',
  ],
  get windows() {
    return TUTORIAL_STEPS[tutorialStep].windows;
  },
  get enemies() {
    return TUTORIAL_STEPS[tutorialStep].enemies;
  },
  get items() {
    return TUTORIAL_STEPS[tutorialStep].items;
  },
});
