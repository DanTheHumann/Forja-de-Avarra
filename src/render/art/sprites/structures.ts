/**
 * Estruturas da nova direção artística: Forja e Nexus.
 *
 * Forja: oficina de enxaimel (madeira escura + reboco claro) sobre base de
 * pedra, telhado alto de telhas avermelhadas, chaminé com fumaça, boca da
 * forja em arco com fogo animado, placa rúnica, estandarte vermelho com
 * emblema dourado, bigorna sobre toco e barril.
 * Nexus: cristal flutuante facetado sobre pedestal de pedra com faixa
 * dourada e runas, com halo e faíscas.
 */
import { RAMPS, mix } from '../palette';
import { FX, PixelGrid, rampAt, sphereLight, bayer } from '../pixel';
import { artSprite } from '../cache';

const R = RAMPS;

// ======================= Forja =======================
/** 3x2 tiles de base; o sprite sobe 30px acima da base (telhado e chaminé) */
export const FORGE_ART = { w: 48, h: 62, ox: 0, oy: -30, frames: 4 } as const;

function forge(active: boolean, frame: number): PixelGrid {
  const W = FORGE_ART.w;
  const H = FORGE_ART.h;
  const g = new PixelGrid(W, H);
  const wallTop = 34;
  const wallBot = 52;
  const footBot = 59;

  // ---- base de pedra ----
  for (let y = wallBot; y <= footBot; y++)
    for (let x = 1; x < W - 1; x++) {
      const row = Math.floor((y - wallBot) / 4);
      const bx = (x + (row % 2) * 3) % 6;
      const by = (y - wallBot) % 4;
      let c: string = R.stone[2];
      if (by === 0 || bx === 0) c = R.stone[1];
      else if (by === 1 && bx < 4) c = R.stone[3];
      if (x > W - 10 && c === R.stone[2]) c = mix(R.stone[2], R.stone[1], 0.5);
      g.px(x, y, c);
    }
  // ---- parede de enxaimel ----
  g.rect(2, wallTop, W - 4, wallBot - wallTop, (_nx, ny, x, y) => rampAt('plaster', 0.6 - ny * 0.1 - (x > 30 ? 0.12 : 0), x, y, 0.3, 1, 4));
  const beam = (x: number, y: number, w: number, h: number) => g.rect(x, y, w, h, (nx, _ny, xx, yy) => rampAt('wood', w > h ? 0.45 : 0.55 - nx * 0.3, xx, yy, 0.2, 0, 3));
  beam(2, wallTop, W - 4, 2);
  beam(2, 43, W - 4, 2);
  for (const x of [2, 22, 44]) beam(x, wallTop, 2, wallBot - wallTop);
  // mão-francesa no painel direito
  g.line(24, 42, 30, 36, R.wood[1]);
  g.line(25, 42, 31, 36, R.wood[2]);

  // ---- boca da forja (arco de pedra) no painel esquerdo ----
  const ax = 12.5, ay = 44, arx = 8, ary = 8;
  g.ellipse(ax, ay, arx, ary, (nx, ny, x, y) => (y > wallBot ? null : rampAt('stone', sphereLight(nx, ny) * 0.8 + 0.1, x, y, 0.3, 1, 4)));
  g.rect(ax - arx, ay, arx * 2, wallBot - ay, (nx, _ny, x, y) => rampAt('stone', 0.6 - nx * 0.25, x, y, 0.3, 1, 3));
  // aduelas do arco
  for (let i = 0; i <= 6; i++) {
    const a = Math.PI + (i / 6) * Math.PI;
    g.px(ax + Math.cos(a) * (arx - 0.5), ay + Math.sin(a) * (ary - 0.5), R.stone[1]);
  }
  // abertura
  const ox0 = ax - 5.5, ow = 11;
  g.ellipse(ax, ay + 1, 5.5, 6, (_nx, ny, x, y) => (y > wallBot - 1 ? null : ny < 0.2 ? '#1a0e0c' : '#241410'));
  g.rect(ox0, ay + 1, ow, wallBot - 1 - (ay + 1), '#241410');
  if (active) {
    // brasa e chamas (4 quadros)
    for (let y = ay - 3; y < wallBot - 1; y++)
      for (let x = Math.ceil(ox0); x < ox0 + ow; x++) {
        if (!g.isBody(x, y)) continue;
        const dx = (x - ax) / 5.5;
        const depth = (wallBot - 1 - y) / 9; // 0 no chão, 1 no alto
        const flick = Math.sin(x * 1.7 + frame * 1.9) * 0.18 + Math.sin(x * 0.9 - frame * 2.7) * 0.12;
        const heat = 1 - depth * 1.25 - Math.abs(dx) * 0.45 + flick;
        if (heat <= 0.05) continue;
        g.px(x, y, rampAt('fire', Math.min(1, heat), x + frame, y, 0.4, 0, 4));
      }
    // carvões no chão da boca
    for (let x = Math.ceil(ox0); x < ox0 + ow; x += 2) g.px(x, wallBot - 2, (x + frame) % 4 === 0 ? R.fire[4] : R.fire[1]);
  } else {
    for (let x = Math.ceil(ox0) + 1; x < ox0 + ow - 1; x++) g.px(x, wallBot - 2, x % 3 === 0 ? R.fire[0] : R.stone[0]);
  }
  // placa rúnica sobre o arco
  g.rect(8, 35.5, 9, 3, R.stone[1]);
  g.rect(9, 36, 7, 2, R.stone[2]);
  const rune = active ? R.rune[3] : R.rune[0];
  for (const x of [10, 12, 14]) {
    g.px(x, 36, rune);
    g.px(x + (x === 12 ? 0 : 1), 37, active ? R.rune[2] : R.rune[0]);
  }

  // ---- janela (painel direito) ----
  g.rect(33, 36, 8, 6, R.wood[1]);
  g.rect(34, 37, 6, 4, (_nx, ny, x, y) => (active ? rampAt('fire', 0.85 - ny * 0.2, x, y, 0.4, 2, 4) : rampAt('iron', 0.2, x, y, 0, 0, 1)));
  g.rect(36.5, 37, 1, 4, R.wood[1]);
  g.rect(34, 38.5, 6, 1, R.wood[1]);
  g.rect(32, 42, 10, 1, R.wood[3]);

  // ---- estandarte vermelho com emblema dourado ----
  g.rect(24, 45, 8, 1, R.wood[1]);
  g.poly([[25, 46], [31, 46], [31, 55], [28, 52.5], [25, 55]], (nx, _ny, x, y) => rampAt('cape', 0.6 - nx * 0.3 - (x % 2 === 0 && y > 50 ? 0.08 : 0), x, y, 0.3, 1, 4));
  g.poly([[28, 47.6], [30, 49.8], [28, 52], [26, 49.8]], R.gold[3]);
  g.px(28, 49.6, R.cape[1]);
  g.px(27.6, 48.4, R.gold[4]);

  // ---- telhado de telhas ----
  const roofTop = 13;
  const roofBot = wallTop - 1;
  g.poly([[5, roofTop], [W - 5, roofTop], [W, roofBot + 1], [0, roofBot + 1]], (_nx, _ny, x, y) => {
    const t = (y - roofTop) / (roofBot - roofTop);
    const row = Math.floor((y - roofTop) / 3);
    const inRow = (y - roofTop) % 3;
    const split = (x + row * 2) % 5 === 0;
    let I = 0.62 - (x / W) * 0.34 + t * 0.05;
    if (inRow === 2 || split) I -= 0.3;
    else if (inRow === 0) I += 0.14;
    return rampAt('roof', Math.max(0, Math.min(1, I)), x, y, 0.3, 0, 4);
  });
  // cumeeira e beiral
  g.rect(4, roofTop - 1, W - 8, 2, (nx, _ny, x, y) => rampAt('wood', 0.55 - nx * 0.25, x, y, 0.2, 0, 3));
  g.rect(0, roofBot, W, 1, R.roof[0]);
  // sombra do beiral sobre a parede
  for (let x = 2; x < W - 2; x++) {
    const c = g.get(x, wallTop + 2);
    if (c) g.over(x, wallTop + 2, mix(c, R.wood[0], 0.35));
  }
  // ---- chaminé de pedra ----
  const cx0 = 33, cw = 7;
  g.rect(cx0, 9, cw, roofTop + 6 - 9, (nx, _ny, x, y) => {
    const brick = (y % 3 === 0) || ((x + (Math.floor(y / 3) % 2) * 2) % 4 === 0);
    return rampAt('stone', 0.62 - nx * 0.3 - (brick ? 0.2 : 0), x, y, 0.2, 0, 4);
  });
  g.rect(cx0 - 1, 8, cw + 2, 2, R.stone[3]);
  g.rect(cx0 - 1, 9, cw + 2, 1, R.stone[2]);
  g.rect(cx0 + 1, 8, cw - 2, 1, '#1a0e0c');

  // ---- bigorna sobre toco ----
  g.rect(35, 54, 6, 5, (nx, _ny, x, y) => rampAt('wood', 0.6 - nx * 0.3, x, y, 0.2, 0, 4));
  g.rect(35, 54, 6, 1, R.wood[4]);
  g.poly([[32, 50], [44, 50], [43, 52], [40.5, 52], [40.5, 54], [36, 54], [36, 52], [34, 52]], (nx, ny, x, y) => rampAt('iron', 0.62 - nx * 0.2 - ny * 0.2, x, y, 0.3, 0, 4));
  g.rect(33, 50, 11, 1, R.iron[4]);
  // ---- barril ----
  g.rect(42, 51, 5, 8, (nx, _ny, x, y) => rampAt('wood', sphereLight(nx, 0) * 0.9, x, y, 0.2, 0, 4));
  g.rect(42, 52, 5, 1, R.iron[1]);
  g.rect(42, 56, 5, 1, R.iron[1]);
  g.rect(43, 51, 3, 1, R.wood[4]);
  // ---- toras empilhadas à esquerda ----
  for (const [x, y] of [[1, 56], [4, 56], [2.5, 54]] as const) {
    g.ellipse(x + 1.2, y + 1.2, 1.5, 1.5, (nx, ny, xx, yy) => (Math.hypot(nx, ny) < 0.5 ? R.wood[4] : rampAt('wood', sphereLight(nx, ny), xx, yy, 0.2, 1, 3)));
  }

  g.outline();
  // ---- sombra no chão ----
  for (let y = footBot + 1; y < H; y++) for (let x = 1; x < W - 1; x++) g.under(x, y, '#1a1208', y === footBot + 1 ? 0.4 : 0.22);

  // ---- fumaça (efeito, sem contorno) ----
  if (active) {
    for (let i = 0; i < 3; i++) {
      const t = ((frame + i * 1.33) % 4) / 4; // 0..1 subindo
      const sx = cx0 + 3 + t * 5 + i;
      const sy = 7 - t * 7;
      const r = 1.2 + t * 1.6;
      g.ellipse(sx, sy, r, r * 0.85, (nx, ny, x, y) => {
        if (!g.empty(x, y)) return null;
        g.px(x, y, nx + ny < -0.3 ? R.stone[4] : R.stone[3], 0.92 - t * 0.5, FX);
        return null;
      }, FX);
    }
  }
  return g;
}

