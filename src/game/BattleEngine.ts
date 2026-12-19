import type { MusicEngine, ScaleNote } from "../music/MusicEngine.ts";
import { NotePicker, type PickedNote } from "./NotePicker.ts";
import { Score } from "./Score.ts";

export interface Monster {
  scaleNote: ScaleNote;
  picked: PickedNote;
  x: number;
  y: number;
  speed: number;
  /** Which of the three looks the monster has. It stays the same when a boss moves to its next note. */
  kind: number;
  /** A boss needs several notes: these are the ones after `picked`. Empty for an ordinary monster. */
  queue: PickedNote[];
  boss: boolean;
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
const BOSS_EVERY = 20;
const BOSS_NOTES = 3;
const BOSS_SPEED = 0.5;
const BOSS_POINTS = 3;
export const PROJECTILE_MS = 300;

/**
 * Monster defense mode: monsters walk to the player and each one dies from its own note.
 * After every BOSS_EVERY hits a boss comes: it is slow and needs BOSS_NOTES notes in a row.
 */
export class BattleEngine {
  monsters: Monster[] = [];
  projectiles: Projectile[] = [];
  readonly score = new Score();
  playerX = 400;
  playerY = 300;
  /** Game-clock time when a monster last reached the player. */
  hurtTime = -Infinity;
  private width = 800;
  private lastSpawn = -Infinity;
  private nextBossAt = BOSS_EVERY;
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
      const boss = this.score.hits >= this.nextBossAt;
      if (boss) this.nextBossAt += BOSS_EVERY;
      this.spawn(boss);
    }

    for (const monster of this.alive) {
      const distance = this.distanceToPlayer(monster);
      if (distance < KILL_RADIUS) {
        monster.deathTime = nowMs;
        this.hurtTime = nowMs;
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

  private spawn(boss: boolean): void {
    // Monsters come in from the left and right edges, below the score tiles at the top.
    const x = Math.random() < 0.5 ? -40 : this.width + 40;
    const y = this.playerY * (0.4 + Math.random() * 0.6) + (boss ? 0 : Math.random() * 40);

    const [picked, ...queue] = Array.from({ length: boss ? BOSS_NOTES : 1 }, () => this.picker.next());
    const speed = Math.min(BASE_SPEED + this.score.hits * SPEED_PER_KILL, MAX_SPEED) * (boss ? BOSS_SPEED : 1);
    this.monsters.push({
      scaleNote: picked.scaleNote, picked, x, y, speed, kind: picked.scaleNote.midi % 3, queue, boss, deathTime: -Infinity,
    });
  }

  /** The player played `midi`. It kills the nearest monster with that note, or counts as a wrong note. */
  play(midi: number, nowMs: number): void {
    if (this.over) return;
    const target = this.nearest(midi);
    if (!target) {
      this.score.wrong(nowMs);
      return;
    }
    this.picker.report(target.picked, true);
    this.projectiles.push({ toX: target.x, toY: target.y, startTime: nowMs });
    const next = target.queue.shift();
    if (next) {
      target.picked = next;
      target.scaleNote = next.scaleNote;
      this.score.hit(nowMs);
      return;
    }
    target.deathTime = nowMs;
    this.score.hit(nowMs, target.boss ? BOSS_POINTS : 1);
  }
}
