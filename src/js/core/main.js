// Starts the game. This file comes last.
let lastFrame = 0;

function onFrame(time) {
  const dt = min(0.034, (time - lastFrame) / 1000 || 0);
  lastFrame = time;
  if (freeze > 0) freeze -= dt;
  else {
    shake *= 0.86 ** (dt * 60);
    if (!['pause', 'msg', 'result', 'end'].includes(state)) update(dt);
  }
  draw(dt);
  requestAnimationFrame(onFrame);
}

drawSoundButton();
touch = matchMedia('(pointer:coarse)').matches;
document.body.classList.toggle('touch', touch);
showTitle();
requestAnimationFrame(onFrame);
