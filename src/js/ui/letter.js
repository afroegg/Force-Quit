// The letter you recover line by line, and the two endings.
const scrapHtml = (i) => `<p class="scrap"><b>Recovered from ${LEVELS[i].name}</b>${LETTER[i]}</p>`;

function letterHtml(whole = false) {
  const lines = LETTER.filter((line, i) => whole || save.best[i]);
  return `<div class="page">${lines.map((line) => `<p>${line}</p>`).join('')}</div>`;
}

function showLetter() {
  const found = clearedCount();
  openDialog(
    ['unsent.txt', `${found} of ${LEVEL_COUNT}`],
    `<h2>The letter</h2>
    ${letterHtml()}
    ${found < LEVEL_COUNT ? '<p>The rest is still in there somewhere.</p>' : ''}
    ${buttonRow(mainButton('Back', 'data-b="title"'))}`,
  );
}

function showFinalChoice() {
  state = 'end';
  openDialog(
    ['unsent.txt'],
    `<h2>You kept every scrap</h2>
    <p>The update has stopped. The disk is not empty after all. There is one draft left, and the cursor is on it.</p>
    ${letterHtml(true)}
    ${buttonRow(mainButton('Send it', 'data-f="0"'), button('Close it', 'data-f="1"'))}`,
  );
}

function showEnding(closed) {
  save.end = closed ? 'closed' : 'sent';
  saveGame();
  const body = closed
    ? `<h2>Closed</h2>
      <p>The draft shuts without a sound. The desktop is clean now, the way Front Desk wanted. In the morning somebody turns the computer off.</p>`
    : `<h2>Sent</h2>
      <p>Nothing happens for a while. The cursor waits in the corner. Then, at 3:12 a.m., the last window opens by itself.</p>
      <p><b>Mara is typing.</b></p>`;
  openDialog(
    [closed ? 'Desktop' : 'Outbox'],
    body + buttonRow(mainButton('Back to menu', 'data-t')),
  );
}
