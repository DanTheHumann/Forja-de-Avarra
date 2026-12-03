/**
 * PixelGrid: matriz de pixels em memória para compor sprites por código.
 *
 * Os sprites são montados aqui com primitivas (retângulos, elipses com luz,
 * polígonos, linhas, matrizes de caracteres) e só no fim viram um canvas.
 * Trabalhar numa matriz permite pós-processos que dão a cara do estilo:
 * contorno seletivo (selout), luz de borda e sombras de contato.
 */
import { INK, LIGHT, RAMPS, hexToInt, mix, type Ramp, type RampName } from './palette';

/** Bits de cada pixel. */
export const BODY = 1; // recebe contorno
export const FX = 2; // brilho/fumaça/sombra: não recebe contorno

export type ColorFn = (nx: number, ny: number, x: number, y: number) => string | null;

/** Matriz de Bayer 4x4 para pontilhado ordenado. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
export const bayer = (x: number, y: number) => BAYER[(y & 3) * 4 + (x & 3)];

/**
 * Intensidade de luz (0..1) para um ponto de uma superfície esférica com
 * normal (nx, ny) no plano da tela. Usa a direção de luz global.
 */
export function sphereLight(nx: number, ny: number): number {
  const d = nx * nx + ny * ny;
  const nz = d >= 1 ? 0 : Math.sqrt(1 - d);
  const l = nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2];
  return Math.max(0, Math.min(1, 0.5 + l * 0.6));
}

/**
 * Converte intensidade em tom da rampa. Com `dither`, a fronteira entre
 * tons é pontilhada (textura de pixel art, sem gradiente liso).
 */
export function rampAt(ramp: Ramp | RampName, i: number, x = 0, y = 0, dither = 0, lo = 0, hi = 4): string {
  const r: Ramp = typeof ramp === 'string' ? RAMPS[ramp] : ramp;
  const f = lo + i * (hi - lo);
  let k = Math.floor(f);
  const frac = f - k;
  if (dither > 0 && frac > 0.5 - dither / 2 && frac < 0.5 + dither / 2) {
    if (bayer(x, y) < (frac - (0.5 - dither / 2)) / dither) k++;
  } else if (frac >= 0.5) k++;
  return r[Math.max(lo, Math.min(hi, k))];
}

export class PixelGrid {
  readonly data: Uint32Array; // 0xAARRGGBB; 0 = vazio
  readonly flags: Uint8Array;

  constructor(readonly w: number, readonly h: number) {
    this.data = new Uint32Array(w * h);
    this.flags = new Uint8Array(w * h);
  }

  inside(x: number, y: number) {
    return x >= 0 && y >= 0 && x < this.w && y < this.h;
  }
  empty(x: number, y: number) {
    return !this.inside(x, y) || this.data[y * this.w + x] === 0;
  }
  get(x: number, y: number): string | null {
    if (this.empty(x, y)) return null;
    return '#' + (this.data[y * this.w + x] & 0xffffff).toString(16).padStart(6, '0');
  }
  isBody(x: number, y: number) {
    return this.inside(x, y) && (this.flags[y * this.w + x] & BODY) !== 0;
  }

  /** Pinta um pixel. alpha 0..1 (para efeitos); flag BODY por padrão. */
  px(x: number, y: number, color: string | null, alpha = 1, flag = BODY) {
    x = Math.floor(x);
    y = Math.floor(y);
    if (!color || !this.inside(x, y)) return;
    const a = Math.round(Math.max(0, Math.min(1, alpha)) * 255);
    if (a === 0) return;
    const i = y * this.w + x;
    this.data[i] = ((a << 24) | hexToInt(color)) >>> 0;
    this.flags[i] = flag;
  }

  /** Pinta só onde está vazio (sombras e fundos atrás do corpo). */
  under(x: number, y: number, color: string, alpha = 1, flag = FX) {
    if (this.empty(Math.floor(x), Math.floor(y))) this.px(x, y, color, alpha, flag);
  }

