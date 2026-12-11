// The two bosses.

// Antivirus: sprays a spiral for 2.8 seconds, then rests.
function updateAntivirus(e, sees, dt) {
  if (!sees) {
    e.phase = 0;
    e.cooldown = max(e.cooldown, 0.4);
    return;
  }
  e.phase = (e.phase || 0) + dt;
  if (e.phase % 4.4 >= 2.8 || e.cooldown > 0) return;
  e.spiral = (e.spiral || 0) + 0.43;
  const arms = e.hp <= 8 ? 3 : 2;
  for (let i = 0; i < arms; i++)
    spawnBullet({ from: e, ahead: 46, angle: e.spiral + (i * 2 * PI) / arms, speed: 215, life: 4 });
  e.cooldown = 0.15;
  sfx('tick');
}

// System update: two fans of three bullets, then a ring of twelve. Faster at half health, when it calls for help.
function updateSystem(e, sees, angle) {
  const hurt = e.hp <= 12;
  if (hurt && !bossCalledHelp) {
    bossCalledHelp = true;
    const spots = [
      [40, 60],
      [380, 60],
      [210, 350],
    ];
    for (const [x, y] of spots) wakeUp(addEnemy('spin', e.w, e.w.x + x, e.w.y + y));
    floatText(e.x, e.y - 60, 'Retrying');
  }
  if (!sees || e.cooldown > 0) return;
  e.shots = (e.shots || 0) + 1;
  sfx('toast');
  if (e.shots % 3 === 0) {
    const turn = random();
    for (let i = 0; i < 12; i++)
      spawnBullet({ from: e, angle: turn + (i * PI) / 6, speed: 250, life: 4 });
    e.cooldown = hurt ? 1.05 : 1.5;
  } else {
    for (const off of [-0.22, 0, 0.22])
      spawnBullet({ from: e, ahead: 40, angle: angle + off, muzzle: angle, speed: 330, life: 4 });
    e.cooldown = hurt ? 0.65 : 0.95;
  }
}
