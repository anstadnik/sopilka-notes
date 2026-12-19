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
  fillRoundRect,
  noteLabel,
  type View,
} from "./draw.ts";
import type { Stage } from "./stage.ts";

const MONSTER_SIZE = 26;
const MINI_GAP = 6;
const MINI_RADIUS = 4;
const BUBBLE_WIDTH = 64;
const WRONG_FLASH_MS = 400;
const DEATH_POP_MS = 400;
const OUTLINE = 3;
const HILL = "#ddf6e8";

export function renderBattle(stage: Stage, battle: BattleEngine, view: View, nowMs: number): void {
  const { ctx, width, height } = stage;
  const { playerX, playerY } = battle;
  const groundY = playerY + 30;
  drawScene(ctx, width, height, groundY);

  const wrongElapsed = nowMs - battle.score.wrongTime;
  if (wrongElapsed < WRONG_FLASH_MS) {
    ctx.globalAlpha = 1 - wrongElapsed / WRONG_FLASH_MS;
    ctx.strokeStyle = COLORS.pinkEdge;
    ctx.lineWidth = 20;
    ctx.strokeRect(0, 0, width, height);
    ctx.globalAlpha = 1;
  }
  drawPlayer(ctx, playerX, playerY);

  for (const monster of battle.monsters) {
    if (monster.deathTime >= 0) {
      drawPop(ctx, monster, Math.min(1, (nowMs - monster.deathTime) / DEATH_POP_MS));
      continue;
    }
    // A small hop makes the monster look like it walks.
    const hop = Math.abs(Math.sin(nowMs / 160 + monster.x)) * 4;
    drawMonster(ctx, monster, monster.y - hop);
    drawBubble(ctx, monster, monster.y - hop, view.showLabels);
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

function drawScene(ctx: CanvasRenderingContext2D, width: number, height: number, groundY: number): void {
  ctx.fillStyle = COLORS.ground;
  ctx.fillRect(0, 0, width, height);

  fillCircle(ctx, width * 0.8, height * 0.24, Math.min(52, width * 0.09), COLORS.butter);
  for (const [fractionX, fractionY, size] of [[0.16, 0.2, 1], [0.56, 0.3, 0.8]]) {
    const x = width * fractionX;
    const y = height * fractionY;
    fillRoundRect(ctx, x, y, 170 * size, 44 * size, 22 * size, COLORS.panel);
    fillRoundRect(ctx, x + 40 * size, y - 24 * size, 96 * size, 44 * size, 22 * size, COLORS.panel);
  }

  ctx.fillStyle = HILL;
  for (const [fractionX, radiusX, radiusY] of [[0.2, 0.36, 110], [0.82, 0.42, 140]]) {
    ctx.beginPath();
    ctx.ellipse(width * fractionX, groundY + 20, width * radiusX, radiusY, 0, Math.PI, 0);
    ctx.fill();
  }
  ctx.fillStyle = COLORS.mint;
  ctx.fillRect(0, groundY, width, height - groundY);
  fillRoundRect(ctx, 0, groundY - 3, width, 7, 3.5, COLORS.mintEdge);
}

function outline(ctx: CanvasRenderingContext2D, fill: string): void {
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = COLORS.text;
  ctx.lineWidth = OUTLINE;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.stroke();
}

/** A sopilka player: `y` is the hip line, the feet are 25 pixels below it. */
function drawPlayer(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.strokeStyle = COLORS.text;
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x - 9, y + 4);
  ctx.lineTo(x - 9, y + 24);
  ctx.moveTo(x + 9, y + 4);
  ctx.lineTo(x + 9, y + 24);
  ctx.stroke();

  ctx.beginPath();
  ctx.roundRect(x - 20, y - 38, 40, 46, 15);
  outline(ctx, COLORS.panel);
  // Two embroidered stripes down the shirt.
  ctx.strokeStyle = COLORS.pinkEdge;
  ctx.lineWidth = 3;
  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  ctx.moveTo(x - 7, y - 34);
  ctx.lineTo(x - 7, y - 12);
  ctx.moveTo(x + 7, y - 34);
  ctx.lineTo(x + 7, y - 12);
  ctx.stroke();
  ctx.setLineDash([]);

  const headY = y - 58;
  ctx.beginPath();
  ctx.arc(x, headY, 20, 0, Math.PI * 2);
  outline(ctx, COLORS.butter);
  ctx.beginPath();
  ctx.arc(x, headY - 3, 20, Math.PI, 0);
  ctx.quadraticCurveTo(x, headY - 13, x - 20, headY - 3);
  ctx.fillStyle = COLORS.text;
  ctx.fill();
  fillCircle(ctx, x - 7, headY + 3, 2.5, COLORS.text);
  fillCircle(ctx, x + 7, headY + 3, 2.5, COLORS.text);

  // The sopilka, from the mouth up and to the right.
  ctx.save();
  ctx.translate(x + 6, headY + 11);
  ctx.rotate(-0.42);
  ctx.beginPath();
  ctx.roundRect(0, -5, 50, 10, 5);
  outline(ctx, COLORS.butterEdge);
  for (const holeX of [20, 29, 38]) fillCircle(ctx, holeX, 0, 1.6, COLORS.text);
  ctx.restore();
}

function drawEye(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number): void {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  outline(ctx, COLORS.panel);
  fillCircle(ctx, x + 1, y + 1, radius * 0.45, COLORS.text);
}

function drawSmile(ctx: CanvasRenderingContext2D, x: number, y: number, halfWidth: number): void {
  ctx.beginPath();
  ctx.moveTo(x - halfWidth, y);
  ctx.quadraticCurveTo(x, y + halfWidth, x + halfWidth, y);
  ctx.strokeStyle = COLORS.text;
  ctx.lineWidth = 2.5;
  ctx.lineCap = "round";
  ctx.stroke();
}

/** Three kinds of monster, picked by the note, so that a note always has the same monster. */
function drawMonster(ctx: CanvasRenderingContext2D, monster: Monster, y: number): void {
  const { x } = monster;
  const size = MONSTER_SIZE;
  const kind = monster.scaleNote.midi % 3;
  if (kind === 0) {
    // A ghost with a wavy hem.
    ctx.beginPath();
    ctx.moveTo(x - size, y + size);
    ctx.lineTo(x - size, y);
    ctx.arc(x, y, size, Math.PI, 0);
    ctx.lineTo(x + size, y + size);
    for (let step = 1; step <= 6; step++) {
      ctx.lineTo(x + size - (step * size) / 3, y + size - (step % 2 === 1 ? 8 : 0));
    }
    ctx.closePath();
    outline(ctx, COLORS.pink);
    drawEye(ctx, x - 9, y - 3, 6.5);
    drawEye(ctx, x + 9, y - 3, 6.5);
    drawSmile(ctx, x, y + 9, 5);
  } else if (kind === 1) {
    // A round one with two horns and teeth.
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + side * size * 0.75, y - size * 0.6);
      ctx.lineTo(x + side * size * 0.95, y - size * 1.4);
      ctx.lineTo(x + side * size * 0.3, y - size * 0.9);
      ctx.closePath();
      outline(ctx, COLORS.mintEdge);
    }
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    outline(ctx, COLORS.mint);
    drawEye(ctx, x - 9, y - 5, 6.5);
    drawEye(ctx, x + 9, y - 5, 6.5);
    ctx.beginPath();
    ctx.moveTo(x - 10, y + 9);
    ctx.lineTo(x + 10, y + 9);
    ctx.lineTo(x + 6, y + 16);
    ctx.lineTo(x, y + 10);
    ctx.lineTo(x - 6, y + 16);
    ctx.closePath();
    outline(ctx, COLORS.panel);
  } else {
    // A square jelly with one eye and three legs.
    ctx.strokeStyle = COLORS.text;
    ctx.lineWidth = OUTLINE;
    ctx.lineCap = "round";
    ctx.beginPath();
    for (const legX of [-14, 0, 14]) {
      ctx.moveTo(x + legX, y + size - 2);
      ctx.lineTo(x + legX, y + size + 8);
    }
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(x - size, y - size, size * 2, size * 2, 16);
    outline(ctx, COLORS.sky);
    drawEye(ctx, x, y - 5, 10);
    drawSmile(ctx, x, y + 11, 8);
  }
}

