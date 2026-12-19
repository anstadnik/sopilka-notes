import { AudioEngine } from "./audio/AudioEngine.ts";
import { PitchEngine } from "./audio/PitchEngine.ts";
import { BUZZ_RIGHT, BUZZ_WRONG, buzz, sfx } from "./audio/sfx.ts";
import { BattleEngine } from "./game/BattleEngine.ts";
import type { Score } from "./game/Score.ts";
import { SheetEngine } from "./game/SheetEngine.ts";
import { t, type TranslationKey } from "./i18n.ts";
import { icon } from "./icons.ts";
import type { MusicEngine } from "./music/MusicEngine.ts";
import { addProgress } from "./progress.ts";
import { renderBattle } from "./render/battle.ts";
import { noteLabel, type View } from "./render/draw.ts";
import { renderSheet } from "./render/sheet.ts";
import { createStage, type Stage } from "./render/stage.ts";

export type MicMode = "sheet" | "battle";

export interface MicGameOptions {
  mode: MicMode;
  /** Number of notes in a sheet session. 0 means endless. */
  sessionLength: number;
  calibrate: boolean;
  onExit(): void;
  /** Called when the player asks for another game with the same settings. */
  onAgain(): void;
  /** Called once when a battle ends, with the final score. */
  onBattleOver(points: number): void;
}

/** The part of a game mode that the loop needs. */
interface Running {
  score: Score;
  update(dt: number, nowMs: number, stage: Stage): void;
  play(midi: number, nowMs: number): void;
  render(stage: Stage, view: View, nowMs: number): void;
  finished(): boolean;
}

const CALIBRATION_KEY = "sopilka-calibration";

export function hasSavedCalibration(): boolean {
  return localStorage.getItem(CALIBRATION_KEY) !== null;
}

export function clearSavedCalibration(): void {
  localStorage.removeItem(CALIBRATION_KEY);
}

// A frame longer than this (a hidden tab, a debugger stop) advances the game by this much only.
const MAX_FRAME_SECONDS = 0.1;

