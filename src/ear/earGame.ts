import { Piano } from "../audio/Piano.ts";
import { sfx } from "../audio/sfx.ts";
import { addProgress } from "../progress.ts";
import { t } from "../i18n.ts";
import { icon, type IconName } from "../icons.ts";
import {
  DIRECTION_LEVELS,
  FIND_LEVELS,
  directionKey,
  directionNotes,
  findKey,
  findNotes,
  newDirectionItem,
  newFindItem,
  type DirectionItem,
  type FindItem,
} from "./rounds.ts";
import { ReviewQueue, Staircase, recordAnswer, type Review, type WeakCounts } from "./scheduler.ts";

const NOTE_SECONDS = 0.8;
const STEP_MS = 900;
const TARGET_PAUSE_MS = 500;
const NEXT_ROUND_MS = 900;
const SHARED_SAMPLE_MAX_CENTS = 200;
// Leaving after fewer rounds than this goes straight to the menu, without a summary.
const SUMMARY_MIN_ROUNDS = 3;

/** One note of a round. It lights either a cue (a label that is not clickable) or an answer button. */
interface Step {
  midi: number;
  /** Passed to Piano.play: the note whose sample this note must share. */
  sampleNear?: number;
  cue?: number;
  answer?: number;
  pauseAfterMs?: number;
}

interface Answer {
  label: string;
  icon?: IconName;
  /** Keyboard key that picks this answer. */
  key: string;
}

interface Round {
  cues: string[];
  answers: Answer[];
  steps: Step[];
  correct: number;
}

export interface EarGame<Item> {
  id: string;
  title: string;
  hint: string;
  levelCount: number;
  newItem(level: number, weak: WeakCounts): Item;
  keyOf(item: Item): string;
  /** Picks the notes for an item. A repeated item gets new notes, so it cannot be answered from memory. */
  round(item: Item): Round;
}

export function directionGame(): EarGame<DirectionItem> {
  return {
    id: "direction",
    title: t("directionTitle"),
    hint: t("directionHint"),
    levelCount: DIRECTION_LEVELS.length,
    newItem: newDirectionItem,
    keyOf: directionKey,
    round(item) {
      const [first, second] = directionNotes(item);
      // Up to 2 semitones the two notes share a sample, so the interval is exact. Above that, each
      // note takes its nearest sample, because a large shift changes the piano's tone.
      const sampleNear = item.cents <= SHARED_SAMPLE_MAX_CENTS ? first : undefined;
      return {
        cues: ["1", "2"],
        answers: [
          { label: t("lower"), icon: "down", key: "ArrowDown" },
          { label: t("higher"), icon: "up", key: "ArrowUp" },
        ],
        steps: [{ midi: first, cue: 0 }, { midi: second, cue: 1, sampleNear }],
        correct: item.up ? 1 : 0,
      };
    },
  };
}

export function findGame(): EarGame<FindItem> {
  return {
    id: "find",
    title: t("findTitle"),
    hint: t("findHint"),
    levelCount: FIND_LEVELS.length,
    newItem: newFindItem,
    keyOf: findKey,
    round(item) {
      const { target, candidates } = findNotes(item);
      return {
        cues: [t("target")],
        answers: candidates.map((_, index) => ({ label: String(index + 1), key: String(index + 1) })),
        steps: [
          { midi: target, cue: 0, pauseAfterMs: TARGET_PAUSE_MS },
          ...candidates.map((midi, index) => ({ midi, answer: index })),
        ],
        correct: item.offsets.indexOf(0),
      };
    },
  };
}

interface Saved {
  level: number;
  best: number;
  weak: WeakCounts;
}

