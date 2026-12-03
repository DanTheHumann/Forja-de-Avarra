import { hash2 } from './rng';

const GX = [1, -1, 1, -1, 1.4142, -1.4142, 0, 0];
const GY = [1, 1, -1, -1, 0, 0, 1.4142, -1.4142];

const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);

/** Ruído de gradiente 2D determinístico (aprox. [-1,1]). */
export function makeNoise2D(seed: number): (x: number, y: number) => number {
  return (x: number, y: number) => {
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const fx = x - x0;
    const fy = y - y0;
    const g = (ix: number, iy: number, dx: number, dy: number) => {
      const h = hash2(seed, ix, iy) & 7;
      return GX[h] * dx + GY[h] * dy;
    };
    const n00 = g(x0, y0, fx, fy);
    const n10 = g(x0 + 1, y0, fx - 1, fy);
    const n01 = g(x0, y0 + 1, fx, fy - 1);
    const n11 = g(x0 + 1, y0 + 1, fx - 1, fy - 1);
    const u = fade(fx);
    const v = fade(fy);
    const a = n00 + u * (n10 - n00);
    const b = n01 + u * (n11 - n01);
    return (a + v * (b - a)) * 0.9;
  };
}

export function fbm(noise: (x: number, y: number) => number, x: number, y: number, octaves = 3): number {
  let amp = 1;
  let freq = 1;
  let sum = 0;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += noise(x * freq, y * freq) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return sum / norm;
}
