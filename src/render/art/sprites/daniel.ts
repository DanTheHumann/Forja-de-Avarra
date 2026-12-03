/**
 * Daniel — protagonista (Concept Board — Estilo 4).
 *
 * Cabelo castanho bagunçado com mechas espetadas, cabeça grande e
 * expressiva, capa vermelha com broche dourado, camisa de linho, cinto e
 * alça de couro, saco de dormir enrolado nas costas, calça marrom e botas.
 *
 * Montado por camadas de matrizes (cabeça, tronco, pernas) para cada
 * direção; o contorno seletivo e a luz de borda são aplicados no fim.
 */
import { RAMPS } from '../palette';
import { PixelGrid } from '../pixel';
import { artSprite } from '../cache';
import { WALK_BOB } from '../anim';

export type DanielDir = 'down' | 'up' | 'side';
/** 0–1 parado (respiração), 2–5 caminhada */
export const DANIEL_FRAMES = 6;
export const DANIEL_W = 20;
export const DANIEL_H = 25;

const R = RAMPS;
const P: Record<string, string> = {
  a: R.hair[0], h: R.hair[1], H: R.hair[2], J: R.hair[3], j: R.hair[4],
  Z: R.skin[0], S: R.skin[1], s: R.skin[2], L: R.skin[3],
  e: R.eye[0], w: R.eye[4], b: R.blush[2], m: R.skin[0],
  Q: R.cape[0], R: R.cape[1], r: R.cape[2], q: R.cape[3],
  C: R.linen[1], c: R.linen[2], v: R.linen[3], V: R.linen[4],
  x: R.leather[0], k: R.leather[1], l: R.leather[2], K: R.leather[3],
  g: R.gold[2], G: R.gold[3],
  P: R.pants[1], p: R.pants[2], y: R.pants[3],
  O: R.boot[1], o: R.boot[2], B: R.boot[3],
  T: R.canvas[1], t: R.canvas[2], u: R.canvas[3], U: R.canvas[4],
};

// ---------- cabeças (12 linhas) ----------
const HEAD_TOP = [
  '.......a.aa.......',
  '.....aahaHHa.a....',
  '....ahHJJHHHahHa..',
  '...ahHJjJHHHHHJHa.',
  '...hHHHJHHHHHHHHh.',
  '..ahHhHHhHHhHHhHha',
];
const HEAD: Record<DanielDir, string[]> = {
  down: [
    ...HEAD_TOP,
    '..ahhHsshssHsshhha',
    '..ahLhhssssshhSSha',
    '..ahswesssswesSSha',
    '...hseesssseeSSh..',
    '...hsbssmmssbSh...',
    '.....SsssssSS.....',
  ],
  up: [
    ...HEAD_TOP,
    '..ahHHhHHhHHhHHhha',
    '..ahhHHhHHHhHHhhha',
    '..ahhhHHhhHHhhHhha',
    '..ShhhhHhhhhHhhhS.',
    '...hahhhahhhahhh..',
    '.....SSSSSSSS.....',
  ],
  side: [
    '.......a.a........',
    '.....aahaHa.......',
    '....ahHJJHHaa.....',
    '...ahHJjJHHHHa....',
    '..aHHHHJHHHHHHa...',
    '..ahHHHHHHhHHhHa..',
    '.aahHHHHhHhssHhHa.',
    '..ahhHHhSsLsshhs..',
    '..ahhhHhSssssweS..',
    '..ahhhhSZsssseesL.',
    '...ahhhSsssssbss..',
    '....ahhSSsssmsS...',
  ],
};

// ---------- troncos (7 linhas) ----------
const TORSO: Record<DanielDir, string[]> = {
  down: [
    '....QRrrggrrRQ....',
    '..QRrqvkccccCrRQ..',
    '..QvcCvckcccCcCQ..',
    '..QvcCcvckccCCCQ..',
    '..QKkCccvckcCkKQ..',
    '..QsSlkkgGkklsSQ..',
    '...RQpppppPPPQR...',
  ],
  up: [
    '....QRrrrrrrRQ....',
    '..TtukuuuuuukutT..',
    '..TttxtttttttxTT..',
    '..QRrrrqrrrrrrRQ..',
    '..QRrrqrrrrrrrRQ..',
    '..QRrrrrrrrrrRRQ..',
    '...QRrRrrrRrRRQ...',
  ],
  side: [
    '......QRrgcc......',
    '.....QRrrvcc......',
    '....QRrrcvccc.....',
    '...QRrrrcvCcc.....',
    '...QRrrrcKkcc.....',
    '..QRrrrsSlkgkk....',
    '..QRrRQpppppPp....',
  ],
};

