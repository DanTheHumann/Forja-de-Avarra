/**
 * Cache de sprites gerados por código.
 *
 * Toda geometria complexa é desenhada uma única vez numa PixelGrid e
 * guardada como canvas. Nos quadros seguintes o renderizador só faz
 * drawImage do canvas pronto.
 */
import type { PixelGrid } from './pixel';

const store = new Map<string, HTMLCanvasElement>();
let hits = 0;
let misses = 0;
let buildMs = 0;

export function artSprite(key: string, build: () => PixelGrid): HTMLCanvasElement {
  let c = store.get(key);
  if (c) {
    hits++;
    return c;
  }
  misses++;
  const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
  c = build().toCanvas();
  if (typeof performance !== 'undefined') buildMs += performance.now() - t0;
  store.set(key, c);
  return c;
}

/** Estatísticas para a galeria / modo de testes. */
export function artCacheStats() {
  let px = 0;
  for (const c of store.values()) px += c.width * c.height;
  return { sprites: store.size, hits, misses, kb: Math.round((px * 4) / 1024), buildMs: Math.round(buildMs * 10) / 10 };
}

export function clearArtCache() {
  store.clear();
}
