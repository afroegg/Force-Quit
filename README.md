# Force Quit

A fast, one-hit-kill browser game. You are a mouse cursor. The rooms are desktop windows, and you can
drag them around in the middle of a fight. An eleven-step tutorial, fifteen levels, two bosses.

The finished game is one file, `index.html`: no libraries, no image or sound files. It is built from `src/`.

## Play

**Play it now: https://afroegg.github.io/Force-Quit/**

Open `index.html` in a browser (Edge, Chrome, Firefox or Safari).

| Do this | With mouse and keyboard | On a phone |
|---|---|---|
| Move | W A S D or arrow keys | Drag on the left half |
| Attack | Left click | Drag on the right half, or tap there |
| Pick up, or throw what you hold | Right click or E | The "Pick up / throw" button |
| Execute a downed enemy | F, or a bare click on it | The "Execute" button |
| Executions on or off | G, or the menu | The menu |
| Move a window | Drag its title bar, or hold Space over it | Drag its title bar |
| Resize a window | Drag its bottom-right corner | Drag its bottom-right corner |
| Minimize a window | Double-click its title bar, or Q over it | Double-tap its title bar |
| Restart | R (or click after you die) | Tap after you die |
| Pause | Esc or P | Menu |
| Mute | M | Sound |

Windows that touch share a door. **Any two windows can connect only once:** pull them apart and that link is gone
for the rest of the level. Linking makes you let go of the window.

- **Slam** (a fast link): a popup right at the edge closes if the slam is very fast, and popups nearby fall over. Tougher enemies are only stunned, and only right at the edge.
- **Jiggle** a window: stuns everyone inside. It never kills, and costs a lot of grip.
- **Resize** a window: stretch it (up to 130%) to reach another, or shrink it (to 60%). Shut fast, the wall closes popups it catches and stuns tougher enemies. Once per window.
- **Minimize** a window: for 4 seconds nothing inside moves, and nothing gets in or out. Costs 25 grip, once per window.
- **Bosses** ignore slams and jiggles. Use bullets, swings or throws.
- **Captchas** block bullets and swings from the front. Throw something, or get behind.
- **Chain mail** splits in two unless you execute it or slam it.

Dragging uses up grip, and closing enemies gives it back.

Grades, the chosen cursor and the sound setting are saved in the browser. If saving is blocked, the game still works.

## Story

Three acts of five levels. Each level cleared recovers one line of a letter, which you can read from the menu, and the
last level ends in a choice. The words are in `src/js/data/story.js` and the
messages in `src/js/data/levels.js`.

## Put it online

GitHub Pages publishes `index.html` on every push to `main`. Run `node build.mjs` before you push.

Upload `index.html` to any static host. Nothing else is needed. The only outside request is one Google Fonts
link for IBM Plex Sans; without it the game uses the system font.

## How the code is organized

Edit the files in `src/`, then run `node build.mjs` to rebuild `index.html`. Do not edit `index.html` itself.

```
src/
  page.html        the page the game is built into
  styles/          how it looks
  js/
    setup.js       shortcuts every file uses
    data/          levels, enemies, weapons, cursors, the story, and the numbers that set the difficulty
    core/          game state, building a level, saving, cheats, and main.js, which starts it all
    world/         windows: moving, resizing, minimizing, slamming, doors, and how enemies find you
    fight/         the player, the enemies, the bosses, bullets, executions and effects
    ui/            menus, the bar at the bottom, tips, keyboard, mouse and touch
    sound/         music and sound effects
tests/
  rules/           every rule of the game, tested with real mouse, keyboard and touch input
  support/         what the tests share
build.mjs          joins src/ into index.html
```

All the scripts share one scope, so any file can use a function from any other without importing it. A new file has to
be added to the list in `build.mjs`.

Short names you will meet: `e` is an enemy, `w` is a window (or a thing's width), `el` is a page element, `a` is an
angle, `s` is an enemy's state (`idle` or `hot`), and `dt` is the seconds since the last frame.

| To change | Open |
|---|---|
| A level | `data/levels.js` |
| The difficulty, slams, grip, time on the floor | `data/rules.js` |
| An enemy's speed or health | `data/enemies.js` |
| A weapon | `data/weapons.js` |
| What an enemy does | `fight/enemy-ai.js`, or `fight/bosses.js` |
| The story | `data/story.js`, and the messages in `data/levels.js` |
| Colours and layout | `styles/` |

## Tests

You need Node 22 or newer and Edge or Chrome. Nothing to install. The tests run the browser hidden.

```
npm test                                              everything (about 12 minutes)
node --test tests/levels.test.mjs                     level data only (instant)
node --test tests/rules/03-combat.test.mjs            one group of rules
npm run bot                                           a bot plays every level 5 times
node tests/frame-rate.mjs                             frame rate; run it with nothing else going on
npm run format                                        tidy the code (downloads Prettier)
```

They use ports from 9462 up. Set `FQ_PORT` to change the first one, `FQ_BROWSER` to use another browser.

## Playtest with people

The bot has perfect aim, so it cannot judge difficulty. These need people:

- [ ] A new player understands that windows can be dragged within 30 seconds
- [ ] A new player finishes level 1 without help
- [ ] Deaths feel like the player's own mistake
- [ ] Players use weapons and slams, not only one of them
- [ ] Level 4's moving windows read as a threat, not a glitch
- [ ] The boss takes more than one attempt
- [ ] Grades spread out, and A+ is rare on a first clear
- [ ] Touch controls are playable on a real phone

## Known problems

- You can use up the connections and cut yourself off. The game says so, and you restart the level.
- Touch was tested in a simulated phone, not a real one. Sound was not tested by ear. Only Edge was tested.

## Credits

Fonts: Jersey 10 (built into `index.html`) and IBM Plex Sans, both under the SIL Open Font License 1.1.
