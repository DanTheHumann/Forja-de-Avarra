/**
 * Paleta oficial da direção artística (Concept Board — Estilo 4).
 *
 * Pixel art medieval fantástica, quente e coerente: sombras puxam para o
 * marrom/púrpura, luzes puxam para o amarelo. Toda cor usada pelos sprites
 * da nova direção deve sair daqui, para que tudo pareça do mesmo universo.
 *
 * Cada rampa tem 5 tons, do mais escuro (0) ao mais claro (4).
 * O tom 2 é a cor base do material.
 */
export type Ramp = readonly [string, string, string, string, string];

/** Contorno principal: marrom quase preto, quente (nunca preto puro). */
export const INK = '#2a1a16';

/** Paleta de referência (faixa inferior do concept board). */
export const REFERENCE_SWATCHES = [
  '#3b2a26', '#5e3a2a', '#7a3328', '#a8443a', '#d9b38c', '#e8b04a',
  '#c98a3a', '#6e8f3e', '#4e6b3a', '#6f6a66', '#a9a49c', '#5b7fb0',
] as const;

export const RAMPS = {
  // pessoas
  skin: ['#7a4632', '#b8704c', '#e2a47a', '#f6cba2', '#ffe6c6'],
  hair: ['#33190f', '#57301a', '#844c26', '#a9683a', '#cf8e52'],
  cape: ['#45161a', '#742426', '#a5352c', '#c9503c', '#e8785a'],
  linen: ['#6e5a48', '#a8906e', '#d6c29a', '#ecdcb6', '#fff4d8'],
  leather: ['#3a2418', '#5c3a22', '#845830', '#a67a4a', '#c89c68'],
  pants: ['#2e1c16', '#4a2e22', '#674232', '#865a42', '#a47454'],
  boot: ['#21140e', '#38231a', '#553524', '#704a32', '#8e6444'],
  canvas: ['#6a4e30', '#97764a', '#c09a64', '#dcbc84', '#f0d8a4'],
  // metais e luz
  gold: ['#5e3a10', '#9a641a', '#d49a2c', '#f0c454', '#fff0a0'],
  iron: ['#24262e', '#41454f', '#686e7a', '#9aa0aa', '#d4d8de'],
  fire: ['#6e1a10', '#bf3e1a', '#ee7a22', '#ffbc3a', '#fff2a8'],
  crystal: ['#183462', '#2662a8', '#38a0e0', '#7ad8f8', '#e2fcff'],
  copper: ['#4e2412', '#84401e', '#bc6a30', '#e4944a', '#ffc884'],
  rune: ['#1e3a48', '#2c6a80', '#48b8d8', '#8ae8ff', '#e0ffff'],
  // natureza
  stone: ['#36302e', '#57504c', '#7c746c', '#a39a8e', '#cbc2b2'],
  wood: ['#341f14', '#55351f', '#7a5030', '#9e6c40', '#c08e58'],
  bark: ['#2c1a12', '#4a2c1a', '#6a4426', '#8a5c34', '#a87a4a'],
  foliage: ['#1c3420', '#2a5228', '#3f7430', '#62983a', '#98c452'],
  grass: ['#2f5628', '#457630', '#5b9238', '#75aa44', '#9cc85a'],
  moss: ['#2a4420', '#3e6028', '#5a8232', '#7ea440', '#a8c862'],
  roof: ['#3e1814', '#62261e', '#8a3a2a', '#b05238', '#cc7450'],
  plaster: ['#7a6a56', '#a8967a', '#cdbc9a', '#e4d6b6', '#f6ecd2'],
  // criaturas
  goblin: ['#22341a', '#3e5e22', '#62882e', '#8cb03e', '#bcd866'],
  wool: ['#8a7866', '#bba88e', '#e0d2b6', '#f4e9d2', '#fffaee'],
  woolTan: ['#7a5a3a', '#a07a50', '#c29a6a', '#d8b688', '#ecd2a6'],
  ramFace: ['#2a2024', '#433438', '#5e4c4e', '#7c6866', '#9c8882'],
  horn: ['#4e3220', '#7a5434', '#a8804e', '#cca46e', '#ead098'],
  feather: ['#42121a', '#781c22', '#ac2e2a', '#d84c36', '#f4885a'],
  beak: ['#7a4a10', '#b8781c', '#e8aa30', '#f8d058', '#fff09a'],
  belly: ['#8a6e52', '#bca07a', '#e2caa0', '#f2e2be', '#fff6e0'],
  eye: ['#140c0a', '#2a1a16', '#4a3a30', '#c8b8a0', '#fffbea'],
  goblinEye: ['#3a2a08', '#8a6a10', '#e0c030', '#f8e870', '#fffbc0'],
  blush: ['#8a3a30', '#b85a48', '#e0806a', '#f0a088', '#ffc4ae'],
} as const satisfies Record<string, Ramp>;

export type RampName = keyof typeof RAMPS;

/** Direção da luz do mundo: de cima e da esquerda (vetor 3D normalizado). */
export const LIGHT = (() => {
  const v = [-0.5, -0.62, 0.6];
  const n = Math.hypot(v[0], v[1], v[2]);
  return [v[0] / n, v[1] / n, v[2] / n] as const;
})();

/** Sombras projetadas no chão: cor e opacidade comuns. */
export const SHADOW = { color: '#1a1208', alpha: 0.32 } as const;

// ---------------- utilitários de cor ----------------
const parsed = new Map<string, number>();

/** '#rrggbb' → 0xRRGGBB */
export function hexToInt(hex: string): number {
  let n = parsed.get(hex);
  if (n === undefined) {
    n = parseInt(hex.slice(1, 7), 16);
    parsed.set(hex, n);
  }
  return n;
}

export function intToHex(n: number): string {
  return '#' + (n & 0xffffff).toString(16).padStart(6, '0');
}

/** Mistura linear entre duas cores (t=0 → a, t=1 → b). */
export function mix(a: string, b: string, t: number): string {
  const x = hexToInt(a);
  const y = hexToInt(b);
  const ch = (s: number) => {
    const p = (x >> s) & 255;
    const q = (y >> s) & 255;
    return Math.round(p + (q - p) * t);
  };
  return intToHex((ch(16) << 16) | (ch(8) << 8) | ch(0));
}

/** Escurece puxando para o INK (sombra quente, não cinza). */
export const darken = (c: string, t: number) => mix(c, INK, t);
/** Clareia puxando para um branco amarelado (luz quente). */
export const lighten = (c: string, t: number) => mix(c, '#fff6d8', t);
