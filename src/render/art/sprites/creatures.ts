/**
 * Criaturas da nova direção artística: Ovelhaca, Cocatriz e Goblin.
 *
 * Todas olham para a direita (o renderizador espelha para a esquerda).
 * Cada uma tem 2 quadros parados (respiração) e 4 de caminhada.
 * Respeitam as silhuetas do concept board — não são animais genéricos:
 *  - Ovelhaca: corpo de lã em nuvem, cara escura, focinho rosado, chifre de carneiro enrolado.
 *  - Cocatriz: crista e cabeça de galo, asas abertas de penas vermelhas, peito creme,
 *    cauda longa e escamosa enrolada, pernas de ave.
 *  - Goblin: cabeção com orelhas longas e pontudas, olhos amarelos, presas,
 *    túnica de couro com cinto, faixas nos pés.
 */
import { RAMPS, mix } from '../palette';
import { PixelGrid, rampAt, sphereLight } from '../pixel';
import { artSprite } from '../cache';
import { WALK_BOB } from '../anim';

const R = RAMPS;
/** quadros: 0–1 parado, 2–5 caminhada */
export const CREATURE_FRAMES = 6;
const isWalk = (f: number) => f >= 2;
const walkIdx = (f: number) => (f - 2) % 4;

// ======================= Ovelhaca =======================
function ovelhaca(frame: number): PixelGrid {
  const g = new PixelGrid(27, 17);
  const walk = isWalk(frame);
  const bob = walk ? WALK_BOB[walkIdx(frame)] : 0;
  const graze = !walk && frame === 1 ? 1 : 0; // cabeça desce ao pastar
  // pernas curtas e escuras (2px, com vão de 2px para não se fundirem no contorno)
  const legLift = walk ? [[1, 0, 0, 1], [0, 0, 0, 0], [0, 1, 1, 0], [0, 0, 0, 0]][walkIdx(frame)] : [0, 0, 0, 0];
  [3, 7, 12, 16].forEach((x, i) => {
    const far = i === 1 || i === 3;
    const bottom = 15 - legLift[i];
    for (let y = 11; y <= bottom; y++) {
      const hoof = y === bottom;
      g.px(x, y, hoof ? R.ramFace[0] : far ? R.ramFace[2] : R.ramFace[3]);
      g.px(x + 1, y, hoof ? R.ramFace[0] : far ? R.ramFace[1] : R.ramFace[2]);
    }
  });
  // corpo de lã: elipse principal + tufos em volta, luz global + luz local de cada tufo
  const cx = 9.5, cy = 8 + bob, rx = 7.4, ry = 5.2;
  const tufts: [number, number, number][] = [
    [4.5, 5.8, 2.6], [7.2, 3.8, 2.6], [10.4, 3.4, 2.6], [13.4, 4.6, 2.4], [15.4, 7.4, 2.2],
    [3, 9.6, 2.3], [6, 11.2, 2.2], [9.6, 11.8, 2.3], [13.4, 11, 2.2], [2.4, 6.8, 1.9],
  ];
  const woolAt = (x: number, y: number, lx: number, ly: number) => {
    const gI = sphereLight((x + 0.5 - cx) / (rx + 1.5), (y + 0.5 - cy) / (ry + 1.5));
    const lI = sphereLight(lx, ly);
    let I = gI * 0.5 + lI * 0.55 - 0.04;
    if (lx * lx + ly * ly > 0.75 && lx + ly > 0.5) I -= 0.22; // dobra entre tufos
    return rampAt('wool', Math.max(0, Math.min(1, I)), x, y, 0.35, 0, 4);
  };
  g.ellipse(cx, cy, rx, ry, (nx, ny, x, y) => woolAt(x, y, nx * 0.6, ny * 0.6));
  for (const [tx, ty, tr] of tufts) g.ellipse(tx, ty + bob, tr, tr, (nx, ny, x, y) => woolAt(x, y, nx, ny));
  // manchas castanhas na lã
  const spot = (sx: number, sy: number, srx: number, sry: number) =>
    g.ellipse(sx, sy + bob, srx, sry, (nx, ny, x, y) => (g.isBody(x, y) ? rampAt('woolTan', sphereLight(nx, ny), x, y, 0.3, 1, 4) : null));
  spot(6.5, 6.2, 2.2, 1.6);
  spot(11.8, 9.6, 1.5, 1.1);
  // cachinhos: pequenos "c" mais escuros em grade alternada
  for (let y = 3; y < 13; y += 3)
    for (let x = 2 + ((y / 3) % 2) * 2; x < 16; x += 4) {
      const yy = y + bob;
      const c = g.get(x, yy);
      if (!c || !g.isBody(x + 1, yy) || !g.isBody(x, yy + 1)) continue;
      const dk = mix(c, R.wool[0], 0.35);
      g.over(x, yy, dk);
      g.over(x + 1, yy - 1, dk);
      g.over(x + 1, yy + 1, mix(c, R.wool[4], 0.6));
    }
  // cabeça escura (cara de carneiro), bem destacada da lã
  const hx = 20.6, hy = 7.6 + bob + graze;
  g.ellipse(hx, hy, 3.7, 3.6, (nx, ny, x, y) => rampAt('ramFace', sphereLight(nx, ny) + 0.06, x, y, 0.3, 0, 4));
  // focinho rosado
  g.ellipse(hx + 3.1, hy + 1.5, 1.7, 1.4, (nx, ny, x, y) => rampAt('blush', sphereLight(nx, ny), x, y, 0.2, 1, 3));
  g.px(hx + 4.2, hy + 1.1, R.blush[0]); // narina
  // olho com brilho
  g.px(hx + 1.6, hy - 1.2, R.belly[4]);
  g.px(hx + 2.6, hy - 1.2, R.eye[0]);
  g.px(hx + 2.6, hy - 0.2, R.eye[0]);
  // franja de lã na testa
  g.ellipse(hx + 0.2, hy - 3.4, 2, 1.4, (nx, ny, x, y) => woolAt(x, y, nx, ny));
  // chifre de carneiro enrolado sobre a cara escura: arco grosso em "C" aberto
  // para a frente, sulco escuro por dentro e miolo claro
  const ccx = hx - 1.1, ccy = hy + 0.6;
  g.ellipse(ccx, ccy, 2.7, 2.7, (nx, ny, x, y) => {
    const d = Math.hypot(nx, ny);
    const ang = Math.atan2(ny, nx);
    if (d >= 0.5 && ang > -0.75 && ang < 0.5) return null; // abertura
    if (d < 0.28) return R.horn[3];
    if (d < 0.5) return R.horn[0];
    return rampAt('horn', Math.min(1, sphereLight(nx * 0.9, ny * 0.9) + 0.12), x, y, 0.25, 1, 4);
  });
  // ponta do chifre curvando para a frente, sob o olho
  g.px(ccx + 2.2, ccy + 2.2, R.horn[2]);
  // rabinho
  g.ellipse(1.6, 6.6 + bob, 1.5, 1.4, (nx, ny, x, y) => woolAt(x, y, nx, ny));
  g.outline();
  return g;
}

