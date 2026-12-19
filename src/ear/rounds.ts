import { pickWeighted, type WeakCounts } from "./scheduler.ts";

// Range of the piano samples: C3 to C6.
export const LOW_MIDI = 48;
export const HIGH_MIDI = 84;

type Random = () => number;

function randomInt(low: number, high: number, random: Random): number {
  return low + Math.floor(random() * (high - low + 1));
}

// ---- Up or down ----

/** Smallest interval in cents for each level, easiest first. 100 cents = 1 semitone. */
export const DIRECTION_LEVELS = [300, 200, 100, 50, 30, 20, 12, 8, 5];

export interface DirectionItem {
  cents: number;
  up: boolean;
}

export function directionKey(item: DirectionItem): string {
  return `${item.cents}:${item.up ? "up" : "down"}`;
}

export function newDirectionItem(level: number, weak: WeakCounts, random: Random = Math.random): DirectionItem {
  // Half of the rounds use the level's own interval; the others use a random easier one, so that rounds vary.
  const cents = DIRECTION_LEVELS[random() < 0.5 ? level : randomInt(0, level, random)];
  const options: DirectionItem[] = [{ cents, up: true }, { cents, up: false }];
  return pickWeighted(options, directionKey, weak, random);
}

/** The two notes to play, as MIDI numbers (fractional below one semitone). The lower note is picked at random. */
export function directionNotes(item: DirectionItem, random: Random = Math.random): [number, number] {
  const size = item.cents / 100;
  const low = randomInt(LOW_MIDI, Math.floor(HIGH_MIDI - size), random);
  return item.up ? [low, low + size] : [low + size, low];
}

// ---- Find the note ----

export interface FindLevel {
  /** Number of candidate notes, the target included. */
  count: number;
  /** Distances from the target, in semitones, that make a wrong candidate hard to tell apart. */
  near: number[];
  /** Easier distances, for variety. 7 and 12 (fifth, octave) blend with the target, so they are not trivial. */
  far: number[];
}

export const FIND_LEVELS: FindLevel[] = [
  { count: 3, near: [2, 3, 4], far: [5, 7, 12] },
  { count: 4, near: [1, 2, 3], far: [4, 5, 7, 12] },
  { count: 5, near: [1, 2, 3], far: [4, 5, 7, 12] },
  { count: 5, near: [1, 2], far: [3, 4, 7, 12] },
  { count: 5, near: [0.5, 1, 1.5], far: [2, 3, 7, 12] },
  { count: 5, near: [0.5, 1], far: [1.5, 2, 7, 12] },
];

export interface FindItem {
  /** Semitone offset of each candidate from the target, in playing order. Exactly one is 0. */
  offsets: number[];
}

/** Weak items are tracked by where the target sits among the candidates. */
export function findKey(item: FindItem): string {
  return `${item.offsets.length}:${item.offsets.indexOf(0)}`;
}

/** Each distance above and below the target, in random order. */
function shuffledOffsets(distances: number[], random: Random): number[] {
  const offsets = distances.flatMap((distance) => [distance, -distance]);
  for (let index = offsets.length - 1; index > 0; index--) {
    const other = randomInt(0, index, random);
    [offsets[index], offsets[other]] = [offsets[other], offsets[index]];
  }
  return offsets;
}

/** Half of the wrong candidates (rounded up) are near the target; the others are far, so that rounds vary. */
export function newFindItem(level: number, weak: WeakCounts, random: Random = Math.random): FindItem {
  const { count, near, far } = FIND_LEVELS[level];
  const nearCount = Math.ceil((count - 1) / 2);
  const offsets = [
    ...shuffledOffsets(near, random).slice(0, nearCount),
    ...shuffledOffsets(far, random).slice(0, count - 1 - nearCount),
  ];
  for (let index = offsets.length - 1; index > 0; index--) {
    const other = randomInt(0, index, random);
    [offsets[index], offsets[other]] = [offsets[other], offsets[index]];
  }
  const positions = Array.from({ length: count }, (_, index) => index);
  const targetIndex = pickWeighted(positions, (position) => `${count}:${position}`, weak, random);
  offsets.splice(targetIndex, 0, 0);
  return { offsets };
}

/** The target note and the candidates, as MIDI numbers. The target is picked at random so that all notes fit the range. */
export function findNotes(item: FindItem, random: Random = Math.random): { target: number; candidates: number[] } {
  const target = randomInt(
    Math.ceil(LOW_MIDI - Math.min(...item.offsets)),
    Math.floor(HIGH_MIDI - Math.max(...item.offsets)),
    random,
  );
  return { target, candidates: item.offsets.map((offset) => target + offset) };
}
