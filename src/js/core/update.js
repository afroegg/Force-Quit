// One step of the game.
function update(dt) {
  clock += dt;
  if (isActive() && updateRun(dt)) return;
  if (state !== 'pause' && state !== 'msg')
    for (const e of [...enemies]) if (enemies.includes(e)) updateEnemy(e, dt);
  updateBullets(dt);
  updateThrownItems(dt);
  updateDebris(dt);
  updateEffects(dt);
}

// returns true when this was the last step of the level
function updateRun(dt) {
  if (cheats.god || cheats.all) run.cheat = true;
  if (state === 'play') run.t += dt;
  updatePlayer(dt);
  if (run.chain) {
    run.chainTime -= dt;
    if (run.chainTime <= 0) {
      run.chain = 0;
      drawHud();
    }
  }
  flowTimer -= dt;
  if (flowTimer <= 0) {
    flowTimer = 0.14;
    buildFlow();
  }
  if (state === 'play' && windows.some((w) => w.hostile)) updateRamming(dt);
  if (run.next > 0 && (run.next -= dt) <= 0) {
    finishTutorialStep();
    return true;
  }
  if (exitEl && distance(player, centerOf(exitEl.w)) < 30) {
    if (levelIndex === TUTORIAL) finishTutorialStep();
    else showReport();
    return true;
  }
  music.mode = state === 'clear' ? 0 : enemies.some((e) => e.s === 'hot') ? 2 : 1;
  updateTips();
  return false;
}
