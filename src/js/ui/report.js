// The grade at the end of a level.
function scoreRun() {
  const { total, t, used, best, slams, score, kills } = run;
  const bonus = {
    time: max(0, Math.round((total * 7 - t) * 60)),
    variety: (used.size - 1) * 600,
    chain: best * 300,
    slams: slams * 500,
  };
  const sum = score + bonus.time + bonus.variety + bonus.chain + bonus.slams;
  // a fair score for this many enemies: just over half of one unbroken chain
  const par = ((total * (total + 1)) / 2) * 430 * 0.55 + total * 300;
  const rows = [
    [`Processes closed, ${kills}`, score],
    [`Longest chain, x${best}`, bonus.chain],
    [`Closed by slam or squeeze, ${slams}`, bonus.slams],
    [`Ways of closing, ${used.size}`, bonus.variety],
    [`Time, ${t.toFixed(1)} s`, bonus.time],
  ];
  return { sum, rows, grade: gradeFor(sum / par) };
}

function gradeFor(ratio) {
  if (ratio > 1.7) return 'A+';
  if (ratio > 1.15) return 'A';
  if (ratio > 0.7) return 'B';
  if (ratio > 0.4) return 'C';
  return 'D';
}

function showReport() {
  state = 'result';
  music.mode = 0;
  const { sum, rows, grade } = scoreRun();
  const old = save.best[levelIndex];
  if (!run.cheat) {
    if (!old || sum > old.s) save.best[levelIndex] = { s: sum, g: grade };
    saveGame();
  }
  const number = (n) => n.toLocaleString('en');
  const row = ([label, value]) => `<tr><td>${label}</td><td>${number(value)}</td></tr>`;
  const best = old && sum <= old.s ? ` (best ${number(old.s)})` : '';
  const isLast = levelIndex === LEVEL_COUNT - 1;
  openDialog(
    [`${LEVELS[levelIndex].name}: closed`],
    `<div class="gr">${grade}</div>
    <h2>Session report</h2>
    ${run.cheat ? '<p><b>Cheats were on, so this grade is not saved.</b></p>' : ''}
    <table class="sc"><tbody>${rows.map(row).join('')}${row([`<b>Total</b>${best}`, sum])}</tbody></table>
    ${scrapHtml(levelIndex)}
    ${buttonRow(
      isLast
        ? mainButton('Finish', 'data-e')
        : mainButton('Next message', `data-l="${levelIndex + 1}"`),
      button('Play again', 'data-p'),
      button('Menu', 'data-t'),
    )}`,
  );
}
