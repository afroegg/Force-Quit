// What the automated tests can see and do. The game itself never uses this.

window.forceQuit = {
  get s() {
    return {
      st: state,
      li: levelIndex,
      me: player,
      ens: enemies,
      wins: windows,
      doors,
      items,
      buls: bullets,
      run,
      camx: cameraX,
      camy: cameraY,
      scale,
      exit: exitEl,
      spent: usedLinks,
      stage: tutorialStep,
      grab,
      save,
    };
  },
  ok: isFloor,
  los: lineOfSight,
  brief: showBriefing,
  play: startLevel,
  checkLevels,
  moveWin: moveWindow,
  link: linkDoors,
  setStage: (n) => (tutorialStep = n),
  cornerAt,
  hardness: hardnessOf,
  setHardness: (h) => (hardness = h),
};
