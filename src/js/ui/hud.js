// The bar at the bottom of the screen.
function drawHud() {
  const { name, gun } = WEAPONS[player.weapon];
  $('#hw').textContent = gun ? `${name} ${player.ammo}` : name;
  $('#hl').textContent = enemies.length + ' open';
  $('#hc').textContent = 'x' + run.chain;
  $('#hc').classList.toggle('on', run.chain > 1);
  $('#hs').textContent = run.score.toLocaleString('en');
}

function drawSoundButton() {
  $('#bs').textContent = save.snd ? 'Sound' : 'Muted';
  $('#bs').setAttribute('aria-pressed', save.snd);
}

function toggleMute() {
  save.snd = !save.snd;
  saveGame();
  drawSoundButton();
  if (audioCtx) masterGain.gain.value = save.snd ? 0.5 : 0;
}

$('#bm').onclick = () => {
  startAudio();
  if (isActive()) pause();
  else if (state === 'dead') showTitle();
};

$('#bs').onclick = () => {
  startAudio();
  toggleMute();
  deskEl.focus();
};