/** saco de dormir visto de lado (ponta enrolada) — fica nas costas */
const BEDROLL_SIDE = ['.TTT.', 'TtuuT', 'TuUtT', 'TtutT', '.TTT.'];

// ---------- pernas (4 linhas) por quadro: parado, passo A, passagem, passo B ----------
const LEGS: Record<DanielDir, string[][]> = {
  down: [
    ['......pP..pP......', '......pP..pP......', '.....Boo..BoO.....', '.....OOO..OOO.....'],
    ['......pP..pP......', '.....Boo..pP......', '.....OOO..BoO.....', '..........OOO.....'],
    ['......pP..pP......', '......pP..pP......', '.....Boo..BoO.....', '.....OOO..OOO.....'],
    ['......pP..pP......', '......pP..BoO.....', '.....Boo..OOO.....', '.....OOO..........'],
  ],
  up: [
    ['......pP..pP......', '......pP..pP......', '.....ooo..ooO.....', '.....OOO..OOO.....'],
    ['......pP..pP......', '.....ooo..pP......', '.....OOO..ooO.....', '..........OOO.....'],
    ['......pP..pP......', '......pP..pP......', '.....ooo..ooO.....', '.....OOO..OOO.....'],
    ['......pP..pP......', '......pP..ooO.....', '.....ooo..OOO.....', '.....OOO..........'],
  ],
  side: [
    ['.......pPpP.......', '.......pPpP.......', '.......oBoBo......', '.......OOOOO......'],
    ['......pPPppP......', '.....pP...ppP.....', '....ooo....oBo....', '....OOO....OOOO...'],
    ['........ppP.......', '........pP........', '.......oBoo.......', '.......OOOO.......'],
    ['......PpPpPP......', '.....Pp...pPP.....', '....oBo....ooo....', '....OOO....OOOO...'],
  ],
};

function build(dir: DanielDir, frame: number): PixelGrid {
  const g = new PixelGrid(DANIEL_W, DANIEL_H);
  const walk = frame >= 2;
  const legs = LEGS[dir][walk ? [1, 2, 3, 2][(frame - 2) % 4] : 0];
  // respiração (parado) e quique (caminhada): o corpo desce 1px, as pernas ficam
  const bob = walk ? WALK_BOB[(frame - 2) % 4] : frame === 1 ? 1 : 0;
  const ox = 1;
  const oy = 1;
  g.stamp(legs, P, ox, oy + 19);
  // capa esvoaçante atrás (lado): ponta extra que balança na caminhada
  if (dir === 'side') {
    const sway = walk ? (frame % 2 === 0 ? 1 : 0) : 0;
    g.stamp(['QR', 'QRr', 'QRr', '.QR'].slice(0, 3 + sway), P, ox + 1 - sway, oy + 15 + bob);
  }
  g.stamp(TORSO[dir], P, ox, oy + 12 + bob);
  if (dir === 'side') g.stamp(BEDROLL_SIDE, P, ox + 1, oy + 12 + bob);
  g.stamp(HEAD[dir], P, ox, oy + bob);
  g.outline();
  // luz de borda sutil no cabelo (destaca a silhueta, luz vinda de cima/esquerda)
  g.rimLight(0.18, new Set([R.hair[1], R.hair[2], R.cape[2], R.cape[1]]));
  return g;
}

export function danielSprite(frame: number, dir: DanielDir): HTMLCanvasElement {
  const f = ((frame % DANIEL_FRAMES) + DANIEL_FRAMES) % DANIEL_FRAMES;
  return artSprite(`daniel:${dir}:${f}`, () => build(dir, f));
}
