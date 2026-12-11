// Going from one step of the tutorial to the next.
const EXECUTE_STEP = 2; // skipped if executions are switched off

function finishTutorialStep() {
  const { need, miss } = TUTORIAL_STEPS[tutorialStep];
  const excused = tutorialStep === EXECUTE_STEP && !save.exe;
  if (need && !need() && !excused) {
    // cleared, but not with the thing this step teaches: again
    loadLevel(levelIndex);
    state = 'play';
    const how = touch ? 'press Execute. ' : 'press F. ';
    run.say = miss + (tutorialStep === EXECUTE_STEP ? how : '');
    return;
  }
  if (tutorialStep < TUTORIAL_STEPS.length - 1) {
    tutorialStep++;
    loadLevel(levelIndex);
    state = 'play';
    music.mode = 1;
    return;
  }
  showTutorialDone();
}

function skipTutorialStep() {
  closeDialog();
  if (tutorialStep === TUTORIAL_STEPS.length - 1) return showTutorialDone();
  tutorialStep++;
  startLevel();
}

function showTutorialDone() {
  state = 'result';
  music.mode = 0;
  save.tut = true;
  saveGame();
  openDialog(
    ['Tutorial: closed'],
    `<h2>You have the job</h2>
    <p>You also collect cursors: one per level you clear, and you choose one before each level.
    Every level ends in a grade, from D to A+. Chains, executions and variety pay best.</p>
    ${buttonRow(mainButton('Open Inbox', 'data-l="0"'), button('Menu', 'data-t'))}`,
  );
}
