import { pickWeighted, type WeakCounts } from "./scheduler.ts";

// Range of the piano samples: C3 to C6.
export const LOW_MIDI = 48;
export const HIGH_MIDI = 84;

type Random = () => number;

function randomInt(low: number, high: number, random: Random): number {
  return low + Math.floor(random() * (high - low + 1));
}

// ---- Up or down ----

/** Interval size in cents for each level, easiest first. 100 cents = 1 semitone. */
export const DIRECTION_LEVELS = [1200, 700, 500, 400, 300, 200, 100, 50, 25, 12];

export interface DirectionItem {
  cents: number;
  up: boolean;
}

export function directionKey(item: DirectionItem): string {
  return `${item.cents}:${item.up ? "up" : "down"}`;
}

export function newDirectionItem(level: number, weak: WeakCounts, random: Random = Math.random): DirectionItem {
  const cents = DIRECTION_LEVELS[level];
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
  /** Smallest and largest distance of a wrong candidate from the target, in semitones. */
  minDistance: number;
  maxDistance: number;
}

export const FIND_LEVELS: FindLevel[] = [
  { count: 2, minDistance: 7, maxDistance: 12 },
  { count: 2, minDistance: 4, maxDistance: 7 },
  { count: 3, minDistance: 4, maxDistance: 7 },
  { count: 3, minDistance: 2, maxDistance: 5 },
  { count: 4, minDistance: 2, maxDistance: 5 },
  { count: 4, minDistance: 1, maxDistance: 3 },
  { count: 5, minDistance: 1, maxDistance: 3 },
  { count: 5, minDistance: 1, maxDistance: 2 },
];

export interface FindItem {
  /** Semitone offset of each candidate from the target, in playing order. Exactly one is 0. */
  offsets: number[];
}

/** Weak items are tracked by where the target sits among the candidates. */
export function findKey(item: FindItem): string {
  return `${item.offsets.length}:${item.offsets.indexOf(0)}`;
}

export function newFindItem(level: number, weak: WeakCounts, random: Random = Math.random): FindItem {
  const { count, minDistance, maxDistance } = FIND_LEVELS[level];
  const wrongOffsets: number[] = [];
  for (let distance = minDistance; distance <= maxDistance; distance++) wrongOffsets.push(distance, -distance);
  for (let index = wrongOffsets.length - 1; index > 0; index--) {
    const other = randomInt(0, index, random);
    [wrongOffsets[index], wrongOffsets[other]] = [wrongOffsets[other], wrongOffsets[index]];
  }
  const positions = Array.from({ length: count }, (_, index) => index);
  const targetIndex = pickWeighted(positions, (position) => `${count}:${position}`, weak, random);
  const offsets = wrongOffsets.slice(0, count - 1);
  offsets.splice(targetIndex, 0, 0);
  return { offsets };
}

/** The target note and the candidates, as MIDI numbers. The target is picked at random so that all notes fit the range. */
export function findNotes(item: FindItem, random: Random = Math.random): { target: number; candidates: number[] } {
  const target = randomInt(LOW_MIDI - Math.min(...item.offsets), HIGH_MIDI - Math.max(...item.offsets), random);
  return { target, candidates: item.offsets.map((offset) => target + offset) };
}