// ======================= Cocatriz =======================
/** asa: polígono com bordas de penas, girado em torno do ombro */
function wingPoly(px: number, py: number, ang: number, scale = 1): [number, number][] {
  const tpl: [number, number][] = [
    [0, 0], [1, -2], [0, -5], [-2, -8], [-4, -9.6], [-4.2, -7.6], [-6, -8.4], [-5.6, -6.2], [-7.4, -6.4], [-6.4, -4.4], [-7.8, -3.8], [-5.6, -2.4], [-6, -1], [-3, 0.6],
  ];
  const c = Math.cos(ang), s = Math.sin(ang);
  return tpl.map(([x, y]) => [px + (x * c - y * s) * scale, py + (x * s + y * c) * scale]);
}

function cocatriz(frame: number): PixelGrid {
  const g = new PixelGrid(24, 20);
  const walk = isWalk(frame);
  const wi = walkIdx(frame);
  const bob = walk ? WALK_BOB[wi] : 0;
  const flap = walk ? [0.18, -0.05, 0.22, -0.02][wi] : frame === 1 ? 0.08 : 0;
  // asa de trás (mais escura)
  g.poly(wingPoly(12.5, 9.5 + bob, -0.35 - flap, 0.95), (_nx, ny, x, y) => rampAt('feather', 0.25 - ny * 0.1, x, y, 0.3, 0, 2));
  // cauda escamosa enrolada (círculos ao longo de uma curva)
  const path: [number, number, number][] = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    const a = 0.2 + t * 3.6;
    const rad = 4 - t * 2.4;
    path.push([5.6 + Math.cos(a + 1.2) * rad * 0.9 - t * 1.2, 12.5 + bob + Math.sin(a + 1.2) * rad * 0.8 - t * 1.5, 2.1 - t * 1.1]);
  }
  path.forEach(([x, y, r], i) => {
    g.ellipse(x, y, r, r, (nx, ny, px, py) => {
      // escamas: anéis alternados, mais claros por cima e com ventre creme
      const band = i % 3 === 0;
      if (ny > 0.35 && !band) return rampAt('belly', sphereLight(nx, ny), px, py, 0.2, 0, 2);
      return rampAt('feather', sphereLight(nx, ny) + (band ? 0.2 : 0), px, py, 0.2, 0, 4);
    });
  });
  // ponta da cauda (espinho)
  const [ex, ey] = path[path.length - 1];
  g.poly([[ex - 1, ey], [ex + 1.4, ey - 2.6], [ex + 1, ey + 0.6]], R.feather[1]);
  // pernas de ave
  const legs = walk ? [[0, 1], [0, 0], [1, 0], [0, 0]][wi] : [0, 0];
  [[10, legs[0]], [13, legs[1]]].forEach(([x, lift], i) => {
    const bottom = 18 - lift;
    for (let y = 14; y <= bottom; y++) g.px(x, y, i === 0 ? R.beak[1] : R.beak[2]);
    g.px(x - 1, bottom, R.beak[1]);
    g.px(x + 1, bottom, R.beak[2]);
    g.px(x + 2, bottom, R.beak[1]);
  });
  // corpo: penas vermelhas, peito creme
  g.ellipse(11.5, 11.5 + bob, 4.8, 3.9, (nx, ny, x, y) => {
    const I = sphereLight(nx, ny);
    if (nx > 0.05 && ny > -0.45) return rampAt('belly', I, x, y, 0.3, 1, 4);
    return rampAt('feather', I, x, y, 0.3, 0, 4);
  });
  // pescoço
  g.poly([[13, 9 + bob], [15.5, 5 + bob], [18, 5.5 + bob], [16.5, 11 + bob]], (nx, _ny, x, y) => rampAt('feather', 0.62 - nx * 0.25, x, y, 0.3, 1, 4));
  g.poly([[15.8, 8 + bob], [17.6, 6.4 + bob], [16.8, 11 + bob], [15, 11 + bob]], (_nx, _ny, x, y) => rampAt('belly', 0.6, x, y, 0.2, 1, 4));
  // cabeça
  const hx = 17, hy = 5 + bob;
  g.ellipse(hx, hy, 2.7, 2.5, (nx, ny, x, y) => rampAt('feather', sphereLight(nx, ny) + 0.12, x, y, 0.3, 1, 4));
  // crista: três espinhos
  for (const [bx, tx, ty] of [[15, 14, 0.6], [16.6, 17, 0], [18.1, 19.6, 1.2]] as const) {
    g.poly([[bx - 1, hy - 1.6], [tx, ty + bob], [bx + 1, hy - 1.8]], (_nx, ny, x, y) => rampAt('feather', 0.8 - ny * 0.2, x, y, 0.2, 2, 4));
  }
  // bico (cima claro, baixo escuro) e barbela
  g.poly([[19.2, hy - 0.8], [22.6, hy + 0.5], [19.2, hy + 0.6]], R.beak[3]);
  g.poly([[19.2, hy + 0.6], [22, hy + 0.7], [19.2, hy + 1.8]], R.beak[1]);
  g.px(19, hy + 2.2, R.cape[1]);
  g.px(19, hy + 3.2, R.cape[1]);
  g.px(18.2, hy + 2.4, R.cape[2]);
  // olho com anel claro
  g.px(17.6, hy - 0.6, R.belly[4]);
  g.px(18.4, hy - 0.6, R.eye[0]);
  g.px(18.4, hy + 0.4, R.belly[3]);
  // asa da frente (aberta, bordas claras e linhas de penas)
  const front = wingPoly(11.5, 10 + bob, -0.15 + flap, 1.05);
  g.poly(front, (_nx, ny, x, y) => rampAt('feather', 0.75 - (ny + 1) * 0.22, x, y, 0.35, 1, 4));
  // linhas entre penas
  for (const k of [3, 5, 7, 9, 11]) {
    const [ax, ay] = front[0];
    const [bx2, by2] = front[k];
    g.line(ax + (bx2 - ax) * 0.45, ay + (by2 - ay) * 0.45, ax + (bx2 - ax) * 0.85, ay + (by2 - ay) * 0.85, R.feather[1]);
  }
  g.px(front[0][0] - 0.5, front[0][1] - 1.5, R.feather[4]);
  g.outline();
  return g;
}