/** Starts a game that listens to the sopilka. Rejects when the microphone is not available. */
export async function startMicGame(root: HTMLElement, music: MusicEngine, options: MicGameOptions): Promise<void> {
  const audio = new AudioEngine();
  await audio.start();
  const pitch = new PitchEngine();
  const abort = new AbortController();
  const { signal } = abort;
  let stage: Stage | null = null;
  let frame = 0;

  function stop(): void {
    abort.abort();
    cancelAnimationFrame(frame);
    stage?.destroy();
    audio.stop();
  }

  function exit(): void {
    stop();
    options.onExit();
  }

  root.innerHTML = `
    <div id="calibration-screen" hidden>
      <div class="result-card">
        <h2>${t("calibration")}</h2>
        <p id="cal-step" class="ear-level"></p>
        <p id="cal-instruction">${t("calPlayAndHold")}</p>
        <div class="progress-bar"><div id="cal-progress" class="progress-fill"></div></div>
        <p id="cal-status" class="hint"></p>
        <p id="cal-detected" class="hint"></p>
      </div>
      <button id="cal-exit" class="game-btn">${icon("back")}${t("menu")}</button>
    </div>
    <div id="game-container" hidden>
      <div class="game-btn-bar">
        <button id="pause-btn" class="game-btn">${icon("pause")}${t("pause")}</button>
        <div id="toggles" class="game-btn-right"></div>
      </div>
      <div id="pause-overlay" class="overlay" hidden>
        <div class="result-card">
          <h2>${t("pause")}</h2>
          <div id="pause-switches"></div>
          <button id="resume-btn" class="primary-btn">${t("resume")}</button>
          <button id="exit-btn" class="game-btn">${t("exitToMenu")}</button>
        </div>
      </div>
      <div id="results-overlay" class="overlay" hidden>
        <div class="result-card">
          <span class="result-badge">${icon("star")}</span>
          <h2 id="results-title"></h2>
          <p id="results-record" class="record-badge" hidden>${t("newRecord")}</p>
          <p id="results-score" class="result-score"></p>
          <div id="results-stats" class="stat-tiles"></div>
          <button id="results-again-btn" class="primary-btn">${t("playAgain")}</button>
          <button id="results-exit-btn" class="game-btn">${t("exitToMenu")}</button>
        </div>
      </div>
    </div>
  `;
  const element = (id: string) => root.querySelector<HTMLElement>(`#${id}`)!;

  if (options.calibrate) {
    // The player calibrates once. Later games reuse the saved result until the player asks for a new one.
    const saved = localStorage.getItem(CALIBRATION_KEY);
    if (saved) {
      pitch.setNoteOffsets(new Map(JSON.parse(saved) as [number, number][]));
    } else {
      element("cal-exit").addEventListener("click", exit);
      await calibrate(element, music, audio, pitch, signal);
    }
  }
  if (signal.aborted) return;

  const container = element("game-container");
  container.hidden = false;
  stage = createStage(container);
  const view: View = {
    pitch: null,
    locked: null,
    solfege: (midi) => music.noteForMidi(midi)?.solfege,
    showLabels: true,
    showFingering: true,
  };

  function addSwitch(label: TranslationKey, initial: boolean, apply: (on: boolean) => void): void {
    let on = initial;
    const button = document.createElement("button");
    button.className = "game-btn switch";
    button.setAttribute("role", "switch");
    button.append(t(label), Object.assign(document.createElement("span"), { className: "switch-track" }));
    const show = () => {
      button.setAttribute("aria-checked", String(on));
      apply(on);
    };
    button.addEventListener("click", () => {
      on = !on;
      show();
    });
    show();
    element("toggles").append(button);
  }

  // A phone has no room for the switches next to the game, so they go on the pause card.
  if (matchMedia("(max-width: 600px)").matches) element("pause-switches").append(element("toggles"));

  let running: Running;
  if (options.mode === "sheet") {
    const game = new SheetEngine(music);
    game.sessionLength = options.sessionLength;
    addSwitch("switchWait", true, (on) => (game.waitMode = on));
    addSwitch("switchLives", false, (on) => (game.cleanMode = on));
    running = {
      score: game.score,
      update(dt, nowMs, { width }) {
        game.width = width;
        game.update(dt, nowMs);
      },
      play: (midi, nowMs) => game.play(midi, nowMs),
      render: (stage, view, nowMs) => renderSheet(stage, game, view, nowMs),
      finished: () => game.over || game.sessionDone,
    };
  } else {
    const battle = new BattleEngine(music);
    running = {
      score: battle.score,
      update(dt, nowMs, { width, height }) {
        battle.setSize(width, height);
        battle.update(dt, nowMs);
      },
      play: (midi, nowMs) => battle.play(midi, nowMs),
      render: (stage, view, nowMs) => renderBattle(stage, battle, view, nowMs),
      finished: () => battle.over,
    };
  }
  addSwitch("switchLabels", true, (on) => (view.showLabels = on));
  addSwitch("switchHints", true, (on) => (view.showFingering = on));

  // The game clock stops while the game is paused, so nothing moves or times out during a pause.
  let clockMs = 0;
  let lastFrame = performance.now();
  let paused = false;
  let finished = false;

  function togglePause(): void {
    if (finished) return;
    paused = !paused;
    element("pause-overlay").hidden = !paused;
  }

  function showResults(): void {
    const { score } = running;
    const bestKey = `sopilka-best-${options.mode}`;
    const best = Number(localStorage.getItem(bestKey) ?? 0);
    const isRecord = score.points > best;
    if (isRecord) localStorage.setItem(bestKey, String(score.points));

    const tiles: [value: string, label: string][] = [[String(score.hits), t("notesHit")]];
    if (options.mode === "sheet") {
      const total = score.hits + score.misses;
      tiles.push([String(score.misses), t("notesMissed")]);
      tiles.push([`${total > 0 ? Math.round((score.hits / total) * 100) : 0}%`, t("accuracy")]);
    } else {
      options.onBattleOver(score.points);
    }
    tiles.push([String(score.maxCombo), t("longestCombo")], [String(Math.max(best, score.points)), t("bestScore")]);
    element("results-title").textContent = score.gameOver ? t("gameOver") : t("sessionComplete");
    element("results-record").hidden = !isRecord;
    element("results-score").textContent = `${t("score")}: ${score.points}`;
    element("results-stats").replaceChildren(
      ...tiles.map(([value, label]) => {
        const tile = document.createElement("div");
        tile.className = "stat-tile";
        tile.append(Object.assign(document.createElement("strong"), { textContent: value }), label);
        return tile;
      }),
    );
    element("results-overlay").hidden = false;
    // The microphone is off by now, so a sound cannot be mistaken for a note.
    audio.stop();
    if (isRecord || !score.gameOver) sfx.fanfare();
    else sfx.gameOver();
  }

  pitch.setOnLock((note) => running.play(note.midi, clockMs));
  element("pause-btn").addEventListener("click", togglePause);
  element("resume-btn").addEventListener("click", togglePause);
  element("exit-btn").addEventListener("click", exit);
  element("results-exit-btn").addEventListener("click", exit);
  element("results-again-btn").addEventListener("click", () => {
    stop();
    options.onAgain();
  });
  document.addEventListener(
    "keydown",
    (event) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      togglePause();
    },
    { signal },
  );

  const gameStage = stage;
  // The score as of the last frame, to notice a hit, a wrong note or a lost life.
  let seen = { hits: 0, lives: running.score.lives, wrongTime: -Infinity };
  const tick = (time: number): void => {
    frame = requestAnimationFrame(tick);
    const dt = Math.min((time - lastFrame) / 1000, MAX_FRAME_SECONDS);
    lastFrame = time;
    if (paused || finished) return;
    clockMs += dt * 1000;
    pitch.update(audio, time);
    view.pitch = pitch.lastResult;
    view.locked = pitch.lockedNote;
    running.update(dt, clockMs, gameStage);
    running.render(gameStage, view, clockMs);
    const { hits, lives, wrongTime } = running.score;
    if (hits > seen.hits) {
      addProgress(hits - seen.hits);
      buzz(BUZZ_RIGHT);
    } else if (lives < seen.lives || wrongTime > seen.wrongTime) {
      buzz(BUZZ_WRONG);
    }
    seen = { hits, lives, wrongTime };
    if (running.finished()) {
      finished = true;
      showResults();
    }
  };
  frame = requestAnimationFrame(tick);
}

