import { PROJECTILE_MS, type BattleEngine, type Monster } from "../game/BattleEngine.ts";
import {
  COLORS,
  FONT,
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
const HINT_TOP = 78;
const BOSS_SCALE = 1.7;
const BUBBLE_NOTE_STEP = 34;
// The crown of a boss needs more room under the card.
const BOSS_BUBBLE_LIFT = 1.8;
const HURT_MS = 500;
const BLINK_EVERY_MS = 3400;
const BLINK_MS = 130;
// A monster this close to the player starts to worry.
const WORRY_DISTANCE = 230;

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
  drawPlayer(ctx, playerX, playerY, view.pitch !== null, (nowMs - battle.hurtTime) / HURT_MS, nowMs);

  for (const monster of battle.monsters) {
    if (monster.deathTime >= 0) {
      drawPop(ctx, monster, Math.min(1, (nowMs - monster.deathTime) / DEATH_POP_MS));
      continue;
    }
    // A small hop makes the monster look like it walks.
    const hop = Math.abs(Math.sin(nowMs / 160 + monster.x)) * 4;
    const worried = Math.hypot(playerX - monster.x, playerY - monster.y) < WORRY_DISTANCE;
    drawMonster(ctx, monster, monster.y - hop, Math.sign(playerX - monster.x), worried);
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
    // Under the score tile: monsters walk lower than this, so the card does not hide them.
    drawFingeringHint(stage, nearest.scaleNote.midi, nearest.scaleNote.solfege, HINT_TOP);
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

/**
 * A sopilka player: `y` is the hip line, the feet are 25 pixels below it. The player lifts the sopilka
 * and puffs the cheeks while `playing`, blinks now and then, and shakes with closed eyes when `hurt`
 * (0 to 1, the progress of the shake; 1 or more means not hurt).
 */
function drawPlayer(ctx: CanvasRenderingContext2D, centerX: number, y: number, playing: boolean, hurt: number, nowMs: number): void {
  const shaking = hurt < 1;
  const x = centerX + (shaking ? Math.sin(hurt * Math.PI * 8) * 7 * (1 - hurt) : 0);
  ctx.strokeStyle = COLORS.text;
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x - 9, y + 4);
  ctx.lineTo(x - 9, y + 24);
  ctx.moveTo(x + 9, y + 4);
  ctx.lineTo(x + 9, y + 24);
  ctx.stroke();

  // The body rises and falls a little, like breathing.
  const breath = Math.sin(nowMs / 500) * 1.5;
  ctx.beginPath();
  ctx.roundRect(x - 20, y - 38 + breath, 40, 46 - breath, 15);
  outline(ctx, COLORS.panel);
  // Two embroidered stripes down the shirt.
  ctx.strokeStyle = COLORS.pinkEdge;
  ctx.lineWidth = 3;
  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  ctx.moveTo(x - 7, y - 34 + breath);
  ctx.lineTo(x - 7, y - 12);
  ctx.moveTo(x + 7, y - 34 + breath);
  ctx.lineTo(x + 7, y - 12);
  ctx.stroke();
  ctx.setLineDash([]);

  const headY = y - 58 + breath;
  ctx.beginPath();
  ctx.arc(x, headY, 20, 0, Math.PI * 2);
  outline(ctx, shaking ? COLORS.pink : COLORS.butter);
  ctx.beginPath();
  ctx.arc(x, headY - 3, 20, Math.PI, 0);
  ctx.quadraticCurveTo(x, headY - 13, x - 20, headY - 3);
  ctx.fillStyle = COLORS.text;
  ctx.fill();
  const eyesClosed = shaking || nowMs % BLINK_EVERY_MS < BLINK_MS;
  for (const eyeX of [x - 7, x + 7]) {
    if (eyesClosed) ctx.fillRect(eyeX - 3, headY + 2, 6, 2);
    else fillCircle(ctx, eyeX, headY + 3, 2.5, COLORS.text);
  }
  if (playing) fillCircle(ctx, x - 12, headY + 10, 4, COLORS.pinkEdge);

  // The sopilka, from the mouth up and to the right. It goes higher while the player plays.
  ctx.save();
  ctx.translate(x + 6, headY + 11);
  ctx.rotate(playing ? -0.62 : -0.3);
  ctx.beginPath();
  ctx.roundRect(0, -5, 50, 10, 5);
  outline(ctx, COLORS.butterEdge);
  for (const holeX of [20, 29, 38]) fillCircle(ctx, holeX, 0, 1.6, COLORS.text);
  ctx.restore();
}

function drawEye(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, look: number): void {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  outline(ctx, COLORS.panel);
  fillCircle(ctx, x + look * radius * 0.4, y + 1, radius * 0.45, COLORS.text);
}

/** A smile, or a frown when `worried`. */
function drawMouth(ctx: CanvasRenderingContext2D, y: number, halfWidth: number, worried: boolean): void {
  ctx.beginPath();
  ctx.moveTo(-halfWidth, y + (worried ? halfWidth * 0.6 : 0));
  ctx.quadraticCurveTo(0, y + (worried ? -halfWidth * 0.4 : halfWidth), halfWidth, y + (worried ? halfWidth * 0.6 : 0));
  ctx.strokeStyle = COLORS.text;
  ctx.lineWidth = 2.5;
  ctx.lineCap = "round";
  ctx.stroke();
}

function monsterScale(monster: Monster): number {
  return monster.boss ? BOSS_SCALE : 1;
}

/**
 * Draws a monster with its middle at (monster.x, y). There are three kinds. `look` is -1 or 1: the side
 * the monster looks at. A `worried` monster frowns and sweats. A boss is bigger and wears a crown.
 */
function drawMonster(ctx: CanvasRenderingContext2D, monster: Monster, y: number, look: number, worried: boolean): void {
  const size = MONSTER_SIZE;
  ctx.save();
  ctx.translate(monster.x, y);
  ctx.scale(monsterScale(monster), monsterScale(monster));
  if (monster.kind === 0) {
    // A ghost with a wavy hem.
    ctx.beginPath();
    ctx.moveTo(-size, size);
    ctx.lineTo(-size, 0);
    ctx.arc(0, 0, size, Math.PI, 0);
    ctx.lineTo(size, size);
    for (let step = 1; step <= 6; step++) {
      ctx.lineTo(size - (step * size) / 3, size - (step % 2 === 1 ? 8 : 0));
    }
    ctx.closePath();
    outline(ctx, COLORS.pink);
    drawEye(ctx, -9, -3, 6.5, look);
    drawEye(ctx, 9, -3, 6.5, look);
    drawMouth(ctx, 9, 5, worried);
  } else if (monster.kind === 1) {
    // A round one with two horns and teeth.
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * size * 0.75, -size * 0.6);
      ctx.lineTo(side * size * 0.95, -size * 1.4);
      ctx.lineTo(side * size * 0.3, -size * 0.9);
      ctx.closePath();
      outline(ctx, COLORS.mintEdge);
    }
    ctx.beginPath();
    ctx.arc(0, 0, size, 0, Math.PI * 2);
    outline(ctx, COLORS.mint);
    drawEye(ctx, -9, -5, 6.5, look);
    drawEye(ctx, 9, -5, 6.5, look);
    ctx.beginPath();
    ctx.moveTo(-10, 9);
    ctx.lineTo(10, 9);
    ctx.lineTo(6, 16);
    ctx.lineTo(0, 10);
    ctx.lineTo(-6, 16);
    ctx.closePath();
    outline(ctx, COLORS.panel);
  } else {
    // A square jelly with one eye and three legs.
    ctx.strokeStyle = COLORS.text;
    ctx.lineWidth = OUTLINE;
    ctx.lineCap = "round";
    ctx.beginPath();
    for (const legX of [-14, 0, 14]) {
      ctx.moveTo(legX, size - 2);
      ctx.lineTo(legX, size + 8);
    }
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-size, -size, size * 2, size * 2, 16);
    outline(ctx, COLORS.sky);
    drawEye(ctx, 0, -5, 10, look);
    drawMouth(ctx, 11, 8, worried);
  }
  if (worried) {
    ctx.beginPath();
    ctx.moveTo(size * 0.95, -size * 1.05);
    ctx.quadraticCurveTo(size * 1.3, -size * 0.55, size * 0.95, -size * 0.5);
    ctx.quadraticCurveTo(size * 0.6, -size * 0.55, size * 0.95, -size * 1.05);
    outline(ctx, COLORS.sky);
  }
  if (monster.boss) {
    ctx.beginPath();
    ctx.moveTo(-14, -size + 2);
    ctx.lineTo(-16, -size - 16);
    ctx.lineTo(-7, -size - 8);
    ctx.lineTo(0, -size - 19);
    ctx.lineTo(7, -size - 8);
    ctx.lineTo(16, -size - 16);
    ctx.lineTo(14, -size + 2);
    ctx.closePath();
    outline(ctx, COLORS.butterEdge);
  }
  ctx.restore();
}

