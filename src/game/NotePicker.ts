import { ReviewQueue, type Review } from "../ear/scheduler.ts";
import type { MusicEngine, ScaleNote } from "../music/MusicEngine.ts";

export interface PickedNote {
  scaleNote: ScaleNote;
  review: Review<number>;
}

/** Chooses the next note to show. Notes that the player got wrong come back soon. */
export class NotePicker {
  private readonly music: MusicEngine;
  private readonly queue = new ReviewQueue<number>();
  private lastMidi: number | null = null;

  constructor(music: MusicEngine) {
    this.music = music;
  }

  next(): PickedNote {
    const review = this.queue.nextDue() ?? { item: this.freshMidi(), stage: -1 };
    this.lastMidi = review.item;
    return { scaleNote: this.music.noteForMidi(review.item)!, review };
  }

  report(picked: PickedNote, correct: boolean): void {
    this.queue.report(picked.review, correct);
  }

  // The same note twice in a row needs a silence between the two to be detected, so it is avoided.
  private freshMidi(): number {
    const notes = this.music.notes;
    const choices = notes.length > 1 ? notes.filter((note) => note.midi !== this.lastMidi) : notes;
    return choices[Math.floor(Math.random() * choices.length)].midi;
  }
}
