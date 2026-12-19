import { HIT_LINGER_MS, STOP_X, type SheetEngine } from "../game/SheetEngine.ts";
import { t } from "../i18n.ts";
import {
  COLORS,
  FONT,
  FINGERING_HINT_HEIGHT,
  HUD_BOTTOM,
  drawClef,
  drawFingeringHint,
  drawHud,
  drawStaffLines,
  drawStaffNote,
  drawText,
  fillRoundRect,
  noteLabel,
  staffY,
  type View,
} from "./draw.ts";
import type { Stage } from "./stage.ts";

const WRONG_FLASH_MS = 300;
const MISS_FADE_MS = 600;
// Space that the button bar takes at the bottom of the screen.
const BUTTON_BAR = 70;

export function renderSheet(stage: Stage, game: SheetEngine, view: View, nowMs: number): void {
  const { ctx, width, height } = stage;
  ctx.fillStyle = COLORS.ground;
  ctx.fillRect(0, 0, width, height);

  // The staff shrinks on short screens. The highest note sits 3.5 gaps above the top line, stem included.
  const gap = Math.max(14, Math.min(24, Math.floor(height / 22)));
  const radius = gap * 0.42;
  const top = HUD_BOTTOM + gap * 3.5;

  // A white card behind the staff, tall enough for the highest and the lowest note.
  fillRoundRect(ctx, 10, top - gap * 4.5, width - 20, gap * 12, gap * 1.5, COLORS.panel);
  // The yellow lane marks where a note is played.
  fillRoundRect(ctx, STOP_X - gap * 1.2, top - gap * 4, gap * 2.4, gap * 11, gap * 1.2, COLORS.butter);
  drawText(ctx, t("playHere").toUpperCase(), STOP_X, top + gap * 6.2, `800 10px ${FONT}`, COLORS.dim, "center");
  drawStaffLines(ctx, 24, width - 24, top, gap);
  drawClef(ctx, 22, top, gap);

  for (const note of game.notes) {
    let color = COLORS.text;
    let x = note.x;
    const y = staffY(top, gap, note.scaleNote.staffPosition);
    const wrongElapsed = nowMs - note.wrongTime;
    if (note.hitTime >= 0) {
      const progress = Math.min(1, (nowMs - note.hitTime) / HIT_LINGER_MS);
      color = COLORS.good;
      ctx.globalAlpha = 1 - progress;
      ctx.beginPath();
      ctx.arc(x, y, radius * (1.6 + progress * 2.4), 0, Math.PI * 2);
      ctx.strokeStyle = COLORS.mintEdge;
      ctx.lineWidth = 5;
      ctx.stroke();
    } else if (note.missedTime >= 0) {
      color = COLORS.bad;
      ctx.globalAlpha = Math.max(0.15, 1 - (nowMs - note.missedTime) / MISS_FADE_MS);
    } else if (wrongElapsed < WRONG_FLASH_MS) {
      color = COLORS.bad;
      x += Math.sin(wrongElapsed * 0.05) * 4 * (1 - wrongElapsed / WRONG_FLASH_MS);
    }
    drawStaffNote(ctx, x, top, gap, radius, note.scaleNote, color);
    if (view.showLabels) {
      drawText(ctx, noteLabel(note.scaleNote.solfege), x, y + radius + 5, `800 13px ${FONT}`, color, "center");
    }
    ctx.globalAlpha = 1;
  }

  const next = game.notes.find((note) => note.hitTime < 0 && note.missedTime < 0);
  if (view.showFingering && next) {
    const belowStaff = top + gap * 8.5;
    const cardTop = Math.min(belowStaff, height - BUTTON_BAR - FINGERING_HINT_HEIGHT);
    drawFingeringHint(stage, next.scaleNote.midi, next.scaleNote.solfege, cardTop);
  }

  drawHud(stage, game.score, view, game.cleanMode, nowMs);
}
