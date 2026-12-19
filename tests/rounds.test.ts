import { expect, test } from "bun:test";
import {
  DIRECTION_LEVELS,
  FIND_LEVELS,
  HIGH_MIDI,
  LOW_MIDI,
  directionNotes,
  findNotes,
  newDirectionItem,
  newFindItem,
} from "../src/ear/rounds.ts";

test("up-or-down notes are the level's interval apart, in the right direction, inside the piano range", () => {
  for (let level = 0; level < DIRECTION_LEVELS.length; level++) {
    for (let repeat = 0; repeat < 200; repeat++) {
      const item = newDirectionItem(level, {});
      const [first, second] = directionNotes(item);
      expect(item.cents).toBe(DIRECTION_LEVELS[level]);
      expect((second - first) * 100).toBeCloseTo(item.up ? item.cents : -item.cents, 6);
      for (const midi of [first, second]) {
        expect(midi).toBeGreaterThanOrEqual(LOW_MIDI);
        expect(midi).toBeLessThanOrEqual(HIGH_MIDI);
      }
    }
  }
});

test("find-the-note rounds have one target, distinct candidates, and wrong notes at the level's distance", () => {
  for (let level = 0; level < FIND_LEVELS.length; level++) {
    const { count, minDistance, maxDistance } = FIND_LEVELS[level];
    for (let repeat = 0; repeat < 200; repeat++) {
      const item = newFindItem(level, {});
      const { target, candidates } = findNotes(item);
      expect(candidates).toHaveLength(count);
      expect(new Set(candidates).size).toBe(count);
      expect(candidates.filter((midi) => midi === target)).toHaveLength(1);
      for (const midi of candidates) {
        expect(midi).toBeGreaterThanOrEqual(LOW_MIDI);
        expect(midi).toBeLessThanOrEqual(HIGH_MIDI);
        if (midi !== target) {
          expect(Math.abs(midi - target)).toBeGreaterThanOrEqual(minDistance);
          expect(Math.abs(midi - target)).toBeLessThanOrEqual(maxDistance);
        }
      }
    }
  }
});

test("a repeated item keeps its shape but moves to other notes", () => {
  const item = newFindItem(3, {});
  const targets = new Set<number>();
  for (let repeat = 0; repeat < 50; repeat++) {
    const { target, candidates } = findNotes(item);
    targets.add(target);
    expect(candidates.map((midi) => midi - target)).toEqual(item.offsets);
  }
  expect(targets.size).toBeGreaterThan(1);
});
