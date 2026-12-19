import { Staircase } from "../ear/scheduler.ts";
import type { MusicEngine, ScaleNote } from "../music/MusicEngine.ts";
import { NotePicker, type PickedNote } from "./NotePicker.ts";
import { Score } from "./Score.ts";

export interface SheetNote {
  scaleNote: ScaleNote;
  picked: PickedNote;
  x: number;
  /** Game-clock times of the events, -Infinity while they have not happened. */
  hitTime: number;
  missedTime: number;
  wrongTime: number;
  /** True after the player played a wrong note while this note was next. */
  mistake: boolean;
}

/** Where a note waits for the player in wait mode: the middle of the yellow lane. */
export const STOP_X = 120;
const NOTE_SPACING = 60;
export const HIT_LINGER_MS = 400;
const MISS_LINGER_MS = 600;
const PACE_LEVELS = 6;
const CLEAN_HITS_PER_LEVEL = 5;

/** Sheet music mode: notes scroll from right to left and the player plays them in order. */
export class SheetEngine {
  notes: SheetNote[] = [];
  readonly score = new Score();
  /** Wait mode stops the scroll while the next note is at the stop line. */
  waitMode = true;
  /** Clean mode takes a life for each wrong note. */
  cleanMode = false;
  width = 800;
  /** Number of notes in the session. 0 means endless. */
  sessionLength = 0;
  private spawned = 0;
  private lastSpawn = -Infinity;
  private readonly picker: NotePicker;
  // Scroll speed and note density follow the player: faster after a clean run, slower after a mistake.
  private readonly pace = new Staircase(PACE_LEVELS - 1, 1, CLEAN_HITS_PER_LEVEL);

  constructor(music: MusicEngine) {
    this.picker = new NotePicker(music);
  }

  get over(): boolean {
    return this.cleanMode && this.score.gameOver;
  }

  get sessionDone(): boolean {
    return this.sessionLength > 0 && this.spawned >= this.sessionLength && this.notes.length === 0;
  }

  private get speed(): number {
    return 125 + 25 * this.pace.level; // pixels per second
  }

  private get spawnIntervalMs(): number {
    return 1700 - 200 * this.pace.level;
  }

  private nextNote(): SheetNote | undefined {
    return this.notes.find((note) => note.hitTime < 0 && note.missedTime < 0);
  }

  update(dt: number, nowMs: number): void {
    if (this.over) return;
    const next = this.nextNote();
    const waiting = this.waitMode && next !== undefined && next.x <= STOP_X;

    if (!waiting) {
      const sessionHasNotes = this.sessionLength === 0 || this.spawned < this.sessionLength;
      if (sessionHasNotes && nowMs - this.lastSpawn > this.spawnIntervalMs) {
        this.lastSpawn = nowMs;
        this.spawned++;
        const picked = this.picker.next();
        this.notes.push({
          scaleNote: picked.scaleNote,
          picked,
          x: this.width + 50,
          hitTime: -Infinity,
          missedTime: -Infinity,
          wrongTime: -Infinity,
          mistake: false,
        });
      }
      for (const note of this.notes) note.x -= this.speed * dt;
    }

    if (this.waitMode) {
      let stopX = STOP_X;
      for (const note of this.notes) {
        if (note.hitTime >= 0) continue;
        if (note.x < stopX) note.x = stopX;
        stopX = note.x + NOTE_SPACING;
      }
    }

    for (const note of this.notes) {
      if (note.hitTime < 0 && note.missedTime < 0 && note.x < -50) {
        note.missedTime = nowMs;
        this.score.miss();
        this.picker.report(note.picked, false);
        if (!note.mistake) this.pace.report(false);
      }
    }
    this.notes = this.notes.filter(
      (note) =>
        (note.hitTime < 0 || nowMs - note.hitTime <= HIT_LINGER_MS) &&
        (note.missedTime < 0 || nowMs - note.missedTime <= MISS_LINGER_MS),
    );
  }

  /** The player played `midi`. It hits the leftmost matching note, or counts as a wrong note. */
  play(midi: number, nowMs: number): void {
    if (this.over) return;
    // Only a note that is already on the screen can be hit.
    const target = this.notes.find(
      (note) => note.hitTime < 0 && note.missedTime < 0 && note.x <= this.width && note.scaleNote.midi === midi,
    );
    if (target) {
      target.hitTime = nowMs;
      this.score.hit(nowMs);
      this.picker.report(target.picked, !target.mistake);
      if (!target.mistake) this.pace.report(true);
      return;
    }
    const next = this.nextNote();
    if (!next || !this.score.wrong(nowMs)) return;
    next.wrongTime = nowMs;
    if (!next.mistake) this.pace.report(false);
    next.mistake = true;
    if (this.cleanMode) this.score.loseLife();
  }
}
