import type { LockedNote, PitchResult } from "../audio/PitchEngine.ts";
import type { Score } from "../game/Score.ts";
import { getLang, t } from "../i18n.ts";
import { getFingering } from "../music/fingerings.ts";
import type { ScaleNote } from "../music/MusicEngine.ts";
import type { Stage } from "./stage.ts";

export const COLORS = {
  ground: "#ede7ff",
  panel: "#ffffff",
  staff: "#2b2350",
  text: "#2b2350",
  dim: "#5b5380",
  good: "#14804e",
  warn: "#b86e00",
  bad: "#c2255c",
  gold: "#b07d00",
  combo: "#c2255c",
  butter: "#fff1b8",
  butterEdge: "#e8cf62",
  mint: "#c9f2dc",
  mintEdge: "#86d4ac",
  track: "#d8cef7",
  pink: "#ffd6e0",
  pinkEdge: "#f29bb4",
  sky: "#cfe4ff",
  skyEdge: "#8db9f2",
};

export const FONT = "Nunito, ui-rounded, system-ui, sans-serif";

/** What the player sees besides the game objects: the detected pitch and the display options. */
export interface View {
  pitch: PitchResult | null;
  locked: LockedNote | null;
  solfege(midi: number): string | undefined;
  showLabels: boolean;
  showFingering: boolean;
}

/** Height of the HUD block in the top-left corner, lives included. */
export const HUD_BOTTOM = 124;

const MILESTONE_MS = 1400;

export function drawText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  font: string,
  color: string,
  align: CanvasTextAlign = "left",
  baseline: CanvasTextBaseline = "top",
): void {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.fillText(text, x, y);
}

