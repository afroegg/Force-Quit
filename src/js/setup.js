// Shared shortcuts: page elements, sizes, and a little maths.
const $ = (selector) => document.querySelector(selector);
const { hypot, atan2, cos, sin, PI, min, max, abs, random, sign } = Math;

const WORLD_W = 1280;
const WORLD_H = 760;
const TITLE_BAR = 26; // height of a window's title bar
const PLAYER_R = 13; // the player's radius

const deskEl = $('#desk');
const worldEl = $('#world');
const dialogEl = $('#dlg');
const tipEl = $('#tip');

const motionQuery = matchMedia('(prefers-reduced-motion:reduce)');
let reducedMotion = motionQuery.matches;
motionQuery.addEventListener?.('change', () => (reducedMotion = motionQuery.matches));

const clamp = (value, low, high) => (value < low ? low : value > high ? high : value);
const angleDiff = (a, b) => atan2(sin(a - b), cos(a - b));
const distance = (a, b) => hypot(a.x - b.x, a.y - b.y);
