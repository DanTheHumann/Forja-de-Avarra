/**
 * Natureza da nova direção artística: tile de grama, árvore e pedra.
 *
 * Árvore: copa de tufos agrupados com luz global + luz local (efeito de
 * folhagem "em cachos"), tronco com raízes e sombra de contato.
 * Pedra: bloco facetado (topo claro, lado escuro), rachaduras e musgo.
 */
import { RAMPS, mix } from '../palette';
import { PixelGrid, rampAt, sphereLight, bayer } from '../pixel';
import { artSprite } from '../cache';
import { hash2 } from '../../../engine/rng';

const R = RAMPS;
const rnd = (seed: number, i: number, k: number) => hash2(seed, i, k) / 4294967296;

// ======================= Grama =======================
export function grassTile(variant: number): HTMLCanvasElement {
  return artSprite(`grass2:${variant}`, () => {
    const g = new PixelGrid(16, 16);
    g.rect(0, 0, 16, 16, R.grass[2]);
    const seed = 9100 + variant * 31;
    // manchas suaves de tom (pontilhado) para quebrar a uniformidade
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++) {
        const n = Math.sin((x + variant * 5) * 0.7) + Math.cos((y + variant * 3) * 0.6);
        if (n > 1.2 && bayer(x, y) < 0.35) g.px(x, y, R.grass[3]);
        else if (n < -1.3 && bayer(x, y) < 0.3) g.px(x, y, R.grass[1]);
      }
    // tufos: três folhas escuras com ponta clara
    const tufts = 4 + (variant % 2);
    for (let i = 0; i < tufts; i++) {
      const x = 2 + Math.floor(rnd(seed, i, 1) * 12);
      const y = 3 + Math.floor(rnd(seed, i, 2) * 11);
      g.px(x - 1, y, R.grass[1]);
      g.px(x - 1, y - 1, R.grass[1]);
      g.px(x, y, R.grass[1]);
      g.px(x, y - 1, R.grass[1]);
      g.px(x, y - 2, R.grass[3]);
      g.px(x + 1, y, R.grass[1]);
      g.px(x + 1, y - 1, R.grass[4]);
      g.px(x, y + 1, R.grass[1]);
    }
    // pontos de luz e de sombra
    for (let i = 0; i < 6; i++) g.px(Math.floor(rnd(seed, i, 3) * 16), Math.floor(rnd(seed, i, 4) * 16), R.grass[3]);
    for (let i = 0; i < 4; i++) g.px(Math.floor(rnd(seed, i, 5) * 16), Math.floor(rnd(seed, i, 6) * 16), R.grass[1]);
    // variação 4: touceira mais clara (sem flores fixas, que criariam um padrão repetido)
    if (variant === 3) {
      const x = 5 + Math.floor(rnd(seed, 9, 1) * 6);
      const y = 6 + Math.floor(rnd(seed, 9, 2) * 6);
      g.px(x, y, R.grass[3]);
      g.px(x + 1, y - 1, R.grass[4]);
      g.px(x + 2, y, R.grass[3]);
      g.px(x + 1, y, R.grass[1]);
    }
    return g;
  });
}

// ======================= Árvore =======================
export const TREE_ART = { w: 26, h: 35, ox: -5, oy: -19 } as const;

const TREE_LOBES: [number, number, number][][] = [
  // [cx, cy, r] — de trás (cima) para frente (baixo)
  [[13, 6.5, 5.4], [8, 9, 5], [18, 9, 5], [13, 10.5, 6.2], [6.5, 14.5, 4.6], [19.5, 14.5, 4.6], [10, 17.5, 4.6], [16, 17.5, 4.6], [13, 15, 5]],
  [[12, 7, 5], [17, 7.5, 4.6], [8, 10.5, 4.8], [14, 11, 6], [19.5, 13, 4.4], [7, 15.5, 4.4], [12, 17.5, 5], [17.5, 17.5, 4.4]],
  [[13, 5.5, 4.6], [9.5, 9, 4.6], [16.5, 9, 4.6], [13, 11.5, 5.6], [7, 14, 4.4], [19, 14, 4.4], [9.5, 18, 4.4], [16.5, 18, 4.4], [13, 16.5, 4.6]],
];

