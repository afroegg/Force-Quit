// How enemies find you: a grid that knows how many steps each spot is from the player.
const CELL = 20;
const GRID_W = WORLD_W / CELL;
const GRID_H = WORLD_H / CELL;
let flowField;

function buildFlow() {
  const open = new Uint8Array(GRID_W * GRID_H);
  for (let y = 0; y < GRID_H; y++)
    for (let x = 0; x < GRID_W; x++)
      open[y * GRID_W + x] = isFloor(x * CELL + 10, y * CELL + 10, 12) ? 1 : 0;

  flowField = new Int16Array(GRID_W * GRID_H).fill(-1); // -1: cannot be reached
  const queue = startCells(open);
  for (const cell of queue) flowField[cell] = 0;
  for (const cell of queue) {
    const x = cell % GRID_W;
    const neighbours = [cell + GRID_W, cell - GRID_W];
    if (x < GRID_W - 1) neighbours.push(cell + 1);
    if (x > 0) neighbours.push(cell - 1);
    for (const n of neighbours)
      if (n >= 0 && n < open.length && open[n] && flowField[n] < 0) {
        flowField[n] = flowField[cell] + 1;
        queue.push(n);
      }
  }
}

// the open cells nearest to the player
function startCells(open) {
  const cx = (player.x / CELL) | 0;
  const cy = (player.y / CELL) | 0;
  for (let r = 0; r < 3; r++) {
    const cells = [];
    for (let y = max(0, cy - r); y <= min(GRID_H - 1, cy + r); y++)
      for (let x = max(0, cx - r); x <= min(GRID_W - 1, cx + r); x++)
        if (open[y * GRID_W + x]) cells.push(y * GRID_W + x);
    if (cells.length) return cells;
  }
  return [];
}

// where an enemy should head next, or null if it cannot reach you
function nextStepToPlayer(e) {
  const cx = (e.x / CELL) | 0;
  const cy = (e.y / CELL) | 0;
  let best = Infinity;
  let target = null;
  for (let y = max(0, cy - 1); y <= min(GRID_H - 1, cy + 1); y++)
    for (let x = max(0, cx - 1); x <= min(GRID_W - 1, cx + 1); x++) {
      const steps = flowField[y * GRID_W + x];
      if (steps < 0 || (x === cx && y === cy)) continue;
      const tx = x * CELL + 10;
      const ty = y * CELL + 10;
      const diagonal = x !== cx && y !== cy;
      if (diagonal && (!isFloor(tx, e.y, 12) || !isFloor(e.x, ty, 12))) continue; // would clip a corner
      const score = steps + (hypot(tx - e.x, ty - e.y) / CELL) * 0.5;
      if (score < best) {
        best = score;
        target = [tx, ty];
      }
    }
  return target;
}
