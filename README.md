# Sopilka Notes
[![Deploy to GitHub Pages](https://github.com/anstadnik/sopilka-notes/actions/workflows/deploy.yml/badge.svg)](https://github.com/anstadnik/sopilka-notes/actions/workflows/deploy.yml)

Browser games for learning the [sopilka](https://en.wikipedia.org/wiki/Sopilka) (Ukrainian flute) and for training your ear.

## Games

### Sopilka games (need a sopilka and a microphone)

Pick a key, press Start, and play. Calibration is optional: turn it on if notes are not detected well. You do it once and the site remembers it.

- **Monster Defense** — monsters approach your character. Each one carries a mini staff with the note that stops it. You have 3 lives, and the monsters speed up as you score. After every 20 hits a boss comes that needs 3 notes in a row.
- **Sheet Music** — notes scroll across a staff from right to left. Wait mode stops until you play the next note; scroll mode keeps moving. The scroll gets faster after a clean run and slower after a mistake.
- **Tuner** — play anything and see the note, how true it is, and its fingering.

In both games a note that you got wrong comes back a few notes later.

### Ear training (no instrument)

- **Up or Down** — two piano notes play. Is the second one higher or lower? The smallest interval shrinks from a fourth down to a half step.
- **Find the Note** — a target note plays, then 3 to 5 numbered notes. Which one is the target? The candidates grow in number and move closer together, down to a half step.

Each session climbs one level per correct answer until the first mistake. After that, two correct answers in a row make the game harder and one mistake makes it easier. A round that you got wrong comes back 3 rounds later with other notes, and once more 10 rounds after you get it right. The level is saved between visits.

## Setup

```
bun install
bun run dev
```

The sopilka games need a microphone. Works best in Chrome/Edge (Web Audio API + getUserMedia).

```
bun test
```

## Build

```
bun run build
bun run preview
```

## Tech stack

- TypeScript + Vite
- Canvas 2D (rendering)
- pitchy (pitch detection)
- @tonaljs/tonal (music theory)

## Credits

Typeface: [Nunito](https://github.com/googlefonts/nunito) by Vernon Adams and others, SIL Open Font License 1.1. The files are in `src/fonts/`.

Piano samples: [Salamander Grand Piano](https://github.com/sfzinstruments/SalamanderGrandPiano) by Alexander Holm, CC BY 3.0. The files in `public/piano/` are shortened mono MP3 copies.

## License

Sprites from [OpenGameArt.org](https://opengameart.org) (CC0) where used.