// ======================= Goblin =======================
const GOB: Record<string, string> = {
  d: R.goblin[0], G: R.goblin[1], g: R.goblin[2], j: R.goblin[3], J: R.goblin[4],
  Y: R.goblinEye[3], y: R.goblinEye[2], e: R.eye[0],
  m: '#3a1612', f: R.linen[4],
  x: R.leather[0], k: R.leather[1], l: R.leather[2], K: R.leather[3],
  I: R.iron[3], P: R.pants[1], p: R.pants[2], T: R.canvas[1], t: R.canvas[2],
};
const GOB_HEAD = [
  '.......GggG.......',
  '.....GgjjjggG.....',
  'dG..GgjJjjgggG..Gd',
  '.dggGgjgggggggGggd',
  '..dGggdddgdddgggd.',
  '...dgYyegggYyegGd.',
  '....GgyegjJgyegGd.',
  '....GgmfmmmmfmgGd.',
  '.....GgggggggGd...',
];
const GOB_BODY = [
  '......xKllKx......',
  '....GgklKlllkgG...',
  '....GglkllllkgjgG.',
  '....dGxxIxxxxdGgd.',
  '.....kllKlllk.....',
  '.....xlkxklkx.....',
];
const GOB_LEGS = [
  ['......Pp..Pp......', '......gG..gG......', '.....TtT..TtT.....'],
  ['......Pp..Pp......', '.....TtT..gG......', '..........TtT.....'],
  ['......Pp..Pp......', '......gG..gG......', '.....TtT..TtT.....'],
  ['......Pp..Pp......', '......gG..TtT.....', '.....TtT..........'],
];

