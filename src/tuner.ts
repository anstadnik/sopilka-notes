import { AudioEngine } from "./audio/AudioEngine.ts";
import { PitchEngine, type PitchResult } from "./audio/PitchEngine.ts";
import { t } from "./i18n.ts";
import { icon } from "./icons.ts";
import {
  COLORS,
  FONT,
  FINGERING_HINT_HEIGHT,
  drawFingeringHint,
  drawText,
  drawTunerGauge,
  fillRoundRect,
  noteLabel,
} from "./render/draw.ts";
import { createStage, type Stage } from "./render/stage.ts";

// (12,) the name of each pitch class, from C.
const CHROMATIC = ["do", "do#", "re", "re#", "mi", "fa", "fa#", "sol", "sol#", "la", "la#", "ti"];
const CARD_HEIGHT = 250;
const IN_TUNE_CENTS = 10;
const NARROW_WIDTH = 640;

/** Free play: shows the note that the sopilka plays, how far it is from true pitch, and its fingering. */
export async function startTuner(root: HTMLElement, onExit: () => void): Promise<void> {
  const audio = new AudioEngine();
  await audio.start();
  const pitch = new PitchEngine();

  root.innerHTML = `
    <div id="game-container">
      <div class="game-btn-bar">
        <button id="tuner-back" class="game-btn">${icon("back")}${t("menu")}</button>
      </div>
    </div>
  `;
  const stage = createStage(root.querySelector<HTMLElement>("#game-container")!);
  let frame = 0;
  const tick = (time: number): void => {
    frame = requestAnimationFrame(tick);
    pitch.update(audio, time);
    render(stage, pitch.lastResult);
  };
  frame = requestAnimationFrame(tick);

  root.querySelector("#tuner-back")!.addEventListener("click", () => {
    cancelAnimationFrame(frame);
    stage.destroy();
    audio.stop();
    onExit();
  });
}

function render(stage: Stage, pitch: PitchResult | null): void {
  const { ctx, width, height } = stage;
  ctx.fillStyle = COLORS.ground;
  ctx.fillRect(0, 0, width, height);

  // On a narrow screen the fingering goes below the note card, not beside it.
  const narrow = width < NARROW_WIDTH;
  const cardWidth = Math.min(380, width - 24);
  const cardTop = narrow ? 24 : height / 2 - CARD_HEIGHT / 2;
  const centerX = width / 2;
  fillRoundRect(ctx, centerX - cardWidth / 2, cardTop + 10, cardWidth, CARD_HEIGHT, 40, COLORS.track);
  fillRoundRect(ctx, centerX - cardWidth / 2, cardTop, cardWidth, CARD_HEIGHT, 40, COLORS.panel);
  drawText(ctx, t("hear").toUpperCase(), centerX, cardTop + 24, `800 13px ${FONT}`, COLORS.dim, "center");
  if (!pitch) {
    drawText(ctx, "–", centerX, cardTop + 50, `900 84px ${FONT}`, COLORS.track, "center");
    drawText(ctx, t("tunerEmpty"), centerX, cardTop + 196, `800 18px ${FONT}`, COLORS.dim, "center");
    return;
  }

  const name = CHROMATIC[((pitch.midiNearest % 12) + 12) % 12];
  drawText(ctx, noteLabel(name), centerX, cardTop + 44, `900 84px ${FONT}`, COLORS.text, "center");
  drawText(ctx, pitch.noteName.replace("#", "♯"), centerX, cardTop + 140, `800 16px ${FONT}`, COLORS.dim, "center");
  drawTunerGauge(ctx, centerX - cardWidth / 2 + 40, cardTop + 176, cardWidth - 80, pitch.cents);
  const inTune = Math.abs(pitch.cents) < IN_TUNE_CENTS;
  const verdict = inTune ? "inTune" : pitch.cents < 0 ? "tooLow" : "tooHigh";
  drawText(ctx, t(verdict), centerX, cardTop + 200, `900 20px ${FONT}`, inTune ? COLORS.good : COLORS.warn, "center");

  const hintTop = narrow ? cardTop + CARD_HEIGHT + 34 : height / 2 - FINGERING_HINT_HEIGHT / 2;
  drawFingeringHint(stage, pitch.midiNearest, name, hintTop);
}