/** Runs an ear-training game inside `root`. Returns a function that stops it and frees the audio. */
export function startEarGame<Item>(root: HTMLElement, game: EarGame<Item>, onExit: () => void): () => void {
  const storageKey = `sopilka-ear-${game.id}`;
  const saved: Saved = { level: 0, best: 0, weak: {}, ...JSON.parse(localStorage.getItem(storageKey) ?? "{}") };
  const staircase = new Staircase(game.levelCount - 1, saved.level, 2, true);
  const queue = new ReviewQueue<Item>();
  const piano = new Piano();
  const abort = new AbortController();

  // All text below is fixed text from the translations, so it is safe as HTML.
  root.innerHTML = `
    <div class="ear-screen">
      <div class="ear-header">
        <button id="ear-back" class="game-btn">${icon("back")}${t("menu")}</button>
        <div class="ear-level">
          <span id="ear-level-text"></span>
          <span id="ear-dots" class="dots" aria-hidden="true"></span>
        </div>
        <span id="ear-streak" class="ear-streak"></span>
      </div>
      <h2>${game.title}</h2>
      <p class="hint">${game.hint}</p>
      <div id="ear-cues" class="ear-row"></div>
      <div id="ear-answers" class="ear-row"></div>
      <p id="ear-feedback" class="ear-feedback" aria-live="polite"></p>
      <div class="ear-row">
        <button id="ear-replay" class="game-btn">${icon("replay")}${t("replay")}</button>
        <button id="ear-next" class="game-btn dark" hidden>${t("next")}${icon("next")}</button>
      </div>
      <p class="hint ear-credit">${t("pianoCredit")}</p>
      <div id="ear-summary" class="overlay" hidden>
        <div class="result-card">
          <span class="result-badge">${icon("star")}</span>
          <h2>${t("summaryTitle")}</h2>
          <div id="ear-summary-stats" class="stat-tiles"></div>
          <button id="ear-continue" class="primary-btn">${t("keepPlaying")}</button>
          <button id="ear-leave" class="game-btn">${t("menu")}</button>
        </div>
      </div>
    </div>
  `;
  const element = (id: string) => root.querySelector<HTMLElement>(`#${id}`)!;
  const cuesRow = element("ear-cues");
  const answersRow = element("ear-answers");
  const feedback = element("ear-feedback");
  const nextButton = element("ear-next");
  const summary = element("ear-summary");

  let round: Round | null = null;
  let review: Review<Item> | null = null;
  let cueLights: HTMLElement[] = [];
  let answerButtons: HTMLButtonElement[] = [];
  let answered = false;
  let playId = 0;
  let correctCount = 0;
  let roundCount = 0;
  let streak = 0;
  let bestStreak = 0;

  const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  function showStatus(): void {
    element("ear-level-text").textContent = `${t("level")} ${staircase.level + 1}`;
    element("ear-dots").replaceChildren(
      ...Array.from({ length: game.levelCount }, (_, level) => {
        const dot = document.createElement("span");
        if (level < staircase.level) dot.className = "done";
        else if (level === staircase.level) dot.className = "current";
        return dot;
      }),
    );
    element("ear-streak").textContent = streak > 1 ? `${streak} ${t("streak")}` : "";
  }

  function showFeedback(name: IconName, text: string, kind: string): void {
    feedback.innerHTML = icon(name);
    feedback.append(text);
    feedback.className = `ear-feedback ${kind}`;
  }

  async function playRound(): Promise<void> {
    if (!round) return;
    const id = ++playId;
    for (const step of round.steps) {
      const light = step.cue !== undefined ? cueLights[step.cue] : answerButtons[step.answer!];
      light.classList.add("lit");
      piano.play(step.midi, NOTE_SECONDS, step.sampleNear);
      await sleep(STEP_MS);
      light.classList.remove("lit");
      if (id !== playId) return;
      if (step.pauseAfterMs) await sleep(step.pauseAfterMs);
      if (id !== playId) return;
    }
  }

  function nextRound(): void {
    review = queue.nextDue() ?? { item: game.newItem(staircase.level, saved.weak), stage: -1 };
    round = game.round(review.item);
    answered = false;
    feedback.textContent = "";
    feedback.className = "ear-feedback";
    nextButton.hidden = true;
    cueLights = round.cues.map((label) => {
      const light = document.createElement("span");
      light.className = "ear-cue";
      light.textContent = label;
      return light;
    });
    answerButtons = round.answers.map((answerOption, index) => {
      const button = document.createElement("button");
      button.className = "ear-answer";
      if (answerOption.icon) {
        button.classList.add("with-icon");
        button.innerHTML = icon(answerOption.icon);
      }
      button.append(answerOption.label);
      button.addEventListener("click", () => answer(index));
      return button;
    });
    cuesRow.replaceChildren(...cueLights);
    answersRow.replaceChildren(...answerButtons);
    showStatus();
    void playRound();
  }

  function answer(index: number): void {
    if (!round || !review || answered) return;
    answered = true;
    const correct = index === round.correct;
    const levelBefore = staircase.level;
    roundCount++;
    if (correct) {
      correctCount++;
      addProgress(1);
    }
    streak = correct ? streak + 1 : 0;
    bestStreak = Math.max(bestStreak, streak);
    queue.report(review, correct);
    staircase.report(correct);
    recordAnswer(saved.weak, game.keyOf(review.item), correct);
    saved.level = staircase.level;
    saved.best = Math.max(saved.best, staircase.level);
    localStorage.setItem(storageKey, JSON.stringify(saved));

    answerButtons[round.correct].classList.add("right");
    if (!correct) answerButtons[index].classList.add("wrong");
    if (staircase.level > levelBefore) {
      showFeedback("star", t("levelUp"), "right level-up");
      sfx.levelUp();
    } else if (correct) {
      showFeedback("check", t("correct"), "right");
      sfx.right();
    } else {
      showFeedback("cross", t("wrong"), "wrong");
      sfx.wrong();
    }
    showStatus();
    if (correct) {
      const id = ++playId;
      void sleep(NEXT_ROUND_MS).then(() => {
        if (id === playId) nextRound();
      });
    } else {
      // After a mistake the player decides when to go on, so that they can listen again first.
      nextButton.hidden = false;
    }
  }

  function exit(): void {
    stop();
    onExit();
  }

  function stop(): void {
    playId++;
    abort.abort();
    piano.close();
  }

  /** Leaving shows what the player did in this session, once there is something to show. */
  function leave(): void {
    if (roundCount < SUMMARY_MIN_ROUNDS || !summary.hidden) return exit();
    playId++;
    const tiles: [value: string, label: string][] = [
      [`${correctCount} / ${roundCount}`, t("summaryCorrect")],
      [String(bestStreak), t("longestCombo")],
      [String(staircase.level + 1), t("level").toLowerCase()],
      [String(saved.best + 1), t("best")],
    ];
    element("ear-summary-stats").replaceChildren(
      ...tiles.map(([value, label]) => {
        const tile = document.createElement("div");
        tile.className = "stat-tile";
        tile.append(Object.assign(document.createElement("strong"), { textContent: value }), label);
        return tile;
      }),
    );
    summary.hidden = false;
    element("ear-continue").focus();
  }

  function keepPlaying(): void {
    summary.hidden = true;
    // A correct answer was on its way to the next round when the summary stopped it.
    if (answered && nextButton.hidden) nextRound();
  }

  element("ear-back").addEventListener("click", leave);
  element("ear-leave").addEventListener("click", exit);
  element("ear-continue").addEventListener("click", keepPlaying);
  element("ear-replay").addEventListener("click", () => void playRound());
  nextButton.addEventListener("click", nextRound);
  document.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Escape") return leave();
      if (!round || !summary.hidden) return;
      if (event.key === " " || event.key === "Enter") {
        event.preventDefault();
        if (answered && !nextButton.hidden) nextRound();
        else if (event.key === " ") void playRound();
        return;
      }
      const index = round.answers.findIndex((answerOption) => answerOption.key === event.key);
      if (index >= 0) {
        event.preventDefault();
        answer(index);
      }
    },
    { signal: abort.signal },
  );

  showStatus();
  feedback.textContent = t("loadingSound");
  piano.load().then(
    () => {
      if (!abort.signal.aborted) nextRound();
    },
    (error: unknown) => {
      console.error(error);
      feedback.textContent = t("soundFailed");
      feedback.classList.add("wrong");
    },
  );

  return stop;
}
