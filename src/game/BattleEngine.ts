import type { MusicEngine, ScaleNote } from "../music/MusicEngine.ts";
import { NotePicker, type PickedNote } from "./NotePicker.ts";
import { Score } from "./Score.ts";

export interface Monster {
  scaleNote: ScaleNote;
  picked: PickedNote;
  x: number;
  y: number;
  speed: number;
  /** Game-clock time of death, -Infinity while alive. */
  deathTime: number;
}

export interface Projectile {
  toX: number;
  toY: number;
  startTime: number;
}

const BASE_SPEED = 30;
const SPEED_PER_KILL = 2;
const MAX_SPEED = 120;
const BASE_SPAWN_INTERVAL = 2500;
const SPAWN_INTERVAL_PER_KILL = 30;
const MIN_SPAWN_INTERVAL = 800;
const KILL_RADIUS = 40;
const DEATH_LINGER_MS = 400;
export const PROJECTILE_MS = 300;

/** Monster defense mode: monsters walk to the player and each one dies from its own note. */
export class BattleEngine {
  monsters: Monster[] = [];
  projectiles: Projectile[] = [];
  readonly score = new Score();
  playerX = 400;
  playerY = 300;
  private width = 800;
  private lastSpawn = -Infinity;
  private readonly picker: NotePicker;

  constructor(music: MusicEngine) {
    this.picker = new NotePicker(music);
  }

  get over(): boolean {
    return this.score.gameOver;
  }

  setSize(width: number, height: number): void {
    this.width = width;
    this.playerX = width / 2;
    this.playerY = height - 80;
  }

  private distanceToPlayer(monster: Monster): number {
    return Math.hypot(this.playerX - monster.x, this.playerY - monster.y);
  }

  private get alive(): Monster[] {
    return this.monsters.filter((monster) => monster.deathTime < 0);
  }

  /** The living monster nearest to the player, optionally only among those with the given note. */
  nearest(midi?: number): Monster | undefined {
    let best: Monster | undefined;
    for (const monster of this.alive) {
      if (midi !== undefined && monster.scaleNote.midi !== midi) continue;
      if (!best || this.distanceToPlayer(monster) < this.distanceToPlayer(best)) best = monster;
    }
    return best;
  }

  update(dt: number, nowMs: number): void {
    if (this.over) return;

    const spawnInterval = Math.max(BASE_SPAWN_INTERVAL - this.score.hits * SPAWN_INTERVAL_PER_KILL, MIN_SPAWN_INTERVAL);
    if (this.alive.length === 0 || nowMs - this.lastSpawn > spawnInterval) {
      this.lastSpawn = nowMs;
      this.spawn();
    }

    for (const monster of this.alive) {
      const distance = this.distanceToPlayer(monster);
      if (distance < KILL_RADIUS) {
        monster.deathTime = nowMs;
        this.score.loseLife();
        this.picker.report(monster.picked, false);
        continue;
      }
      monster.x += ((this.playerX - monster.x) / distance) * monster.speed * dt;
      monster.y += ((this.playerY - monster.y) / distance) * monster.speed * dt;
    }

    this.monsters = this.monsters.filter(
      (monster) => monster.deathTime < 0 || nowMs - monster.deathTime < DEATH_LINGER_MS,
    );
    this.projectiles = this.projectiles.filter((projectile) => nowMs - projectile.startTime < PROJECTILE_MS + 100);
  }

  private spawn(): void {
    const side = Math.random();
    const beside = this.playerY - 50 + Math.random() * 100;
    const below = this.playerY + 10 + Math.random() * 40;
    let x: number, y: number;
    if (side < 0.15) [x, y] = [-30, beside];
    else if (side < 0.3) [x, y] = [this.width + 30, beside];
    else if (side < 0.45) [x, y] = [Math.random() * this.width * 0.3, -30];
    else if (side < 0.6) [x, y] = [this.width * (0.7 + Math.random() * 0.3), -30];
    else if (side < 0.73) [x, y] = [this.width * (0.3 + Math.random() * 0.4), -30];
    else if (side < 0.87) [x, y] = [-30, below];
    else [x, y] = [this.width + 30, below];

    const picked = this.picker.next();
    const speed = Math.min(BASE_SPEED + this.score.hits * SPEED_PER_KILL, MAX_SPEED);
    this.monsters.push({ scaleNote: picked.scaleNote, picked, x, y, speed, deathTime: -Infinity });
  }

  /** The player played `midi`. It kills the nearest monster with that note, or counts as a wrong note. */
  play(midi: number, nowMs: number): void {
    if (this.over) return;
    const target = this.nearest(midi);
    if (!target) {
      this.score.wrong(nowMs);
      return;
    }
    target.deathTime = nowMs;
    this.score.hit(nowMs);
    this.picker.report(target.picked, true);
    this.projectiles.push({ toX: target.x, toY: target.y, startTime: nowMs });
  }
}
