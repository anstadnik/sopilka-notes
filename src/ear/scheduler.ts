/**
 * Difficulty ladder. A run of correct answers moves one level harder and one
 * mistake moves one level easier, so the level settles where the player is
 * right about 71% of the time (for a run of 2).
 *
 * With `fastStart`, every correct answer moves one level harder until the
 * first mistake, so that a player does not spend a session on levels that are
 * too easy.
 */
export class Staircase {
  level: number;
  private streak = 0;
  private readonly maxLevel: number;
  private readonly upAfter: number;
  private fast: boolean;

  constructor(maxLevel: number, level = 0, upAfter = 2, fastStart = false) {
    this.maxLevel = maxLevel;
    this.upAfter = upAfter;
    this.fast = fastStart;
    this.level = Math.min(Math.max(level, 0), maxLevel);
  }

  report(correct: boolean): void {
    if (!correct) {
      this.fast = false;
      this.streak = 0;
      this.level = Math.max(0, this.level - 1);
      return;
    }
    this.streak++;
    if (this.fast || this.streak >= this.upAfter) {
      this.streak = 0;
      this.level = Math.min(this.maxLevel, this.level + 1);
    }
  }
}

/** An item handed out by a ReviewQueue. `stage` is -1 for an item that is not a repetition. */
export interface Review<T> {
  item: T;
  stage: number;
}

// Rounds to wait before a missed item returns: first repetition, then the confirming one.
const GAPS = [3, 10];

/**
 * Brings missed items back soon. A missed item returns GAPS[0] rounds later.
 * Answered right, it returns once more after GAPS[1] rounds. Answered wrong, the cycle restarts.
 */
export class ReviewQueue<T> {
  private waiting: { review: Review<T>; dueRound: number }[] = [];
  private round = 0;

  /** Starts a round. Returns the repetition that is due, or null when a new item should be shown. */
  nextDue(): Review<T> | null {
    this.round++;
    const index = this.waiting.findIndex((entry) => entry.dueRound <= this.round);
    if (index < 0) return null;
    return this.waiting.splice(index, 1)[0].review;
  }

  report(review: Review<T>, correct: boolean): void {
    const stage = correct ? review.stage + 1 : 0;
    if (correct && (review.stage < 0 || stage >= GAPS.length)) return;
    this.waiting.push({ review: { item: review.item, stage }, dueRound: this.round + GAPS[stage] });
  }
}

/** Miss counts per item key, kept between visits so that weak items are picked more often. */
export type WeakCounts = Record<string, number>;

const MAX_WEAK = 5;

export function recordAnswer(weak: WeakCounts, key: string, correct: boolean): void {
  const count = Math.min(MAX_WEAK, Math.max(0, (weak[key] ?? 0) + (correct ? -1 : 1)));
  if (count === 0) delete weak[key];
  else weak[key] = count;
}

/** Picks one option at random. An option with N recorded misses is N+1 times as likely as one with none. */
export function pickWeighted<T>(
  options: readonly T[],
  keyOf: (option: T) => string,
  weak: WeakCounts,
  random: () => number = Math.random,
): T {
  const weights = options.map((option) => 1 + (weak[keyOf(option)] ?? 0));
  let remaining = random() * weights.reduce((sum, weight) => sum + weight, 0);
  for (let index = 0; index < options.length; index++) {
    remaining -= weights[index];
    if (remaining < 0) return options[index];
  }
  return options[options.length - 1];
}