function goblin(frame: number): PixelGrid {
  const g = new PixelGrid(20, 20);
  const walk = isWalk(frame);
  const bob = walk ? WALK_BOB[walkIdx(frame)] : frame === 1 ? 1 : 0;
  const legs = GOB_LEGS[walk ? [1, 2, 3, 2][walkIdx(frame)] : 0];
  g.stamp(legs, GOB, 1, 16);
  g.stamp(GOB_BODY, GOB, 1, 10 + bob);
  // orelhas balançam levemente na caminhada
  g.stamp(GOB_HEAD, GOB, 1, 1 + bob);
  if (walk && walkIdx(frame) % 2 === 0) {
    g.px(1, 3 + bob, GOB.d);
    g.px(18, 3 + bob, GOB.d);
  }
  g.outline();
  g.rimLight(0.15, new Set([R.goblin[2], R.goblin[1]]));
  return g;
}

const BUILDERS: Record<string, (f: number) => PixelGrid> = { ovelhaca, cocatriz, goblin };

/** a criatura já foi migrada para a nova direção? */
export function hasNewCreatureArt(kind: string) {
  return kind in BUILDERS;
}

export function creatureSprite(kind: string, frame: number): HTMLCanvasElement {
  const f = ((frame % CREATURE_FRAMES) + CREATURE_FRAMES) % CREATURE_FRAMES;
  return artSprite(`mob2:${kind}:${f}`, () => BUILDERS[kind](f));
}
