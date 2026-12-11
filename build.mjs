// Joins everything in src/ into the one-file game, index.html.
// Run: node build.mjs
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

// The files share one scope, like one long script. Data comes first; main.js starts the game, so it comes last.
const SCRIPTS = [
  'setup',

  'data/levels',
  'data/tutorial',
  'data/weapons',
  'data/enemies',
  'data/cursors',
  'data/rules',
  'data/story',

  'core/save',
  'core/cheats',
  'core/state',
  'core/elements',
  'core/level',
  'core/update',

  'world/geometry',
  'world/doors',
  'world/move-window',
  'world/resize-window',
  'world/minimize',
  'world/drag',
  'world/slams',
  'world/ramming',
  'world/pathfinding',

  'fight/player',
  'fight/enemies',
  'fight/enemy-ai',
  'fight/bosses',
  'fight/bullets',
  'fight/executions',
  'fight/effects',

  'ui/draw',
  'ui/hud',
  'ui/tips',
  'ui/dialog',
  'ui/screens',
  'ui/tutorial-steps',
  'ui/report',
  'ui/letter',
  'ui/keyboard',
  'ui/pointer',

  'sound/synth',
  'sound/effects',
  'sound/music',

  'core/check-levels',
  'core/hooks',
  'core/main',
];

const STYLES = ['font', 'base', 'desk', 'windows', 'entities', 'overlay', 'dialogs', 'taskbar'];

const read = (file) =>
  fs.readFileSync(new URL('src/' + file, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

export function build() {
  const css = STYLES.map((name) => read(`styles/${name}.css`)).join('');
  const js = SCRIPTS.map((name) => `// ---- ${name}.js\n` + read(`js/${name}.js`)).join('\n');
  return read('page.html')
    .replace('<!--CSS-->', () => css)
    .replace('<!--JS-->', () => `{\n${js}}\n`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  fs.writeFileSync(new URL('index.html', import.meta.url), build());
  console.log('index.html built');
}