  /** Recolore apenas pixels já ocupados (sombreamento por cima). */
  over(x: number, y: number, color: string) {
    x = Math.floor(x);
    y = Math.floor(y);
    if (this.empty(x, y)) return;
    const i = y * this.w + x;
    this.data[i] = ((this.data[i] & 0xff000000) | hexToInt(color)) >>> 0;
  }

  rect(x: number, y: number, w: number, h: number, color: string | ColorFn, flag = BODY) {
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const c = typeof color === 'string' ? color : color((i + 0.5) / w * 2 - 1, (j + 0.5) / h * 2 - 1, x + i, y + j);
        this.px(x + i, y + j, c, 1, flag);
      }
  }

  /** Linha de Bresenham. */
  line(x0: number, y0: number, x1: number, y1: number, color: string, flag = BODY) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      this.px(x0, y0, color, 1, flag);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }

  /**
   * Elipse preenchida. A função de cor recebe a posição normalizada
   * (-1..1) dentro da elipse, ideal para luz esférica.
   */
  ellipse(cx: number, cy: number, rx: number, ry: number, color: string | ColorFn, flag = BODY) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const nx = (x + 0.5 - cx) / rx;
        const ny = (y + 0.5 - cy) / ry;
        if (nx * nx + ny * ny > 1) continue;
        this.px(x, y, typeof color === 'string' ? color : color(nx, ny, x, y), 1, flag);
      }
  }

  /** Esfera iluminada pela luz global com a rampa dada. */
  sphere(cx: number, cy: number, rx: number, ry: number, ramp: Ramp | RampName, opts: { dither?: number; lo?: number; hi?: number; bias?: number } = {}) {
    this.ellipse(cx, cy, rx, ry, (nx, ny, x, y) => rampAt(ramp, Math.max(0, Math.min(1, sphereLight(nx, ny) + (opts.bias ?? 0))), x, y, opts.dither ?? 0.3, opts.lo ?? 0, opts.hi ?? 4));
  }

  /** Polígono preenchido (regra par-ímpar, amostrando o centro do pixel). */
  poly(pts: readonly (readonly [number, number])[], color: string | ColorFn, flag = BODY) {
    let minY = Infinity, maxY = -Infinity, minX = Infinity, maxX = -Infinity;
    for (const [x, y] of pts) {
      minY = Math.min(minY, y); maxY = Math.max(maxY, y);
      minX = Math.min(minX, x); maxX = Math.max(maxX, x);
    }
    for (let y = Math.floor(minY); y <= Math.ceil(maxY); y++) {
      const yc = y + 0.5;
      const xs: number[] = [];
      for (let i = 0; i < pts.length; i++) {
        const [ax, ay] = pts[i];
        const [bx, by] = pts[(i + 1) % pts.length];
        if ((ay <= yc && by > yc) || (by <= yc && ay > yc)) xs.push(ax + ((yc - ay) / (by - ay)) * (bx - ax));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2)
        for (let x = Math.ceil(xs[k] - 0.5); x < Math.ceil(xs[k + 1] - 0.5); x++) {
          const c = typeof color === 'string' ? color : color(((x + 0.5 - minX) / Math.max(1, maxX - minX)) * 2 - 1, ((yc - minY) / Math.max(1, maxY - minY)) * 2 - 1, x, y);
          this.px(x, y, c, 1, flag);
        }
    }
  }

  /**
   * Carimba uma matriz de caracteres. '.' e ' ' são transparentes.
   * `flip` espelha horizontalmente dentro da largura da matriz.
   */
  stamp(rows: readonly string[], pal: Record<string, string>, ox = 0, oy = 0, flip = false, flag = BODY) {
    const w = Math.max(...rows.map((r) => r.length));
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (ch === '.' || ch === ' ') continue;
        const c = pal[ch];
        if (!c) continue;
        this.px(ox + (flip ? w - 1 - x : x), oy + y, c, 1, flag);
      }
    });
  }

  /** Copia outra matriz por cima desta. */
  blit(src: PixelGrid, ox = 0, oy = 0, flip = false) {
    for (let y = 0; y < src.h; y++)
      for (let x = 0; x < src.w; x++) {
        const v = src.data[y * src.w + x];
        if (!v) continue;
        const tx = ox + (flip ? src.w - 1 - x : x);
        const ty = oy + y;
        if (!this.inside(tx, ty)) continue;
        this.data[ty * this.w + tx] = v;
        this.flags[ty * this.w + tx] = src.flags[y * src.w + x];
      }
  }

  /**
   * Contorno seletivo: cada pixel vazio vizinho do corpo recebe uma versão
   * bem escura da cor vizinha, puxada para o INK. Embaixo e à direita
   * (lado da sombra) o contorno é mais forte; em cima/esquerda, mais suave.
   */
  outline(opts: { strength?: number; ink?: string; corners?: boolean } = {}) {
    const ink = opts.ink ?? INK;
    const k = opts.strength ?? 0.72;
    const { w, h } = this;
    const out: [number, string][] = [];
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        if (!this.empty(x, y)) continue;
        // vizinho preferido: o que está acima (contorno inferior), depois esquerda/direita/baixo
        const nb: [number, number, number][] = [
          [x, y - 1, 1], [x - 1, y, 0.92], [x + 1, y, 0.92], [x, y + 1, 0.82],
        ];
        if (opts.corners) nb.push([x - 1, y - 1, 0.8], [x + 1, y - 1, 0.8], [x - 1, y + 1, 0.8], [x + 1, y + 1, 0.8]);
        let best: string | null = null;
        let side = 0;
        for (const [nx, ny, s] of nb)
          if (this.isBody(nx, ny)) {
            best = this.get(nx, ny);
            side = s;
            break;
          }
        if (best) out.push([y * w + x, mix(best, ink, Math.min(1, k + (side - 0.85) * 0.5))]);
      }
    for (const [i, c] of out) {
      this.data[i] = (0xff000000 | hexToInt(c)) >>> 0;
      this.flags[i] = BODY | 4; // 4 = é contorno
    }
    return this;
  }

  /** Luz de borda: clareia pixels do corpo cuja borda superior-esquerda toca o vazio. */
  rimLight(amount = 0.22, onlyRamp?: Set<string>) {
    const hits: number[] = [];
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        const i = y * this.w + x;
        if (!(this.flags[i] & BODY) || this.flags[i] & 4) continue;
        const c = this.get(x, y)!;
        if (onlyRamp && !onlyRamp.has(c)) continue;
        if (this.empty(x, y - 1) || this.empty(x - 1, y)) hits.push(i);
      }
    for (const i of hits) {
      const c = '#' + (this.data[i] & 0xffffff).toString(16).padStart(6, '0');
      this.data[i] = ((this.data[i] & 0xff000000) | hexToInt(mix(c, '#fff6d8', amount))) >>> 0;
    }
    return this;
  }

  /** Sombra de contato elíptica pontilhada, desenhada só atrás do corpo. */
  contactShadow(cx: number, cy: number, rx: number, ry: number, alpha = 0.34, color = '#1a1208') {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const nx = (x + 0.5 - cx) / rx;
        const ny = (y + 0.5 - cy) / ry;
        const d = nx * nx + ny * ny;
        if (d > 1) continue;
        // núcleo mais escuro, borda mais clara (2 níveis, sem gradiente liso)
        this.under(x, y, color, d < 0.45 ? alpha : alpha * 0.6);
      }
  }

  toCanvas(): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = this.w;
    c.height = this.h;
    const ctx = c.getContext('2d')!;
    const img = ctx.createImageData(this.w, this.h);
    const d = img.data;
    for (let i = 0; i < this.data.length; i++) {
      const v = this.data[i];
      if (!v) continue;
      d[i * 4] = (v >> 16) & 255;
      d[i * 4 + 1] = (v >> 8) & 255;
      d[i * 4 + 2] = v & 255;
      d[i * 4 + 3] = (v >>> 24) & 255;
    }
    ctx.putImageData(img, 0, 0);
    return c;
  }
}
