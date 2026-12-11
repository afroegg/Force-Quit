// Everything that changes while you play.

// Which screen is up: title, msg, play, clear, dead, pause, result or end.
let state = 'title';
let levelIndex = 0;
let hardness = hardnessOf(0);
let run = null; // score and counters for the current attempt
let player = null;

// What is in the level.
let windows = [];
let doors = [];
let enemies = [];
let items = [];
let bullets = [];
let debris = [];
let effects = [];
let entityLayer; // the page element that holds all of the above, except windows and doors
let exitEl = null; // the green button to walk to
const usedLinks = new Set(); // pairs of windows that have already been connected

// Windows on the move.
let grab = null; // the window you are dragging or resizing
let ramming = null; // the window that is coming for you
let ramTimer = 0;
let keepLinks = false; // true while doors may close without using up their link

// Time.
let clock = 0;
let freeze = 0; // seconds left of the short stop after a hit
let shake = 0;
let flowTimer = 0;
let bossCalledHelp = false;

// Input.
const keys = {};
let touch = false;
let pointerX = 0; // on the screen
let pointerY = 0;
let mouseX = WORLD_W / 2; // in the world
let mouseY = WORLD_H / 2;
let firing = false;
let tapped = false;
let moveStick = null;
let aimStick = null;

// Camera.
let scale = 1;
let cameraX = 0;
let cameraY = 0;

const isActive = () => state === 'play' || state === 'clear';
const isDown = (e) => e.downFor > 0;
const isMinimized = (w) => w.minimizedFor > 0;
const isBoss = (e) => ENEMIES[e.kind].boss;
const pairKey = (a, b) => [a.id, b.id].sort().join();
const doorPair = (door) => pairKey(door.a, door.b);
const joins = (door, a, b) => (door.a === a && door.b === b) || (door.a === b && door.b === a);
const windowById = (id) => windows.find((w) => w.id === id);