/**
 * The white card above a monster with its note on a small staff, and the note name below the staff.
 * The card of a boss also shows, paler, the notes that come after the current one.
 */
function drawBubble(ctx: CanvasRenderingContext2D, monster: Monster, y: number, showLabel: boolean): void {
  const { x } = monster;
  const notes = [monster.scaleNote, ...monster.queue.map((picked) => picked.scaleNote)];
  const bubbleWidth = BUBBLE_WIDTH + (notes.length - 1) * BUBBLE_NOTE_STEP;
  const bubbleHeight = showLabel ? 74 : 54;
  const reach = MONSTER_SIZE * monsterScale(monster);
  // A monster near the top edge has no room above it, so its card goes below.
  const lift = reach * (monster.boss ? BOSS_BUBBLE_LIFT : 1.4) + 10;
  const above = y - lift - bubbleHeight > 4;
  const top = above ? y - lift - bubbleHeight : y + reach + 22;
  const bottom = top + bubbleHeight;
  fillRoundRect(ctx, x - bubbleWidth / 2, top, bubbleWidth, bubbleHeight, 16, COLORS.panel);
  ctx.beginPath();
  const tailBase = above ? bottom - 1 : top + 1;
  ctx.moveTo(x - 7, tailBase);
  ctx.lineTo(x, tailBase + (above ? 10 : -10));
  ctx.lineTo(x + 7, tailBase);
  ctx.fillStyle = COLORS.panel;
  ctx.fill();

  const staffTop = top + 16;
  drawStaffLines(ctx, x - bubbleWidth / 2 + 8, x + bubbleWidth / 2 - 8, staffTop, MINI_GAP);
  notes.forEach((note, index) => {
    const noteX = x + (index - (notes.length - 1) / 2) * BUBBLE_NOTE_STEP;
    ctx.globalAlpha = index === 0 ? 1 : 0.4;
    drawStaffNote(ctx, noteX, staffTop, MINI_GAP, MINI_RADIUS, note, COLORS.text);
  });
  ctx.globalAlpha = 1;
  if (showLabel) {
    drawText(ctx, noteLabel(monster.scaleNote.solfege), x, bottom - 6, `900 14px ${FONT}`, COLORS.text, "center", "bottom");
  }
}

/** A defeated monster pops: a ring and six paper bits fly out. `progress` runs from 0 to 1. */
function drawPop(ctx: CanvasRenderingContext2D, monster: Monster, progress: number): void {
  ctx.globalAlpha = 1 - progress;
  ctx.beginPath();
  const size = MONSTER_SIZE * monsterScale(monster);
  ctx.arc(monster.x, monster.y, size * (0.8 + progress * 1.2), 0, Math.PI * 2);
  ctx.strokeStyle = COLORS.butterEdge;
  ctx.lineWidth = 6;
  ctx.stroke();
  const colors = [COLORS.pinkEdge, COLORS.mintEdge, COLORS.skyEdge];
  for (let index = 0; index < 6; index++) {
    const angle = (index / 6) * Math.PI * 2;
    const distance = size * (1 + progress * 2);
    fillCircle(ctx, monster.x + Math.cos(angle) * distance, monster.y + Math.sin(angle) * distance, 5, colors[index % 3]);
  }
  ctx.globalAlpha = 1;
}
