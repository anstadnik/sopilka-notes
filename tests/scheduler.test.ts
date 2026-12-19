import { expect, test } from "bun:test";
import { ReviewQueue, Staircase, pickWeighted, recordAnswer } from "../src/ear/scheduler.ts";

test("a fast-start staircase moves up on every correct answer until the first mistake", () => {
  const staircase = new Staircase(9, 0, 2, true);
  staircase.report(true);
  staircase.report(true);
  staircase.report(true);
  expect(staircase.level).toBe(3);
  staircase.report(false);
  expect(staircase.level).toBe(2);
  staircase.report(true);
  expect(staircase.level).toBe(2);
  staircase.report(true);
  expect(staircase.level).toBe(3);
});

test("staircase moves up after two correct answers in a row and down after one mistake", () => {
  const staircase = new Staircase(5);
  staircase.report(true);
  expect(staircase.level).toBe(0);
  staircase.report(true);
  expect(staircase.level).toBe(1);
  staircase.report(true);
  staircase.report(false);
  expect(staircase.level).toBe(0);
  staircase.report(true);
  expect(staircase.level).toBe(0); // the mistake reset the run
});

test("staircase stays inside its levels", () => {
  const staircase = new Staircase(2, 99);
  expect(staircase.level).toBe(2);
  for (let index = 0; index < 10; index++) staircase.report(true);
  expect(staircase.level).toBe(2);
  for (let index = 0; index < 10; index++) staircase.report(false);
  expect(staircase.level).toBe(0);
});

test("staircase settles near 71% correct for a simulated player", () => {
  // The player is right with a probability that falls as the level rises.
  const chance = (level: number) => 1 - level / 20;
  const staircase = new Staircase(20);
  let seed = 1;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let correctCount = 0;
  const ROUNDS = 20000;
  for (let round = 0; round < ROUNDS; round++) {
    const correct = random() < chance(staircase.level);
    if (correct) correctCount++;
    staircase.report(correct);
  }
  expect(correctCount / ROUNDS).toBeGreaterThan(0.66);
  expect(correctCount / ROUNDS).toBeLessThan(0.76);
});

/** Starts rounds until a repetition is due. Returns how many rounds that took, or -1 when none came within `limit`. */
function roundsUntilDue(queue: ReviewQueue<string>, limit: number): number {
  for (let waited = 1; waited <= limit; waited++) {
    if (queue.nextDue()) return waited;
  }
  return -1;
}

test("a missed item returns 3 rounds later, then 10 rounds later, then is done", () => {
  const queue = new ReviewQueue<string>();
  expect(queue.nextDue()).toBeNull();
  queue.report({ item: "a", stage: -1 }, false);

  expect(queue.nextDue()).toBeNull();
  expect(queue.nextDue()).toBeNull();
  const first = queue.nextDue();
  expect(first).toEqual({ item: "a", stage: 0 });

  queue.report(first!, true);
  for (let round = 0; round < 9; round++) expect(queue.nextDue()).toBeNull();
  const second = queue.nextDue();
  expect(second).toEqual({ item: "a", stage: 1 });

  queue.report(second!, true);
  expect(roundsUntilDue(queue, 50)).toBe(-1);
});

test("a repetition that is missed starts the cycle again", () => {
  const queue = new ReviewQueue<string>();
  queue.nextDue();
  queue.report({ item: "a", stage: -1 }, false);
  expect(roundsUntilDue(queue, 10)).toBe(3);
  queue.report({ item: "a", stage: 0 }, false);
  expect(roundsUntilDue(queue, 10)).toBe(3);
});

test("a new item that is answered right is not repeated", () => {
  const queue = new ReviewQueue<string>();
  queue.nextDue();
  queue.report({ item: "a", stage: -1 }, true);
  expect(roundsUntilDue(queue, 50)).toBe(-1);
});

test("miss counts go up on a mistake, down on a correct answer, and stay between 0 and 5", () => {
  const weak = {};
  for (let index = 0; index < 8; index++) recordAnswer(weak, "x", false);
  expect(weak).toEqual({ x: 5 });
  for (let index = 0; index < 8; index++) recordAnswer(weak, "x", true);
  expect(weak).toEqual({});
});

test("an option with misses is picked more often", () => {
  const weak = { b: 3 };
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let pickedWeak = 0;
  const ROUNDS = 10000;
  for (let index = 0; index < ROUNDS; index++) {
    if (pickWeighted(["a", "b"], (option) => option, weak, random) === "b") pickedWeak++;
  }
  // Weights are 1 and 4, so "b" is expected 80% of the time.
  expect(pickedWeak / ROUNDS).toBeGreaterThan(0.77);
  expect(pickedWeak / ROUNDS).toBeLessThan(0.83);
});
