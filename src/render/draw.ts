import type { LockedNote, PitchResult } from "../audio/PitchEngine.ts";
import type { Score } from "../game/Score.ts";
import { t } from "../i18n.ts";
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

const MILESTONE_MS = 1200;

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
    drawText(ctx, note.accidental, x - radius - 3, y, `${Math.max(10, radius * 1.6)}px serif`, color, "right", "middle");
  }
}

// ---- Fingering ----

const FINGERING_SCALE = 1.5;
const FINGERING_HEIGHT = 80 * FINGERING_SCALE;
/** Space that the fingering hint takes below its top, octave label included. */
export const FINGERING_HINT_HEIGHT = FINGERING_HEIGHT + 30;

/**
 * Draws the fingering of `midi` near the right edge: back view (2 thumb holes) on the left,
 * front view (8 finger holes) on the right, as on the standard fingering chart.
 */
export function drawFingeringHint(stage: Stage, midi: number, top: number): void {
  const holes = getFingering(midi);
  if (!holes) return;
  const { ctx } = stage;
  const scale = FINGERING_SCALE;
  const centerX = stage.width - 60;
  const bodyWidth = 16 * scale;
  const backX = centerX - 3 * scale - bodyWidth / 2;
  const frontX = centerX + 3 * scale + bodyWidth / 2;

  for (const bodyX of [backX, frontX]) {
    ctx.beginPath();
    ctx.moveTo(bodyX - bodyWidth * 0.3, top);
    ctx.lineTo(bodyX - bodyWidth / 2, top + 6 * scale);
    ctx.lineTo(bodyX - bodyWidth / 2, top + FINGERING_HEIGHT);
    ctx.lineTo(bodyX + bodyWidth / 2, top + FINGERING_HEIGHT);
    ctx.lineTo(bodyX + bodyWidth / 2, top + 6 * scale);
    ctx.lineTo(bodyX + bodyWidth * 0.3, top);
    ctx.closePath();
    ctx.fillStyle = COLORS.butter;
    ctx.fill();
    ctx.strokeStyle = COLORS.butterEdge;
    ctx.lineWidth = scale;
    ctx.stroke();
  }
  // holes: (10,) = 2 back holes then 8 front holes; 1 = closed, 0 = open, 0.5 = half closed
  holes.forEach((state, index) => {
    const x = index < 2 ? backX : frontX;
    const y = index < 2 ? top + (12 + index * 12) * scale : top + (8 + (index - 2) * 8.5) * scale;
    const radius = 3 * scale;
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
    ctx.lineWidth = 0.8;
    ctx.stroke();
  });
  const octave = midi >= 84 ? 2 : 1;
  drawText(ctx, `${t("octave")} ${octave}`, centerX, top + FINGERING_HEIGHT + 10, `14px ${FONT}`, COLORS.dim, "center");
}

// ---- HUD ----

function drawTunerGauge(ctx: CanvasRenderingContext2D, x: number, y: number, cents: number): void {
  const width = 120;
  const height = 6;
  const clamped = Math.max(-50, Math.min(50, cents));
  ctx.fillStyle = COLORS.track;
  ctx.fillRect(x, y, width, height);
  ctx.fillStyle = COLORS.butterEdge;
  ctx.fillRect(x + width * 0.2, y, width * 0.6, height);
  ctx.fillStyle = COLORS.mintEdge;
  ctx.fillRect(x + width * 0.35, y, width * 0.3, height);
  drawLine(ctx, x + width / 2, y - 1, x + width / 2, y + height + 1, COLORS.staff, 1);
  const color = Math.abs(clamped) < 10 ? COLORS.good : Math.abs(clamped) < 25 ? COLORS.warn : COLORS.bad;
  fillCircle(ctx, x + width / 2 + (clamped / 50) * (width / 2), y + height / 2, 5, color);
}

/** Draws the detected pitch and the lives (top left), and the score and the combo (top right). */
export function drawHud(stage: Stage, score: Score, view: View, showLives: boolean, nowMs: number): void {
  const { ctx, width, height } = stage;
  const { pitch, locked } = view;

  const name = pitch ? (view.solfege(pitch.midiNearest) ?? pitch.noteName) : "--";
  // The note turns green once it is held long enough to count as played.
  drawText(ctx, `${t("note")} ${name}`, 10, 10, `${locked ? "bold " : ""}18px ${FONT}`, locked ? COLORS.good : COLORS.text);
  const cents = pitch ? `${pitch.cents > 0 ? "+" : ""}${pitch.cents.toFixed(0)}` : "--";
  drawText(ctx, `${t("cents")} ${cents}`, 10, 36, `14px ${FONT}`, COLORS.dim);
  if (pitch) drawTunerGauge(ctx, 10, 62, pitch.cents);
  if (showLives) {
    const hearts = "♥".repeat(Math.max(0, score.lives)) + "♡".repeat(Math.max(0, 3 - score.lives));
    drawText(ctx, hearts, 10, 84, "26px sans-serif", COLORS.bad);
  }

  const narrow = width < 480;
  drawText(ctx, `${t("score")} ${score.points}`, width - 10, 10, `bold ${narrow ? 16 : 22}px ${FONT}`, COLORS.gold, "right");
  const milestoneProgress = (nowMs - score.milestoneTime) / MILESTONE_MS;
  const celebrating = milestoneProgress < 1;
  if (score.combo > 1) {
    const size = 16 * (celebrating ? 1 + (1 - milestoneProgress) * 1.5 : 1);
    drawText(ctx, `x${score.combo} ${t("combo")}`, width - 10, 38, `${size}px ${FONT}`, COLORS.combo, "right");
  }
  if (celebrating) {
    ctx.globalAlpha = 1 - milestoneProgress;
    for (let index = 0; index < 8; index++) {
      const angle = (index / 8) * Math.PI * 2;
      const distance = milestoneProgress * 80;
      fillCircle(ctx, width / 2 + Math.cos(angle) * distance, height / 2 + Math.sin(angle) * distance, 3, COLORS.gold);
    }
    ctx.globalAlpha = 1;
  }
}