function drawLine(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  width: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

export function fillCircle(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string): void {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

// ---- Staff ----

const TOP_LINE_POSITION = 8;

/** Y of a staff position. Position 0 is the bottom line and each step is half a line gap. */
export function staffY(top: number, gap: number, staffPosition: number): number {
  return top + 4 * gap - (staffPosition * gap) / 2;
}

export function drawStaffLines(ctx: CanvasRenderingContext2D, left: number, right: number, top: number, gap: number): void {
  for (let index = 0; index < 5; index++) {
    drawLine(ctx, left, top + index * gap, right, top + index * gap, COLORS.staff, 2);
  }
}

/** Draws a note head with its stem, accidental and ledger lines on a staff that starts at `top`. */
export function drawStaffNote(
  ctx: CanvasRenderingContext2D,
  x: number,
  top: number,
  gap: number,
  radius: number,
  note: ScaleNote,
  color: string,
): void {
  const y = staffY(top, gap, note.staffPosition);
  const ledgerHalf = radius + Math.max(3, radius * 0.4);
  const ledger = (position: number) =>
    drawLine(ctx, x - ledgerHalf, staffY(top, gap, position), x + ledgerHalf, staffY(top, gap, position), COLORS.staff, 1);
  for (let position = -2; position >= note.staffPosition; position -= 2) ledger(position);
  for (let position = TOP_LINE_POSITION + 2; position <= note.staffPosition; position += 2) ledger(position);

  ctx.beginPath();
  ctx.ellipse(x, y, radius, radius * 0.75, 0, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  drawLine(ctx, x + radius - 1, y, x + radius - 1, y - radius * 3, color, Math.max(1.5, radius / 5));
  if (note.accidental) {
    drawText(ctx, note.accidental, x - radius - 3, y, `900 ${Math.max(11, radius * 2.2)}px ${FONT}`, color, "right", "middle");
  }
}

// ---- Shapes ----

export function fillRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
  color: string,
): void {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fillStyle = color;
  ctx.fill();
}

function drawHeart(ctx: CanvasRenderingContext2D, centerX: number, centerY: number, size: number, filled: boolean): void {
  const half = size / 2;
  ctx.beginPath();
  ctx.moveTo(centerX, centerY + half * 0.9);
  ctx.bezierCurveTo(centerX - half * 1.7, centerY - half * 0.1, centerX - half * 0.8, centerY - half * 1.4, centerX, centerY - half * 0.4);
  ctx.bezierCurveTo(centerX + half * 0.8, centerY - half * 1.4, centerX + half * 1.7, centerY - half * 0.1, centerX, centerY + half * 0.9);
  ctx.closePath();
  ctx.fillStyle = filled ? COLORS.bad : COLORS.panel;
  ctx.fill();
  ctx.strokeStyle = filled ? COLORS.bad : COLORS.track;
  ctx.lineWidth = 2.5;
  ctx.lineJoin = "round";
  ctx.stroke();
}

// A treble clef as one stroke on a 40 x 100 grid. The curl sits on y = 62, which goes on the G line.
const CLEF = new Path2D("M13 88C13 97 27 97 25 86L17 18C15 6 26 0 28 10C30 22 6 36 6 56C6 70 18 76 26 72C36 67 34 52 24 52C15 52 13 64 21 66");
const CLEF_G_LINE = 62;

/** Draws a treble clef on a staff whose top line is at `top`. `x` is the left edge of the clef. */
export function drawClef(ctx: CanvasRenderingContext2D, x: number, top: number, gap: number): void {
  const scale = (gap * 7.4) / 100;
  ctx.save();
  ctx.translate(x, top + 3 * gap - CLEF_G_LINE * scale);
  ctx.scale(scale, scale);
  ctx.strokeStyle = COLORS.staff;
  ctx.lineWidth = 3.6;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke(CLEF);
  fillCircle(ctx, 14, 87, 4.5, COLORS.staff);
  ctx.restore();
}

const SOLFEGE_UK: Record<string, string> = { do: "до", re: "ре", mi: "мі", fa: "фа", sol: "соль", la: "ля", ti: "сі" };

/** A note name for the screen: Ukrainian syllables in the Ukrainian interface, and real flat and sharp signs. */
export function noteLabel(solfege: string): string {
  const match = /^([a-z]+)(.*)$/.exec(solfege);
  if (!match) return solfege;
  const syllable = getLang() === "uk" ? (SOLFEGE_UK[match[1]] ?? match[1]) : match[1];
  return syllable + match[2].replace(/b/g, "♭").replace(/#/g, "♯");
}

// ---- Fingering ----

const FINGERING_SCALE = 1.7;
const FINGERING_HEIGHT = 80 * FINGERING_SCALE;
const FINGERING_CARD_WIDTH = 112;
// Hole positions measured on the chart, where the top front hole is at 38 and the bottom one at 146:
// (10,) = 2 back holes, then 8 front holes in two groups of four.
const HOLE_OFFSETS = [54, 118, 38, 54, 68, 82, 104, 118, 132, 146];
/** Height of the fingering card: the note name, the two views of the sopilka and the octave. */
export const FINGERING_HINT_HEIGHT = FINGERING_HEIGHT + 74;

/**
 * Draws a card with the fingering of `midi` near the right edge: front view (8 finger holes) on the
 * left and back view (2 thumb holes) on the right, with the holes spaced as on the printed
 * soprano sopilka fingering chart.
 */
export function drawFingeringHint(stage: Stage, midi: number, name: string, cardTop: number): void {
  const holes = getFingering(midi);
  if (!holes) return;
  const { ctx } = stage;
  const scale = FINGERING_SCALE;
  const centerX = stage.width - 12 - FINGERING_CARD_WIDTH / 2;
  const top = cardTop + 38;
  const bodyWidth = 16 * scale;
  const frontX = centerX - 4 * scale - bodyWidth / 2;
  const backX = centerX + 4 * scale + bodyWidth / 2;

  fillRoundRect(ctx, centerX - FINGERING_CARD_WIDTH / 2, cardTop, FINGERING_CARD_WIDTH, FINGERING_HINT_HEIGHT, 26, COLORS.panel);
  drawText(ctx, noteLabel(name), centerX, cardTop + 10, `900 18px ${FONT}`, COLORS.text, "center");
  for (const bodyX of [backX, frontX]) {
    ctx.beginPath();
    ctx.roundRect(bodyX - bodyWidth / 2, top, bodyWidth, FINGERING_HEIGHT, bodyWidth / 2);
    ctx.fillStyle = COLORS.butter;
    ctx.fill();
    ctx.strokeStyle = COLORS.butterEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  // holes: (10,) = 2 back holes then 8 front holes; 1 = closed, 0 = open, 0.5 = half closed
  holes.forEach((state, index) => {
    // The lowest front hole is for the little finger and sits a little to the left.
    const x = index < 2 ? backX : index === 9 ? frontX - 2 * scale : frontX;
    const y = top + (0.1 + ((HOLE_OFFSETS[index] - 38) / 108) * 0.8) * FINGERING_HEIGHT;
    const radius = 2.9 * scale;
    fillCircle(ctx, x, y, radius, state === 1 ? COLORS.text : COLORS.panel);
    if (state === 0.5) {
      ctx.beginPath();
      ctx.arc(x, y, radius, Math.PI / 2, -Math.PI / 2);
      ctx.fillStyle = COLORS.text;
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.strokeStyle = COLORS.text;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  });
  const octave = midi >= 84 ? 2 : 1;
  drawText(ctx, `${octave} ${t("octave")}`, centerX, top + FINGERING_HEIGHT + 10, `800 13px ${FONT}`, COLORS.dim, "center");
}

// ---- HUD ----

/** A bar with a dot: the dot is in the middle when the note is in tune. `cents` is the distance from true pitch. */
export function drawTunerGauge(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, cents: number): void {
  const height = 6;
  const clamped = Math.max(-50, Math.min(50, cents));
  fillRoundRect(ctx, x, y, width, height, 3, COLORS.track);
  fillRoundRect(ctx, x + width * 0.35, y, width * 0.3, height, 3, COLORS.mintEdge);
  const color = Math.abs(clamped) < 10 ? COLORS.good : Math.abs(clamped) < 25 ? COLORS.warn : COLORS.bad;
  fillCircle(ctx, x + width / 2 + (clamped / 50) * (width / 2), y + height / 2, 6, color);
}

const CONFETTI = [COLORS.butterEdge, COLORS.mintEdge, COLORS.pinkEdge, COLORS.skyEdge];

/** A burst of paper bits and the combo number, in the middle of the screen. `progress` runs from 0 to 1. */
function drawCelebration(ctx: CanvasRenderingContext2D, centerX: number, centerY: number, combo: number, progress: number): void {
  ctx.globalAlpha = 1 - progress;
  for (let index = 0; index < 18; index++) {
    const angle = (index / 18) * Math.PI * 2 + index;
    const distance = progress * (90 + (index % 3) * 40);
    ctx.save();
    ctx.translate(centerX + Math.cos(angle) * distance, centerY + Math.sin(angle) * distance + progress * progress * 70);
    ctx.rotate(angle + progress * 6);
    ctx.fillStyle = CONFETTI[index % CONFETTI.length];
    ctx.fillRect(-6, -3, 12, 6);
    ctx.restore();
  }
  drawText(ctx, `×${combo}`, centerX, centerY, `900 ${48 + progress * 30}px ${FONT}`, COLORS.text, "center", "middle");
  ctx.globalAlpha = 1;
}

/** Draws what the game hears and the lives (top left), and the score and the combo (top right). */
export function drawHud(stage: Stage, score: Score, view: View, showLives: boolean, nowMs: number): void {
  const { ctx, width, height } = stage;
  const { pitch, locked } = view;

  // The tile turns mint once the note is held long enough to count as played.
  fillRoundRect(ctx, 10, 10, 136, 70, 22, locked ? COLORS.mint : COLORS.panel);
  drawText(ctx, t("hear").toUpperCase(), 26, 19, `800 11px ${FONT}`, COLORS.dim);
  const name = pitch ? noteLabel(view.solfege(pitch.midiNearest) ?? pitch.noteName.replace("#", "♯")) : "–";
  drawText(ctx, name, 26, 31, `900 24px ${FONT}`, COLORS.text);
  if (pitch) drawTunerGauge(ctx, 26, 64, 104, pitch.cents);
  if (showLives) {
    for (let index = 0; index < 3; index++) drawHeart(ctx, 26 + index * 30, 102, 22, index < score.lives);
  }

  fillRoundRect(ctx, width - 146, 10, 136, 58, 22, COLORS.butter);
  drawText(ctx, t("score").toUpperCase(), width - 130, 19, `800 11px ${FONT}`, COLORS.dim);
  drawText(ctx, String(score.points), width - 130, 31, `900 24px ${FONT}`, COLORS.text);
  if (score.combo > 1) {
    const label = `×${score.combo}`;
    ctx.font = `900 18px ${FONT}`;
    const tileWidth = ctx.measureText(label).width + 32;
    const tileRight = width - 154;
    fillRoundRect(ctx, tileRight - tileWidth, 21, tileWidth, 36, 18, COLORS.pink);
    drawText(ctx, label, tileRight - tileWidth / 2, 39, `900 18px ${FONT}`, COLORS.text, "center", "middle");
  }
  const milestoneProgress = (nowMs - score.milestoneTime) / MILESTONE_MS;
  if (milestoneProgress < 1) drawCelebration(ctx, width / 2, height / 2, score.milestone, milestoneProgress);
}
