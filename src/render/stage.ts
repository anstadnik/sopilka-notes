/** A canvas that fills its container and stays sharp on high-density screens. Sizes are in CSS pixels. */
export interface Stage {
  readonly ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  destroy(): void;
}

export function createStage(container: HTMLElement): Stage {
  const canvas = document.createElement("canvas");
  canvas.className = "game-canvas";
  container.prepend(canvas);
  const ctx = canvas.getContext("2d")!;

  const observer = new ResizeObserver(resize);
  const stage: Stage = {
    ctx,
    width: 0,
    height: 0,
    destroy() {
      observer.disconnect();
      canvas.remove();
    },
  };

  function resize(): void {
    const ratio = window.devicePixelRatio || 1;
    stage.width = container.clientWidth;
    stage.height = container.clientHeight;
    canvas.width = Math.round(stage.width * ratio);
    canvas.height = Math.round(stage.height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  observer.observe(container);
  resize();
  return stage;
}