const CALIBRATION_POLL_MS = 50;

/** Asks the player to hold each of the first 8 scale notes and stores how far each one is from its true pitch. */
async function calibrate(
  element: (id: string) => HTMLElement,
  music: MusicEngine,
  audio: AudioEngine,
  pitch: PitchEngine,
  signal: AbortSignal,
): Promise<void> {
  const screen = element("calibration-screen");
  screen.hidden = false;
  const notes = music.notes.slice(0, 8);
  const offsets = new Map<number, number>(); // target MIDI -> measured offset in semitones

  const poll = setInterval(() => {
    pitch.update(audio, performance.now());
    const result = pitch.lastResult;
    if (result) {
      // The raw pitch can be one semitone off before calibration, so the neighbours are tried too.
      const exact = music.noteForMidi(result.midiNearest)?.solfege;
      const near = (music.noteForMidi(result.midiNearest - 1) ?? music.noteForMidi(result.midiNearest + 1))?.solfege;
      const name = exact ? noteLabel(exact) : near ? `${noteLabel(near)}?` : result.noteName;
      element("cal-detected").textContent = `${t("calHearing")} ${name} (${result.freq.toFixed(0)} Hz)`;
    } else {
      element("cal-detected").textContent = t("calListening");
    }
    element("cal-progress").style.width = `${pitch.calibrationProgress * 100}%`;
    element("cal-status").textContent = pitch.calibrationWaiting ? t("calWaiting") : t("calHoldSteady");
  }, CALIBRATION_POLL_MS);
  signal.addEventListener("abort", () => clearInterval(poll));

  for (const [index, note] of notes.entries()) {
    element("cal-step").textContent = `${t("calNote")} ${index + 1} / ${notes.length}`;
    const prettyName = note.name.replace(/b/g, "♭").replace(/#/g, "♯");
    element("cal-note").textContent = `${noteLabel(note.solfege)} (${prettyName})`;
    offsets.set(note.midi, (await pitch.calibrateNote(note.midi)) - note.midi);
  }

  clearInterval(poll);
  pitch.setNoteOffsets(offsets);
  localStorage.setItem(CALIBRATION_KEY, JSON.stringify([...offsets]));
  screen.hidden = true;
}