/** The white card above a monster with its note on a small staff, and the note name below the staff. */
function drawBubble(ctx: CanvasRenderingContext2D, monster: Monster, y: number, showLabel: boolean): void {
  const { x } = monster;
  const bubbleHeight = showLabel ? 74 : 54;
  // A monster near the top edge has no room above it, so its card goes below.
  const above = y - MONSTER_SIZE * 1.4 - 10 - bubbleHeight > 4;
  const top = above ? y - MONSTER_SIZE * 1.4 - 10 - bubbleHeight : y + MONSTER_SIZE + 22;
  const bottom = top + bubbleHeight;
  fillRoundRect(ctx, x - BUBBLE_WIDTH / 2, top, BUBBLE_WIDTH, bubbleHeight, 16, COLORS.panel);
  ctx.beginPath();
  const tailBase = above ? bottom - 1 : top + 1;
  ctx.moveTo(x - 7, tailBase);
  ctx.lineTo(x, tailBase + (above ? 10 : -10));
  ctx.lineTo(x + 7, tailBase);
  ctx.fillStyle = COLORS.panel;
  ctx.fill();

  const staffTop = top + 16;
  drawStaffLines(ctx, x - BUBBLE_WIDTH / 2 + 8, x + BUBBLE_WIDTH / 2 - 8, staffTop, MINI_GAP);
  drawStaffNote(ctx, x, staffTop, MINI_GAP, MINI_RADIUS, monster.scaleNote, COLORS.text);
  if (showLabel) {
    drawText(ctx, noteLabel(monster.scaleNote.solfege), x, bottom - 6, `900 14px ${FONT}`, COLORS.text, "center", "bottom");
  }
}

/** A defeated monster pops: a ring and six paper bits fly out. `progress` runs from 0 to 1. */
function drawPop(ctx: CanvasRenderingContext2D, monster: Monster, progress: number): void {
  ctx.globalAlpha = 1 - progress;
  ctx.beginPath();
  ctx.arc(monster.x, monster.y, MONSTER_SIZE * (0.8 + progress * 1.2), 0, Math.PI * 2);
  ctx.strokeStyle = COLORS.butterEdge;
  ctx.lineWidth = 6;
  ctx.stroke();
  const colors = [COLORS.pinkEdge, COLORS.mintEdge, COLORS.skyEdge];
  for (let index = 0; index < 6; index++) {
    const angle = (index / 6) * Math.PI * 2;
    const distance = MONSTER_SIZE * (1 + progress * 2);
    fillCircle(ctx, monster.x + Math.cos(angle) * distance, monster.y + Math.sin(angle) * distance, 5, colors[index % 3]);
  }
  ctx.globalAlpha = 1;
}
