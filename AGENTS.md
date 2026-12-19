# Sopilka Notes

Practice games for the sopilka (Ukrainian flute) and for ear training. TypeScript, Vite, Canvas 2D. No framework.

## Build & Run

Uses **bun** as the package manager and script runner.

```
bun install           # install dependencies
bun run dev           # vite dev server
bun run build         # tsc && vite build
bun test              # unit tests in tests/
bun run tsc --noEmit  # type-check only
```

Deployed to GitHub Pages at `/sopilka-notes/` (base path in `vite.config.ts`). The workflow runs the tests, then the build.

## Dependencies

- **pitchy** — pitch detection from microphone audio
- **@tonaljs/tonal** — music theory (scales, note names, MIDI)
- **firebase** — leaderboard backend. Loaded only when the player turns on "Compete"; does nothing without the `VITE_*` env vars.

## Games

| Game | Input | Entry |
| --- | --- | --- |
| Monster Defense | sopilka + microphone | `src/micGame.ts` + `src/game/BattleEngine.ts` |
| Sheet Music | sopilka + microphone | `src/micGame.ts` + `src/game/SheetEngine.ts` |
| Up or Down | buttons, piano sound | `src/ear/earGame.ts` (`directionGame`) |
| Find the Note | buttons, piano sound | `src/ear/earGame.ts` (`findGame`) |

`src/tuner.ts` is not a game: it shows the note that the sopilka plays, how true it is, and its fingering.

## Look

Soft pastel stickers: lilac ground, dark ink text, pastel cards with a darker edge below. The palette is the CSS variables at the top of `src/style.css`; `COLORS` in `src/render/draw.ts` repeats it for the canvas.

- `src/fonts/` — Nunito (SIL Open Font License), shipped with the site. No request goes to a font server. Nunito has no flat or sharp sign, so `signs.woff` adds them under the same family name; `make_signs.py` builds it (`uv run --no-project --with fonttools python src/fonts/make_signs.py src/fonts/signs.woff`).
- `src/icons.ts` — every icon, as inline SVG line drawings. Do not use emoji or symbol characters for icons: they look different on every device.
- `src/audio/sfx.ts` — short synthesized sounds for answers and results. They must not play while the microphone listens, because the pitch detector would hear them as notes. `buzz` vibrates the phone; that is the only feedback during a sopilka game.
- All interface text is in `src/i18n.ts`, in Ukrainian and English. The Ukrainian text addresses the player as "ти".

## Architecture

`src/main.ts` — home screen (one card per game), the setup screen of the sopilka games, language switch, help. `src/progress.ts` counts the points of each day (one per note hit or right answer) for the daily goal and the streak of days on the home screen. Settings live in localStorage under `sopilka-*`.

### Ear training (`src/ear/`)

- `scheduler.ts` — pure logic shared by all games:
  - `Staircase`: N correct answers in a row move one level harder, one mistake moves one level easier.
  - `ReviewQueue`: a missed item returns 3 rounds later; answered right, once more 10 rounds later; answered wrong, the cycle restarts.
  - `recordAnswer` / `pickWeighted`: miss counts per item, saved between visits, so weak items are picked more often.
- `rounds.ts` — pure round generation. The level tables (`DIRECTION_LEVELS`, `FIND_LEVELS`) are here. An item stores only the shape of a round (interval and direction, or candidate offsets); the actual notes are picked anew each time, so a repeated item cannot be answered from memory.
- `earGame.ts` — the DOM screen that runs either game from an `EarGame` description.
- `src/audio/Piano.ts` — plays the samples in `public/piano/` (one per minor third, C3–C6, named by MIDI number; Salamander Grand Piano, CC BY 3.0). Other notes, fractional ones included, are made by playback rate.

### Sopilka games

```
Sopilka → Mic → AudioEngine.getBuffer()
  → PitchEngine.update() → frequency → MIDI → lock (stable for 120 ms within 35 cents)
    → onLock → engine.play(midi, gameClock)
      → renderSheet() / renderBattle() → canvas
```

- `src/audio/AudioEngine.ts` — microphone with the browser's speech processing turned off. `stop()` releases the microphone.
- `src/audio/PitchEngine.ts` — pitchy on each frame. A note locks after it stays stable for `LOCK_MS`; the lock is time-based so that it does not depend on the screen refresh rate. Also runs the optional per-note calibration.
- `src/micGame.ts` — starts the microphone, runs calibration once and saves it (`sopilka-calibration`), owns the frame loop, pause, results and cleanup. The **game clock** stops while paused; engines and renderers only ever see game-clock time.
- `src/game/Score.ts` — points, combo, lives, shared by both engines.
- `src/game/NotePicker.ts` — picks the next note; uses `ReviewQueue` so that missed notes come back soon, and avoids the same note twice in a row.
- `src/game/SheetEngine.ts` — notes scroll right to left. Wait mode stops at x=120. Scroll speed and note density follow a `Staircase`.
- `src/game/BattleEngine.ts` — monsters walk in from the sides to the player; difficulty grows with kills; 3 lives. After every 20 hits a boss comes that needs 3 notes in a row.
- `src/render/stage.ts` — a canvas that fills its container and handles device pixel ratio.
- `src/render/draw.ts` — shared drawing: staff, note, fingering hint, HUD.
- `src/render/sheet.ts`, `src/render/battle.ts` — one render function per mode.

### Music theory

`src/music/MusicEngine.ts` builds `ScaleNote`s (MIDI, name, fixed-do solfege, staff position; position 0 is the bottom staff line) for a key and MIDI range. `src/music/fingerings.ts` maps MIDI 72–96 to 10 hole states (2 back + 8 front; 1 closed, 0 open, 0.5 half).

## Key concepts

- The sopilka's range starts at C5 (MIDI 72). The default range is one octave from the tonic; "full range" is two octaves from C5.
- Leaderboard names come from other players. They are written with `textContent`, never as HTML.
- Event times in the engines use `-Infinity` for "has not happened".
