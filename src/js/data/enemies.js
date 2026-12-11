// speed: pixels per second. grunt: slams can kill it. turn: how fast it turns, if not the usual 12.
const ENEMIES = {
  popup: { hp: 1, speed: 158, radius: 16, points: 400, grunt: true },
  toast: { hp: 1, speed: 105, radius: 15, points: 500 }, // Notification
  modal: { hp: 3, speed: 78, radius: 26, points: 800 }, // Dialog
  spin: { hp: 1, speed: 262, radius: 14, points: 500 }, // Spinner
  capt: { hp: 1, speed: 95, radius: 18, points: 700, turn: 1.7 }, // Captcha
  fork: { hp: 1, speed: 130, radius: 18, points: 300 }, // Chain mail
  av: { hp: 16, speed: 0, radius: 44, points: 3500, boss: true }, // Antivirus
  sys: { hp: 24, speed: 0, radius: 44, points: 5000, boss: true }, // System update
};
