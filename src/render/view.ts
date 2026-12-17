import { WORLD_H, WORLD_W } from '../game/constants';

export interface View {
  /** Device pixels per world unit. */
  scale: number;
  offsetX: number;
  offsetY: number;
  width: number;
  height: number;
  dpr: number;
}

/** Fits the world into the canvas, letterboxed. On tall screens the scene sits high to leave room for touch controls. */
export function fitCanvas(canvas: HTMLCanvasElement): View {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cssW = canvas.clientWidth;
  const cssH = canvas.clientHeight;
  const width = Math.max(1, Math.round(cssW * dpr));
  const height = Math.max(1, Math.round(cssH * dpr));
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const scale = Math.min(width / WORLD_W, height / WORLD_H);
  const spareY = height - WORLD_H * scale;
  const portrait = cssH > cssW;
  return {
    scale,
    offsetX: (width - WORLD_W * scale) / 2,
    offsetY: portrait ? spareY * 0.28 : spareY / 2,
    width,
    height,
    dpr,
  };
}