export function treeSprite(variant: number): HTMLCanvasElement {
  const v = ((variant % 3) + 3) % 3;
  return artSprite(`tree2:${v}`, () => {
    const g = new PixelGrid(TREE_ART.w, TREE_ART.h);
    const base = TREE_ART.h - 2; // linha das raízes
    const tx = 13;
    // tronco com raízes
    g.poly([[tx - 2.4, 18], [tx + 2.4, 18], [tx + 3, base - 2], [tx + 5, base + 1], [tx - 5, base + 1], [tx - 3, base - 2]], (nx, _ny, x, y) => {
      const lineDark = (x + (y >> 2)) % 3 === 0;
      const I = 0.62 - nx * 0.45 - (lineDark ? 0.18 : 0);
      return rampAt('bark', Math.max(0, Math.min(1, I)), x, y, 0.3, 0, 4);
    });
    // sombra da copa no alto do tronco
    for (let y = 18; y < 23; y++) for (let x = tx - 3; x <= tx + 3; x++) if (g.isBody(x, y)) g.over(x, y, y < 21 ? R.bark[0] : R.bark[1]);
    // copa: tufos com luz global (copa inteira) e local (cada tufo)
    const lobes = TREE_LOBES[v];
    const ccx = 13, ccy = 12, crx = 11, cry = 9.5;
    const leaf = v === 1 ? R.foliage.map((c) => mix(c, '#c8c040', 0.12)) as unknown as typeof R.foliage : R.foliage;
    lobes.forEach(([lx, ly, lr]) => {
      g.ellipse(lx, ly, lr, lr * 0.92, (nx, ny, x, y) => {
        const gI = sphereLight((x + 0.5 - ccx) / crx, (y + 0.5 - ccy) / cry);
        const lI = sphereLight(nx, ny);
        let I = gI * 0.42 + lI * 0.66 - 0.12;
        // fenda escura na borda inferior de cada tufo (separa os cachos)
        const d = nx * nx + ny * ny;
        if (d > 0.5 && nx * 0.5 + ny * 0.85 > 0.35) I -= 0.34;
        return rampAt(leaf, Math.max(0, Math.min(1, I)), x, y, 0.35, 0, 4);
      });
    });
    // brilhos de folhas (pequenos cachos claros no alto-esquerda de cada tufo)
    lobes.forEach(([lx, ly, lr], i) => {
      const hx = Math.round(lx - lr * 0.35);
      const hy = Math.round(ly - lr * 0.45);
      const I = sphereLight((hx - ccx) / crx, (hy - ccy) / cry);
      if (I < 0.45) return;
      g.over(hx, hy, leaf[4]);
      g.over(hx + 1, hy, leaf[3]);
      if (i % 2 === 0) g.over(hx - 1, hy + 1, leaf[3]);
    });
    // folhas soltas na borda (silhueta irregular)
    for (let i = 0; i < 10; i++) {
      const a = rnd(700 + v, i, 1) * Math.PI * 2;
      const x = Math.round(ccx + Math.cos(a) * (crx + 0.2));
      const y = Math.round(ccy + Math.sin(a) * (cry + 0.2));
      if (y < 20 && !g.isBody(x, y) && (g.isBody(x + 1, y) || g.isBody(x - 1, y) || g.isBody(x, y + 1) || g.isBody(x, y - 1))) g.px(x, y, leaf[a > Math.PI ? 3 : 1]);
    }
    g.outline({ strength: 0.68 });
    g.contactShadow(tx + 1, base + 0.5, 8.5, 2.4, 0.38);
    return g;
  });
}

// ======================= Pedra =======================
type Pt = [number, number];
interface RockShape { body: Pt[]; top: Pt[]; side: Pt[]; crack: Pt[]; moss?: Pt; }

