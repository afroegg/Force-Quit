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
last level ends in a choice. The words are in `src/js/story.js` and the messages in `src/js/levels.js`.

## Put it online

GitHub Pages publishes `index.html` on every push to `main`. Run `node build.mjs` before you push.

Upload `index.html` to any static host. Nothing else is needed. The only outside request is one Google Fonts
link for IBM Plex Sans; without it the game uses the system font.

## Change how it feels

Edit the files in `src/`, then run `node build.mjs` to rebuild `index.html`. Do not edit `index.html` itself.
Search `src/js/` for the text in the last column.

| Setting | Value | If it feels wrong | Where |
|---|---|---|---|
| Player speed | 248 px/s | Raise it if popups (158 px/s) feel unavoidable | `*248*dt` (twice on one line) |
| How levels get harder | from easy on level 1 to hard on 15 | Flatten it if late levels feel unfair | `hardness=` |
| Melee wind-up | 0.17 s, spinner 0.10 s | Raise it if deaths feel unfair | `e.wind=(` |
| Slam speed | 430 px/s | Lower it if slams feel hard to trigger | `SLAM={v:430` |
| Killing slam speed | 980 px/s | Raise it if slams dominate | `kill:980` |
| How close a slam kills | 36 px | Lower it if slams dominate | `close:36` |
| Time on the floor | 4.5 s, stunned 3.5 s, jiggled 3 s | Raise it for an easier game | `DOWN=` |
| Grip cost | 0.07 per px (Hand cursor 0.035) | Raise it if players never fight by hand | `.035:.07` |
| Resize limits, minimize time and cost | 60% to 130%, 4 s, 25 grip | | `SIZE=` |
| Chain window | 2.6 s | Lower it if everyone gets A+ | `run.ct=2.6` |

Levels are in `levels.js`, the tutorial in `tutorial.js`, and weapons, enemies and cursors in `things.js`.

## Tests

You need Node 22 or newer and Edge or Chrome. Nothing to install. The tests run the browser hidden.

```
node --test tests/levels.mjs    level data: overlaps, walls, counts (instant)
node --test tests/rules.mjs     the rules, with real mouse, keyboard and touch input (10 minutes)
node tests/bot.mjs 5            a bot plays every level 5 times (3 minutes)
node tests/slamonly.mjs         how far slams alone get you
node tests/perf.mjs             frame rate; run it with nothing else going on
```

They use ports 9462 to 9466. Set `FQ_PORT` to change the first one, `FQ_BROWSER` to use another browser.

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

- The bot beats the final boss in about 15 to 20 seconds. If people find it too easy too, raise `sys:{hp:24` in `EN`.
- You can use up the connections and cut yourself off. The game says so, and you restart the level.
- Touch was tested in a simulated phone, not a real one. Sound was not tested by ear. Only Edge was tested.

## Credits

Fonts: Jersey 10 (built into `index.html`) and IBM Plex Sans, both under the SIL Open Font License 1.1.
