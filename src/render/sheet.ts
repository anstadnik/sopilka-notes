import type { SheetEngine } from "../game/SheetEngine.ts";
import {
  COLORS,
  MONO,
  FINGERING_HINT_HEIGHT,
  HUD_BOTTOM,
  drawFingeringHint,
  drawHud,
  drawStaffLines,
  drawStaffNote,
  drawText,
  staffY,
  type View,
} from "./draw.ts";
import type { Stage } from "./stage.ts";

const STAFF_LEFT = 60;
const WRONG_FLASH_MS = 300;
const MISS_FADE_MS = 600;
// Space that the button bar takes at the bottom of the screen.
const BUTTON_BAR = 70;

export function renderSheet(stage: Stage, game: SheetEngine, view: View, nowMs: number): void {
  const { ctx, width, height } = stage;
  ctx.fillStyle = "#1a1a2e";
  ctx.fillRect(0, 0, width, height);

  // The staff shrinks on short screens. The highest note sits 3.5 gaps above the top line, stem included.
  const gap = Math.max(14, Math.min(24, Math.floor(height / 22)));
  const radius = gap * 0.42;
  const top = HUD_BOTTOM + gap * 3.5;

  drawStaffLines(ctx, STAFF_LEFT, width - 20, top, gap);
  drawText(ctx, "\u{1D11E}", STAFF_LEFT - 5, top - gap * 0.4, `${gap * 2}px serif`, COLORS.staff);

  for (const note of game.notes) {
    let color = COLORS.text;
    let x = note.x;
    const wrongElapsed = nowMs - note.wrongTime;
    if (note.hitTime >= 0) {
      color = COLORS.good;
      ctx.globalAlpha = 0.5;
    } else if (note.missedTime >= 0) {
      color = COLORS.bad;
      ctx.globalAlpha = Math.max(0.15, 1 - (nowMs - note.missedTime) / MISS_FADE_MS);
    } else if (wrongElapsed < WRONG_FLASH_MS) {
      color = "#ff5555";
      x += Math.sin(wrongElapsed * 0.05) * 3 * (1 - wrongElapsed / WRONG_FLASH_MS);
    }
    drawStaffNote(ctx, x, top, gap, radius, note.scaleNote, color);
    if (view.showLabels) {
      const y = staffY(top, gap, note.scaleNote.staffPosition);
      drawText(ctx, note.scaleNote.solfege, x, y + radius + 4, `11px ${MONO}`, color, "center");
    }
    ctx.globalAlpha = 1;
  }

  const next = game.notes.find((note) => note.hitTime < 0 && note.missedTime < 0);
  if (view.showFingering && next) {
    const belowStaff = top + gap * 7;
    drawFingeringHint(stage, next.scaleNote.midi, Math.min(belowStaff, height - BUTTON_BAR - FINGERING_HINT_HEIGHT));
  }

  drawHud(stage, game.score, view, game.cleanMode, nowMs);
}
