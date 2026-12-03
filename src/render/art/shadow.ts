/**
 * Sombras projetadas no chão: elipse pontilhada em dois níveis, pré-renderizada
 * em cache por largura. Mantém o visual de pixel art em qualquer zoom.
 */
import { SHADOW } from './palette';
import { PixelGrid } from './pixel';
import { artSprite } from './cache';

export function shadowSprite(wPx: number): HTMLCanvasElement {
  const w = Math.max(4, Math.round(wPx));
  const h = Math.max(3, Math.round(w * 0.34));
  return artSprite(`shadow:${w}`, () => {
    const g = new PixelGrid(w, h);
    g.contactShadow(w / 2, h / 2, w / 2, h / 2, 1, SHADOW.color);
    return g;
  });
}

/** Desenha a sombra centrada em (cx, cy) na tela. wPx em pixels de arte. */
export function drawShadow(ctx: CanvasRenderingContext2D, cx: number, cy: number, wPx: number, scale: number) {
  const img = shadowSprite(wPx);
  const w = img.width * scale;
  const h = img.height * scale;
  ctx.globalAlpha = SHADOW.alpha;
  ctx.drawImage(img, Math.round(cx - w / 2), Math.round(cy - h / 2), w, h);
  ctx.globalAlpha = 1;
}
