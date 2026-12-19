const MILESTONE_EVERY = 5;
// A note that is still sounding just after a hit must not count as a wrong note.
const HIT_GRACE_MS = 300;

/** Points, combo and lives of one game. All times are game-clock milliseconds. */
export class Score {
  points = 0;
  combo = 0;
  maxCombo = 0;
  hits = 0;
  misses = 0;
  lives = 3;
  milestone = 0;
  milestoneTime = -Infinity;
  hitTime = -Infinity;
  wrongTime = -Infinity;

  get gameOver(): boolean {
    return this.lives <= 0;
  }

  hit(nowMs: number, multiplier = 1): void {
    this.hits++;
    this.combo++;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    this.points += 100 * Math.min(this.combo, 10) * multiplier;
    this.hitTime = nowMs;
    if (this.combo % MILESTONE_EVERY === 0) {
      this.milestone = this.combo;
      this.milestoneTime = nowMs;
    }
  }

  miss(): void {
    this.misses++;
    this.combo = 0;
  }

  loseLife(): void {
    this.lives--;
    this.combo = 0;
  }

  /** Records a wrong note. Returns false when it falls in the grace period after a hit. */
  wrong(nowMs: number): boolean {
    if (nowMs - this.hitTime < HIT_GRACE_MS) return false;
    this.wrongTime = nowMs;
    return true;
  }
}
