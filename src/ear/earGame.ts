import { Piano } from "../audio/Piano.ts";
import { t } from "../i18n.ts";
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
const NEXT_ROUND_MS = 700;
const SHARED_SAMPLE_MAX_CENTS = 200;

/** One note of a round. It lights either a cue (a label that is not clickable) or an answer button. */
interface Step {
  midi: number;
  /** Passed to Piano.play: the note whose sample this note must share. */
  sampleNear?: number;
  cue?: number;
  answer?: number;
  pauseAfterMs?: number;
}

interface Round {
  cues: string[];
  answers: string[];
  /** Keyboard key for each answer. */
  keys: string[];
  steps: Step[];
  correct: number;
}

export interface EarGame<Item> {
  id: string;
  title: string;
  hint: string;
  levelCount: number;
  levelLabel(level: number): string;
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
    levelLabel(level) {
      const cents = DIRECTION_LEVELS[level];
      const size = cents >= 100 ? `${cents / 100} ${t("unitSemitone")}` : `${cents} ${t("unitCent")}`;
      return `${t("earInterval")} ${size}`;
    },
    newItem: newDirectionItem,
    keyOf: directionKey,
    round(item) {
      const [first, second] = directionNotes(item);
      // Up to 2 semitones the two notes share a sample, so the interval is exact. Above that, each
      // note takes its nearest sample, because a large shift changes the piano's tone.
      const sampleNear = item.cents <= SHARED_SAMPLE_MAX_CENTS ? first : undefined;
      return {
        cues: ["1", "2"],
        answers: [`↓ ${t("lower")}`, `↑ ${t("higher")}`],
        keys: ["ArrowDown", "ArrowUp"],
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
    levelLabel: (level) => `${t("earNotes")} ${FIND_LEVELS[level].count}`,
    newItem: newFindItem,
    keyOf: findKey,
    round(item) {
      const { target, candidates } = findNotes(item);
      return {
        cues: [t("target")],
        answers: candidates.map((_, index) => String(index + 1)),
        keys: candidates.map((_, index) => String(index + 1)),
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

  root.innerHTML = `
    <div class="ear-screen">
      <div class="ear-header">
        <button id="ear-back" class="game-btn">← ${t("menu")}</button>
        <h2>${game.title}</h2>
        <span id="ear-tally" class="ear-tally"></span>
      </div>
      <p id="ear-level" class="ear-level"></p>
      <p class="hint">${game.hint}</p>
      <div id="ear-cues" class="ear-row"></div>
      <div id="ear-answers" class="ear-row"></div>
      <p id="ear-feedback" class="ear-feedback" aria-live="polite"></p>
      <div class="ear-row">
        <button id="ear-replay" class="game-btn">↻ ${t("replay")}</button>
        <button id="ear-next" class="game-btn ear-next" hidden>${t("next")} →</button>
      </div>
      <p class="hint ear-credit">${t("pianoCredit")}</p>
    </div>
  `;
  const element = (id: string) => root.querySelector<HTMLElement>(`#${id}`)!;
  const cuesRow = element("ear-cues");
  const answersRow = element("ear-answers");
  const feedback = element("ear-feedback");
  const nextButton = element("ear-next");

  let round: Round | null = null;
  let review: Review<Item> | null = null;
  let cueLights: HTMLElement[] = [];
  let answerButtons: HTMLButtonElement[] = [];
  let answered = false;
  let playId = 0;
  let correctCount = 0;
  let roundCount = 0;

  const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  function showStatus(): void {
    element("ear-level").textContent =
      `${t("level")} ${staircase.level + 1} / ${game.levelCount} · ${game.levelLabel(staircase.level)} · ${t("best")} ${saved.best + 1}`;
    element("ear-tally").textContent = `✓ ${correctCount} / ${roundCount}`;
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
    answerButtons = round.answers.map((label, index) => {
      const button = document.createElement("button");
      button.className = "ear-answer";
      button.textContent = label;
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
    roundCount++;
    if (correct) correctCount++;
    queue.report(review, correct);
    staircase.report(correct);
    recordAnswer(saved.weak, game.keyOf(review.item), correct);
    saved.level = staircase.level;
    saved.best = Math.max(saved.best, staircase.level);
    localStorage.setItem(storageKey, JSON.stringify(saved));

    answerButtons[round.correct].classList.add("right");
    if (!correct) answerButtons[index].classList.add("wrong");
    feedback.textContent = correct ? `✓ ${t("correct")}` : `✗ ${t("wrong")}`;
    feedback.classList.add(correct ? "right" : "wrong");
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

  element("ear-back").addEventListener("click", exit);
  element("ear-replay").addEventListener("click", () => void playRound());
  nextButton.addEventListener("click", nextRound);
  document.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Escape") return exit();
      if (!round) return;
      if (event.key === " " || event.key === "Enter") {
        event.preventDefault();
        if (answered && !nextButton.hidden) nextRound();
        else if (event.key === " ") void playRound();
        return;
      }
      const index = round.keys.indexOf(event.key);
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
