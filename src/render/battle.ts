import { PROJECTILE_MS, type BattleEngine, type Monster } from "../game/BattleEngine.ts";
import {
  COLORS,
  FONT,
  FINGERING_HINT_HEIGHT,
  drawFingeringHint,
  drawHud,
  drawStaffLines,
  drawStaffNote,
  drawText,
  fillCircle,
  noteLabel,
  type View,
} from "./draw.ts";
import type { Stage } from "./stage.ts";

const MONSTER_RADIUS = 18;
const MINI_GAP = 6;
const MINI_RADIUS = 4;
const MINI_STAFF_HALF_WIDTH = 25;
const WRONG_FLASH_MS = 400;
const DEATH_FLASH_MS = 400;

export function renderBattle(stage: Stage, battle: BattleEngine, view: View, nowMs: number): void {
  const { ctx, width, height } = stage;
  const { playerX, playerY } = battle;
  ctx.fillStyle = COLORS.ground;
  ctx.fillRect(0, 0, width, height);

  const groundY = playerY + 30;
  ctx.fillStyle = COLORS.mint;
  ctx.fillRect(0, groundY, width, height - groundY);
  ctx.fillStyle = COLORS.mintEdge;
  ctx.fillRect(0, groundY - 1, width, 2);

  const wrongElapsed = nowMs - battle.score.wrongTime;
  if (wrongElapsed < WRONG_FLASH_MS) {
    const fade = 1 - wrongElapsed / WRONG_FLASH_MS;
    ctx.strokeStyle = `rgba(255, 0, 0, ${0.35 * fade})`;
    ctx.lineWidth = 24;
    ctx.strokeRect(0, 0, width, height);
    fillCircle(ctx, playerX, playerY - 20, 40, `rgba(255, 34, 34, ${0.2 * fade})`);
  }
  drawPlayer(ctx, playerX, playerY);

  for (const monster of battle.monsters) {
    if (monster.deathTime >= 0) {
      const fade = Math.max(0, 1 - (nowMs - monster.deathTime) / DEATH_FLASH_MS);
      fillCircle(ctx, monster.x, monster.y, MONSTER_RADIUS * (1.5 - fade * 0.5), `rgba(232, 207, 98, ${fade * 0.9})`);
      continue;
    }
    drawMonster(ctx, monster);
    if (view.showLabels) {
      drawText(ctx, noteLabel(monster.scaleNote.solfege), monster.x, monster.y + MONSTER_RADIUS + 5, `800 13px ${FONT}`, COLORS.text, "center");
    }
  }

  for (const projectile of battle.projectiles) {
    const progress = (nowMs - projectile.startTime) / PROJECTILE_MS;
    if (progress >= 1) continue;
    const eased = 1 - (1 - progress) ** 2;
    const fromY = playerY - 40;
    const x = playerX + (projectile.toX - playerX) * eased;
    const y = fromY + (projectile.toY - fromY) * eased;
    // The shot is a flying note.
    fillCircle(ctx, x, y, 14, COLORS.butter);
    fillCircle(ctx, x - 2, y + 3, 5.5, COLORS.text);
    ctx.fillStyle = COLORS.text;
    ctx.fillRect(x + 2, y - 9, 2.5, 12);
  }

  const nearest = battle.nearest();
  if (view.showFingering && nearest) {
    drawFingeringHint(stage, nearest.scaleNote.midi, nearest.scaleNote.solfege, height / 2 - FINGERING_HINT_HEIGHT / 2);
  }

  drawHud(stage, battle.score, view, true, nowMs);
}

function drawPlayer(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.strokeStyle = "#3366aa";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x - 6, y + 5);
  ctx.lineTo(x - 10, y + 25);
  ctx.moveTo(x + 6, y + 5);
  ctx.lineTo(x + 10, y + 25);
  ctx.stroke();
  ctx.fillStyle = "#3366aa";
  ctx.beginPath();
  ctx.roundRect(x - 12, y - 35, 24, 40, 4);
  ctx.fill();
  fillCircle(ctx, x, y - 48, 14, "#ffcc88");
  fillCircle(ctx, x - 4, y - 50, 2, "#222222");
  fillCircle(ctx, x + 4, y - 50, 2, "#222222");
  // The sopilka
  ctx.strokeStyle = "#cc8844";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x + 6, y - 44);
  ctx.lineTo(x + 35, y - 20);
  ctx.stroke();
  ctx.lineCap = "butt";
}

function drawMonster(ctx: CanvasRenderingContext2D, monster: Monster): void {
  const { x, y } = monster;
  // Each note has its own body colour.
  fillCircle(ctx, x, y, MONSTER_RADIUS, `hsl(${(monster.scaleNote.midi * 37) % 360}, 75%, 76%)`);
  ctx.strokeStyle = COLORS.text;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  fillCircle(ctx, x - 6, y - 4, 5, "#ffffff");
  fillCircle(ctx, x + 6, y - 4, 5, "#ffffff");
  fillCircle(ctx, x - 5, y - 4, 2.5, "#111111");
  fillCircle(ctx, x + 7, y - 4, 2.5, "#111111");
  ctx.beginPath();
  ctx.moveTo(x - 5, y + 6);
  ctx.quadraticCurveTo(x, y + 12, x + 5, y + 6);
  ctx.strokeStyle = "#111111";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const staffTop = y - MONSTER_RADIUS - 4 * MINI_GAP - 15;
  drawStaffLines(ctx, x - MINI_STAFF_HALF_WIDTH, x + MINI_STAFF_HALF_WIDTH, staffTop, MINI_GAP);
  drawStaffNote(ctx, x, staffTop, MINI_GAP, MINI_RADIUS, monster.scaleNote, COLORS.text);
}
