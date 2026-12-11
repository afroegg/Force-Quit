// The numbers that decide how the game feels.
const PLAYER_SPEED = 248;
const DRAG_SPEED = 1500; // the fastest a window can be dragged
const GRIP_COST = 0.07; // grip per pixel dragged
const CHAIN_TIME = 2.6; // seconds to keep a chain going

// Slams: v is the speed that counts as one, kill the speed that closes popups; close and far are pixels from the door.
const SLAM = { v: 430, kill: 980, close: 36, far: 95 };

// Seconds on the floor, by what put you there.
const DOWN = { knock: 4.5, slam: 4.5, stun: 3.5, jiggle: 3 };

// Resizing: smallest and largest size, as a share of the original.
const RESIZE = { min: 0.6, max: 1.3 };

// Minimizing: seconds it lasts, and the grip it costs.
const MINIMIZE = { time: 4, cost: 25 };

// How hard a level is, easy on the first and hard on the last. The tutorial is as easy as the first.
// react: seconds before an enemy notices you. v, bul: speed of enemies and bullets.
// wind, fire: time before a hit, and between shots.
function hardnessOf(level) {
  const t = level >= LEVEL_COUNT ? 0 : level / (LEVEL_COUNT - 1);
  return {
    react: 0.42 - 0.21 * t,
    v: 0.84 + 0.19 * t,
    wind: 1.5 - 0.5 * t,
    fire: 1.35 - 0.38 * t,
    bul: 0.85 + 0.17 * t,
  };
}
