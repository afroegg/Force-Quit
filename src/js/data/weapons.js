// reach: pixels. arc: half the swing, in radians. cooldown: seconds. spread: radians. life: seconds a bullet flies.
const WEAPONS = {
  click: { name: 'Click', reach: 44, arc: 1, cooldown: 0.28 },
  del: { name: 'Delete', reach: 62, arc: 1.25, cooldown: 0.34 },
  cut: { name: 'Cut', reach: 50, arc: 0.9, cooldown: 0.17 },
  send: { name: 'Send', ammo: 9, cooldown: 0.2, gun: true, spread: 0.02 },
  spray: {
    name: 'Spray',
    ammo: 5,
    cooldown: 0.62,
    gun: true,
    spread: 0.24,
    pellets: 8,
    life: 0.34,
  },
  auto: { name: 'Autofill', ammo: 28, cooldown: 0.075, gun: true, spread: 0.09 },
};