const ROCKS: RockShape[][] = [
  [{ body: [[2, 15], [1, 10], [3, 6], [7, 3], [12, 3], [15.5, 6], [17, 10], [16, 15]], top: [[2.6, 7.6], [7, 3.6], [12, 3.6], [15, 6.4], [11, 8.6], [6, 9]], side: [[11, 8.6], [15, 6.4], [17, 10], [16, 15], [11.5, 15]], crack: [[8, 9], [9, 12], [8, 14]], moss: [8, 4.6] }],
  [
    { body: [[4, 15], [3, 10], [5, 5.5], [9, 3.5], [13, 4], [16, 7], [17, 11], [16, 15]], top: [[4.4, 7], [9, 4], [13, 4.6], [15.5, 7.4], [12, 8.6], [7, 8.6]], side: [[12, 8.6], [15.5, 7.4], [17, 11], [16, 15], [12.5, 15]], crack: [[13, 10], [14, 13]], moss: [10, 5] },
    { body: [[0, 15.5], [0.5, 12.5], [2.5, 11], [5.5, 11.5], [6.5, 15.5]], top: [[0.8, 12.6], [2.6, 11.4], [5.4, 11.8], [3.6, 13]], side: [[3.6, 13], [5.4, 11.8], [6.5, 15.5], [4, 15.5]], crack: [] },
  ],
  [
    { body: [[1, 15], [1.5, 11], [4, 7], [8, 6], [10, 8], [10.5, 15]], top: [[1.8, 10.4], [4, 7.4], [8, 6.6], [9.4, 8.6], [6, 10]], side: [[6, 10], [9.4, 8.6], [10.5, 15], [7, 15]], crack: [[4, 11], [4.5, 13]] },
    { body: [[8, 15], [8.5, 9], [11, 5], [14.5, 4.5], [17, 8], [17, 15]], top: [[9, 8.6], [11, 5.4], [14.5, 5], [16.4, 8], [13, 9.6]], side: [[13, 9.6], [16.4, 8], [17, 15], [13.5, 15]], crack: [[14.5, 11], [15, 14]], moss: [12.5, 6] },
  ],
];

/** a pedra ocupa 1 tile; o sprite tem 1px de folga em cada lado para contorno e sombra */
export const ROCK_ART = { w: 18, h: 17, ox: -1, oy: -1 } as const;

export function rockSprite(variant: number, ore?: 'copper'): HTMLCanvasElement {
  const v = ((variant % 3) + 3) % 3;
  return artSprite(`rock2:${v}:${ore ?? ''}`, () => {
    const g = new PixelGrid(18, 17);
    for (const r of ROCKS[v]) {
      g.poly(r.body, (_nx, ny, x, y) => rampAt('stone', 0.5 - ny * 0.08, x, y, 0.3, 1, 3));
      g.poly(r.side, (_nx, ny, x, y) => rampAt('stone', 0.36 - ny * 0.12, x, y, 0.15, 0, 2));
      g.poly(r.top, (nx, ny, x, y) => rampAt('stone', 0.7 - nx * 0.12 - ny * 0.1, x, y, 0.2, 2, 4));
      // aresta iluminada do topo
      for (let i = 0; i + 1 < r.top.length - 2; i++) g.line(r.top[i][0] + 0.6, r.top[i][1] + 0.6, r.top[i + 1][0] + 0.4, r.top[i + 1][1] + 0.6, R.stone[4]);
      // rachadura com borda clara
      for (let i = 0; i + 1 < r.crack.length; i++) {
        g.line(r.crack[i][0], r.crack[i][1], r.crack[i + 1][0], r.crack[i + 1][1], R.stone[0]);
        g.over(r.crack[i][0] - 1, r.crack[i][1], R.stone[3]);
      }
      if (r.moss) {
        const [mx, my] = r.moss;
        g.rect(mx, my, 4, 1, R.moss[3]);
        g.rect(mx - 1, my + 1, 6, 1, R.moss[2]);
        g.rect(mx + 1, my + 2, 3, 1, R.moss[1]);
        g.px(mx + 1, my, R.moss[4]);
      }
    }
    if (ore === 'copper') {
      for (let i = 0; i < 5; i++) {
        const x = 4 + Math.floor(rnd(500 + v, i, 1) * 10);
        const y = 6 + Math.floor(rnd(500 + v, i, 2) * 7);
        if (!g.isBody(x, y) || !g.isBody(x + 1, y + 1)) continue;
        g.px(x, y, R.copper[3]);
        g.px(x + 1, y, R.copper[2]);
        g.px(x, y + 1, R.copper[2]);
        g.px(x + 1, y + 1, R.copper[1]);
        if (i % 2 === 0) g.px(x, y, R.copper[4]);
      }
    }
    g.outline();
    g.contactShadow(9, 15.4, 8.5, 1.8, 0.36);
    return g;
  });
}