export function forgeArt(active: boolean, frame: number): HTMLCanvasElement {
  const f = active ? ((frame % 4) + 4) % 4 : 0;
  return artSprite(`forge2:${active}:${f}`, () => forge(active, f));
}

// ======================= Nexus =======================
export const NEXUS_ART = { w: 22, h: 41, ox: -3, oy: -25, frames: 4 } as const;

function nexus(active: boolean, frame: number): PixelGrid {
  const g = new PixelGrid(NEXUS_ART.w, NEXUS_ART.h);
  const cx = 11;
  const ramp = active ? R.crystal : (R.crystal.map((c, i) => mix(c, R.iron[i], 0.65)) as unknown as typeof R.crystal);
  const bob = active ? [0, 1, 2, 1][frame] : 4;
  const top = 5 + bob;
  const mid = 14 + bob;
  const bot = 23 + bob;
  const half = 4.6;

  // ---- pedestal ----
  const pBase = 37;
  g.poly([[3, pBase], [4, 32], [18, 32], [19, pBase]], (nx, _ny, x, y) => rampAt('stone', 0.55 - nx * 0.3, x, y, 0.3, 0, 4));
  g.rect(3, 31, 16, 2, (nx, _ny, x, y) => rampAt('stone', 0.85 - nx * 0.2, x, y, 0.3, 2, 4));
  // faixa dourada com runas
  g.rect(4, 34, 14, 1, R.gold[2]);
  g.rect(4, 34, 5, 1, R.gold[3]);
  for (const x of [6, 9, 12, 15]) g.px(x, 34, active ? R.rune[(x + frame) % 3 === 0 ? 4 : 3] : R.rune[0]);
  // coluna superior
  g.poly([[6, 31], [7, 27], [15, 27], [16, 31]], (nx, _ny, x, y) => rampAt('stone', 0.6 - nx * 0.3, x, y, 0.3, 1, 4));
  g.rect(6, 26, 10, 2, (nx, _ny, x, y) => rampAt('stone', 0.85 - nx * 0.25, x, y, 0.2, 2, 4));
  g.rect(8, 26, 6, 1, R.stone[1]); // encaixe do cristal

  // ---- cristal bipiramidal facetado ----
  const facet = (x: number, y: number): string | null => {
    const left = x + 0.5 < cx;
    const upper = y + 0.5 < mid;
    const centerStrip = Math.abs(x + 0.5 - cx) < 1.2;
    let k = left ? (upper ? 3 : 2) : upper ? 2 : 1;
    if (centerStrip && upper) k = 4;
    else if (centerStrip) k = left ? 3 : 2;
    return ramp[k];
  };
  g.poly([[cx, top], [cx + half, mid], [cx, bot], [cx - half, mid]], (_nx, _ny, x, y) => facet(x, y));
  // arestas internas
  g.line(cx - half + 1, mid, cx + half - 1, mid, ramp[1]);
  g.px(cx - 2, mid - 3, ramp[4]);
  g.px(cx - 2, mid - 4, ramp[4]);
  g.px(cx - 3, mid - 1, ramp[4]);
  g.outline({ ink: active ? '#0e1a34' : undefined });

  // ---- halo e faíscas ----
  if (active) {
    for (let y = top - 3; y <= bot + 3; y++)
      for (let x = cx - 8; x <= cx + 8; x++) {
        const nx = (x + 0.5 - cx) / 7.5;
        const ny = (y + 0.5 - mid) / 12;
        const d = nx * nx + ny * ny;
        if (d > 1 || !g.empty(x, y)) continue;
        const a = (1 - d) * 0.42;
        if (bayer(x + frame, y) < 0.55) g.px(x, y, R.rune[3], a, FX);
      }
    for (let i = 0; i < 3; i++) {
      const ang = frame * (Math.PI / 2) + (i * Math.PI * 2) / 3;
      const sx = cx + Math.cos(ang) * 7;
      const sy = mid + Math.sin(ang) * 3.5 - 1;
      if (g.empty(Math.floor(sx), Math.floor(sy))) g.px(sx, sy, R.rune[4], 1, FX);
    }
    // brilho refletido no pedestal
    for (let x = 7; x < 15; x++) {
      const c = g.get(x, 26);
      if (c) g.over(x, 26, mix(c, R.rune[3], 0.35));
    }
  }
  g.contactShadow(cx, pBase + 1.5, 9, 2.2, 0.36);
  return g;
}

export function nexusArt(active: boolean, frame: number): HTMLCanvasElement {
  const f = active ? ((frame % 4) + 4) % 4 : 0;
  return artSprite(`nexus2:${active}:${f}`, () => nexus(active, f));
}
