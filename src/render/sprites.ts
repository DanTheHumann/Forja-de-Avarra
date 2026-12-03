/** Pixel art gerada proceduralmente em canvas (sem assets externos). */
import { O, G, objDef } from '../content/tiles';
import { item, MATERIALS } from '../content/items';
import { hash2 } from '../engine/rng';

type Ctx = CanvasRenderingContext2D;
const cache = new Map<string, HTMLCanvasElement>();

function mk(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function cached(key: string, w: number, h: number, draw: (ctx: Ctx) => void): HTMLCanvasElement {
  let c = cache.get(key);
  if (!c) {
    const [cv, ctx] = mk(w, h);
    draw(ctx);
    cache.set(key, cv);
    c = cv;
  }
  return c;
}

const px = (ctx: Ctx, x: number, y: number, c: string, w = 1, h = 1) => {
  ctx.fillStyle = c;
  ctx.fillRect(x, y, w, h);
};

function shade(hex: string, f: number): string {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255;
  let g = (n >> 8) & 255;
  let b = n & 255;
  if (f >= 0) {
    r += (255 - r) * f;
    g += (255 - g) * f;
    b += (255 - b) * f;
  } else {
    r *= 1 + f;
    g *= 1 + f;
    b *= 1 + f;
  }
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}

function fromMap(rows: string[], pal: Record<string, string>): HTMLCanvasElement {
  const h = rows.length;
  const w = Math.max(...rows.map((r) => r.length));
  const [c, ctx] = mk(w, h);
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const col = pal[row[x]];
      if (col) px(ctx, x, y, col);
    }
  });
  return c;
}

/** Versão branca (para flash de dano). */
export function whiteOf(src: HTMLCanvasElement, key: string, color = '#ffffff'): HTMLCanvasElement {
  return cached(`white:${key}:${color}`, src.width, src.height, (ctx) => {
    ctx.drawImage(src, 0, 0);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, src.width, src.height);
  });
}

// ---------------- Chão ----------------
export function groundSprite(id: number, variant: number, frame = 0): HTMLCanvasElement {
  return cached(`g:${id}:${variant}:${frame}`, 16, 16, (ctx) => {
    const seed = id * 1000 + variant * 17;
    const rnd = (x: number, y: number, s = 0) => hash2(seed + s, x, y) / 4294967296;
    const base: Record<number, string> = {
      [G.GRASS]: '#5a9a3c', [G.FOREST_GRASS]: '#3e7a34', [G.DIRT]: '#8a6440', [G.SAND]: '#d8c27a', [G.WATER]: '#3a74b8',
      [G.TILLED]: '#6e4a2c', [G.TILLED_WET]: '#4a301c', [G.CAVE_FLOOR]: '#3b3640', [G.DEEP_FLOOR]: '#2c2a3a', [G.ABYSS_FLOOR]: '#262230', [G.LAVA]: '#d84818', [G.CORRUPT_GROUND]: '#4a2a5a', [G.CRYSTAL_GRASS]: '#7ac8c0', [G.SANCT_FLOOR]: '#d8d0b8', [G.WOOD_FLOOR]: '#a87844', [G.STONE_FLOOR]: '#8a8a90',
    };
    const b = base[id] ?? '#000';
    px(ctx, 0, 0, b, 16, 16);
    if (id === G.GRASS || id === G.FOREST_GRASS) {
      for (let i = 0; i < 18; i++) {
        const x = Math.floor(rnd(i, 1) * 16);
        const y = Math.floor(rnd(i, 2) * 15);
        px(ctx, x, y, shade(b, rnd(i, 3) > 0.5 ? 0.18 : -0.18));
        if (rnd(i, 4) > 0.6) px(ctx, x, y + 1, shade(b, -0.1));
      }
    } else if (id === G.SANCT_FLOOR) {
      px(ctx, 0, 0, '#e4dcc4', 16, 1);
      px(ctx, 0, 0, '#e4dcc4', 1, 16);
      px(ctx, 15, 0, '#b8ae94', 1, 16);
      px(ctx, 0, 15, '#b8ae94', 16, 1);
      if (variant === 1) { px(ctx, 6, 6, '#c8a860', 4, 4); px(ctx, 7, 7, '#f0d890', 2, 2); }
    } else if (id === G.CORRUPT_GROUND) {
      for (let i = 0; i < 10; i++) px(ctx, Math.floor(rnd(i, 1) * 15), Math.floor(rnd(i, 2) * 15), rnd(i, 3) > 0.5 ? '#5e3470' : '#3a1e48');
      // veios curtos e irregulares (sem formar listras entre tiles)
      if (variant % 2 === 0) {
        let x = 2 + Math.floor(rnd(7, 5) * 10);
        let y = 2 + Math.floor(rnd(7, 6) * 6);
        for (let i = 0; i < 5; i++) {
          px(ctx, x, y, '#9a40c0');
          x += rnd(i, 8) > 0.5 ? 1 : -1;
          y += 1;
        }
      }
    } else if (id === G.CRYSTAL_GRASS) {
      for (let i = 0; i < 16; i++) px(ctx, Math.floor(rnd(i, 1) * 16), Math.floor(rnd(i, 2) * 15), rnd(i, 3) > 0.5 ? '#a0e8e0' : '#5aa8a0');
      if (variant === 0) px(ctx, 6, 7, '#e0ffff');
    } else if (id === G.LAVA) {
      for (let i = 0; i < 6; i++) {
        const y = (Math.floor(rnd(i, 1) * 14) + frame * 2) % 16;
        const x = Math.floor(rnd(i, 2) * 12);
        px(ctx, x, y, i % 2 ? '#ffb030' : '#ff7020', 4, 2);
      }
      px(ctx, Math.floor(rnd(9, 3) * 13), Math.floor(rnd(9, 4) * 13), '#ffe080', 2, 2);
    } else if (id === G.WATER) {
      for (let i = 0; i < 4; i++) {
        const y = (Math.floor(rnd(i, 1) * 14) + frame * 3) % 16;
        const x = Math.floor(rnd(i, 2) * 12);
        px(ctx, x, y, '#6aa0e0', 3, 1);
      }
    } else if (id === G.TILLED || id === G.TILLED_WET) {
      for (let y = 1; y < 16; y += 4) px(ctx, 1, y, shade(b, -0.25), 14, 1);
      for (let y = 2; y < 16; y += 4) px(ctx, 1, y, shade(b, 0.12), 14, 1);
    } else if (id === G.WOOD_FLOOR) {
      for (let y = 0; y < 16; y += 4) px(ctx, 0, y, shade(b, -0.25), 16, 1);
      px(ctx, (variant * 5) % 14, 1, shade(b, -0.2), 1, 3);
      px(ctx, (variant * 7 + 6) % 14, 9, shade(b, -0.2), 1, 3);
    } else if (id === G.STONE_FLOOR) {
      px(ctx, 0, 7, shade(b, -0.2), 16, 1);
      px(ctx, 0, 15, shade(b, -0.2), 16, 1);
      px(ctx, 7, 0, shade(b, -0.2), 1, 7);
      px(ctx, 3, 8, shade(b, -0.2), 1, 7);
      px(ctx, 12, 8, shade(b, -0.2), 1, 7);
      for (let i = 0; i < 5; i++) px(ctx, Math.floor(rnd(i, 5) * 16), Math.floor(rnd(i, 6) * 16), shade(b, 0.12));
    } else {
      for (let i = 0; i < 14; i++) px(ctx, Math.floor(rnd(i, 1) * 16), Math.floor(rnd(i, 2) * 16), shade(b, rnd(i, 3) > 0.5 ? 0.12 : -0.15));
    }
  });
}

// ---------------- Objetos ----------------
function disk(ctx: Ctx, cx: number, cy: number, r: number, color: (dx: number, dy: number) => string | null) {
  for (let y = Math.floor(cy - r); y <= cy + r; y++)
    for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      const dx = x + 0.5 - cx;
      const dy = y + 0.5 - cy;
      if (dx * dx + dy * dy <= r * r) {
        const c = color(dx, dy);
        if (c) px(ctx, x, y, c);
      }
    }
}

function rockBlock(ctx: Ctx, base: string, v: number) {
  px(ctx, 0, 0, base, 16, 16);
  px(ctx, 0, 0, shade(base, 0.15), 16, 3);
  px(ctx, 0, 13, shade(base, -0.3), 16, 3);
  for (let i = 0; i < 6; i++) {
    const h = hash2(v + 77, i, 3);
    px(ctx, h % 16, 3 + ((h >>> 8) % 10), shade(base, -0.2), 2, 1);
  }
}

function speckles(ctx: Ctx, color: string, v: number, n: number) {
  for (let i = 0; i < n; i++) {
    const h = hash2(v + 991, i, 1);
    const x = 2 + (h % 11);
    const y = 3 + ((h >>> 8) % 9);
    px(ctx, x, y, color, 2, 2);
    px(ctx, x, y, shade(color, 0.4));
  }
}

/** Sprite de objeto. Retorna canvas e deslocamento vertical (para objetos altos). */
export function objSprite(id: number, variant = 0, frame = 0): { img: HTMLCanvasElement; oy: number } {
  const v = variant % 3;
  switch (id) {
    case O.TREE:
      return { oy: -14, img: cached(`o:tree:${v}`, 16, 30, (ctx) => {
        px(ctx, 6, 18, '#6a4424', 4, 12);
        px(ctx, 6, 18, '#835430', 2, 12);
        const leaf = ['#2f7a2e', '#3a8a34', '#2a6a2a'][v];
        disk(ctx, 8, 10, 7.5, (dx, dy) => (dx + dy < -4 ? shade(leaf, 0.25) : dx + dy > 5 ? shade(leaf, -0.3) : leaf));
        for (let i = 0; i < 6; i++) {
          const h = hash2(v, i, 8);
          px(ctx, 3 + (h % 10), 4 + ((h >>> 8) % 10), shade(leaf, -0.2));
        }
      }) };
    case O.PINE:
      return { oy: -14, img: cached(`o:pine:${v}`, 16, 30, (ctx) => {
        px(ctx, 7, 22, '#5a3a20', 2, 8);
        const c = ['#1f5a32', '#245f36', '#1a4f2c'][v];
        for (let tier = 0; tier < 3; tier++) {
          const top = 2 + tier * 6;
          for (let y = 0; y < 10; y++) {
            const w = Math.min(7, 1 + y);
            px(ctx, 8 - w, top + y, c, w, 1);
            px(ctx, 8, top + y, shade(c, -0.3), w, 1);
          }
        }
      }) };
    case O.BUSH:
      return { oy: 0, img: cached(`o:bush:${v}`, 16, 16, (ctx) => {
        disk(ctx, 8, 10, 6, (dx, dy) => (dy < -2 ? '#4a9040' : dy > 3 ? '#2a5a28' : '#3d7a3a'));
        for (let i = 0; i < 4; i++) {
          const h = hash2(v, i, 2);
          px(ctx, 4 + (h % 8), 6 + ((h >>> 8) % 6), '#6a8aff', 2, 2);
        }
      }) };
    case O.TALL_GRASS:
      return { oy: 0, img: cached(`o:tg:${v}`, 16, 16, (ctx) => {
        for (let i = 0; i < 7; i++) {
          const h = hash2(v, i, 5);
          const x = 2 + (h % 12);
          const hh = 5 + ((h >>> 8) % 6);
          px(ctx, x, 15 - hh, i % 2 ? '#7ab850' : '#5a9a3a', 1, hh);
        }
      }) };
    case O.FLOWER:
      return { oy: 0, img: cached(`o:fl:${v}`, 16, 16, (ctx) => {
        const cols = ['#f0a0d0', '#f0e060', '#a0c0ff'];
        for (let i = 0; i < 3; i++) {
          const h = hash2(v, i, 9);
          const x = 3 + (h % 10);
          const y = 4 + ((h >>> 8) % 8);
          px(ctx, x, y + 1, '#4a8a3a', 1, 3);
          px(ctx, x - 1, y - 1, cols[(v + i) % 3], 3, 2);
          px(ctx, x, y - 1, '#ffffff');
        }
      }) };
    case O.BOULDER:
    case O.COPPER_ROCK:
      return { oy: 0, img: cached(`o:rock:${id}:${v}`, 16, 16, (ctx) => {
        disk(ctx, 8, 9, 6.8, (dx, dy) => (dx + dy < -4 ? '#b0b0b8' : dx + dy > 4 ? '#606068' : '#8c8c94'));
        if (id === O.COPPER_ROCK) speckles(ctx, '#d07a30', v, 4);
      }) };
    case O.CAVE_ENTRANCE:
      return { oy: 0, img: cached('o:ent', 16, 16, (ctx) => {
        disk(ctx, 8, 8, 7.5, (dx, dy) => (dy < -4 ? '#7a6a5a' : '#5a4a3a'));
        disk(ctx, 8, 9, 5.5, () => '#0c0806');
        for (let i = 0; i < 3; i++) px(ctx, 5, 7 + i * 2, '#3a2a1a', 6, 1);
      }) };
    case O.LADDER_UP:
      return { oy: 0, img: cached('o:ladder', 16, 16, (ctx) => {
        px(ctx, 3, 0, '#c8a060', 2, 16);
        px(ctx, 11, 0, '#c8a060', 2, 16);
        for (let y = 2; y < 16; y += 4) px(ctx, 3, y, '#a07840', 10, 2);
      }) };
    case O.CAVE_WALL:
      return { oy: 0, img: cached(`o:cw:${v}`, 16, 16, (ctx) => rockBlock(ctx, '#55505c', v)) };
    case O.COAL_ORE:
      return { oy: 0, img: cached(`o:coal:${v}`, 16, 16, (ctx) => {
        rockBlock(ctx, '#55505c', v);
        speckles(ctx, '#1a1a1e', v, 5);
      }) };
    case O.COPPER_ORE:
      return { oy: 0, img: cached(`o:cu:${v}`, 16, 16, (ctx) => {
        rockBlock(ctx, '#55505c', v);
        speckles(ctx, '#d0803a', v, 5);
      }) };
    case O.IRON_ORE:
      return { oy: 0, img: cached(`o:fe:${v}`, 16, 16, (ctx) => {
        rockBlock(ctx, '#4a4650', v);
        speckles(ctx, '#e0d0c0', v, 5);
      }) };
    case O.RUIN_WALL:
      return { oy: 0, img: cached(`o:ruin:${v}`, 16, 16, (ctx) => {
        px(ctx, 0, 0, '#7a7a6a', 16, 16);
        for (let y = 0; y < 16; y += 5) {
          px(ctx, 0, y, '#5a5a4c', 16, 1);
          const off = (y / 5) % 2 ? 4 : 0;
          for (let x = off; x < 16; x += 8) px(ctx, x, y, '#5a5a4c', 1, 5);
        }
        px(ctx, 0, 0, '#9a9a88', 16, 2);
        for (let i = 0; i < 4; i++) {
          const h = hash2(v, i, 11);
          px(ctx, h % 14, (h >>> 8) % 14, '#4a7a3a', 2, 2);
        }
      }) };
    case O.PALISADE:
      return { oy: -4, img: cached(`o:pal:${v}`, 16, 20, (ctx) => {
        for (let i = 0; i < 4; i++) {
          const x = i * 4;
          const top = 1 + ((v + i) % 2);
          px(ctx, x, top + 2, '#6a4a2a', 4, 18 - top);
          px(ctx, x + 1, top + 2, '#8a643a', 2, 18 - top);
          px(ctx, x + 1, top, '#a07a48', 2, 2);
          px(ctx, x + 1, top - 1 < 0 ? 0 : top - 1, '#c09a60', 2, 1);
        }
        px(ctx, 0, 8, '#4a3018', 16, 1);
        px(ctx, 0, 14, '#4a3018', 16, 1);
      }) };
    case O.TENT:
      return { oy: -6, img: cached('o:tent', 16, 22, (ctx) => {
        for (let y = 0; y < 16; y++) {
          const w = Math.round(2 + y * 0.8);
          px(ctx, 8 - w, y + 4, y % 5 === 0 ? '#6a4a2a' : '#9a7a50', w, 1);
          px(ctx, 8, y + 4, y % 5 === 0 ? '#5a3a1c' : '#7a5a34', w, 1);
        }
        px(ctx, 6, 13, '#2a1a10', 4, 7);
        px(ctx, 7, 1, '#5a3a1c', 2, 4);
        px(ctx, 9, 1, '#c04030', 3, 2);
      }) };
    case O.CHEST:
    case O.RUIN_CHEST:
    case O.CAMP_CHEST:
      return { oy: 0, img: cached(`o:chest:${id}`, 16, 16, (ctx) => {
        const b = id === O.CHEST ? '#9a6a30' : id === O.CAMP_CHEST ? '#7a4a2a' : '#5a5040';
        px(ctx, 2, 4, shade(b, -0.35), 12, 11);
        px(ctx, 3, 5, b, 10, 9);
        px(ctx, 3, 5, shade(b, 0.2), 10, 3);
        px(ctx, 2, 8, shade(b, -0.4), 12, 1);
        px(ctx, 7, 7, id === O.CHEST ? '#f0d060' : '#60e0ff', 2, 3);
        if (id === O.CAMP_CHEST) {
          px(ctx, 2, 4, '#c8c0a8', 2, 2);
          px(ctx, 12, 4, '#c8c0a8', 2, 2);
          px(ctx, 6, 11, '#3a3a3a', 4, 1);
        }
        if (id === O.RUIN_CHEST) {
          px(ctx, 4, 11, '#60e0ff');
          px(ctx, 11, 11, '#60e0ff');
        }
      }) };
    case O.WOOD_WALL:
      return { oy: 0, img: cached('o:ww', 16, 16, (ctx) => {
        px(ctx, 0, 0, '#8a5a2a', 16, 16);
        for (let x = 0; x < 16; x += 4) px(ctx, x, 0, '#6a4220', 1, 16);
        px(ctx, 0, 0, '#a87040', 16, 2);
        px(ctx, 0, 14, '#5a3818', 16, 2);
      }) };
    case O.STONE_WALL:
      return { oy: 0, img: cached('o:sw', 16, 16, (ctx) => {
        px(ctx, 0, 0, '#7a7a82', 16, 16);
        for (let y = 0; y < 16; y += 4) {
          px(ctx, 0, y, '#5a5a62', 16, 1);
          const off = (y / 4) % 2 ? 4 : 0;
          for (let x = off; x < 16; x += 8) px(ctx, x, y, '#5a5a62', 1, 4);
        }
        px(ctx, 0, 0, '#9a9aa4', 16, 2);
      }) };
    case O.DOOR:
      return { oy: 0, img: cached('o:door', 16, 16, (ctx) => {
        px(ctx, 2, 0, '#6a4220', 12, 16);
        px(ctx, 3, 1, '#b07a3a', 10, 15);
        for (let x = 5; x < 13; x += 3) px(ctx, x, 1, '#8a5a2a', 1, 15);
        px(ctx, 10, 8, '#f0d060', 2, 2);
      }) };
    case O.FENCE:
      return { oy: 0, img: cached('o:fence', 16, 16, (ctx) => {
        px(ctx, 1, 3, '#7a5028', 3, 12);
        px(ctx, 12, 3, '#7a5028', 3, 12);
        px(ctx, 0, 6, '#a0703a', 16, 2);
        px(ctx, 0, 11, '#a0703a', 16, 2);
      }) };
    case O.TORCH:
      return { oy: 0, img: cached(`o:torch:${frame}`, 16, 16, (ctx) => {
        px(ctx, 7, 7, '#6a4424', 2, 8);
        px(ctx, 6, 3 + frame, '#ff8020', 4, 4 - frame);
        px(ctx, 7, 2 + frame, '#ffd040', 2, 4 - frame);
        px(ctx, 7, 5, '#ffffa0', 2, 1);
      }) };
    case O.WORKBENCH:
      return { oy: 0, img: cached('o:wb', 16, 16, (ctx) => {
        px(ctx, 1, 4, '#b07a40', 14, 5);
        px(ctx, 1, 4, '#c89050', 14, 2);
        px(ctx, 2, 9, '#6a4220', 2, 6);
        px(ctx, 12, 9, '#6a4220', 2, 6);
        px(ctx, 4, 2, '#a0a0a8', 6, 2);
        px(ctx, 10, 1, '#6a4220', 2, 3);
      }) };
    case O.FURNACE:
      return { oy: 0, img: cached(`o:fur:${frame}`, 16, 16, (ctx) => {
        px(ctx, 1, 2, '#5a5a60', 14, 14);
        px(ctx, 1, 2, '#7a7a82', 14, 3);
        px(ctx, 4, 8, '#1a1010', 8, 6);
        px(ctx, 5, 10 + frame, '#ff8020', 6, 4 - frame);
        px(ctx, 6, 12, '#ffd040', 4, 2);
        px(ctx, 6, 0, '#4a4a50', 4, 2);
      }) };
    case O.BARRICADE:
      return { oy: 0, img: cached('o:bar', 16, 16, (ctx) => {
        ctx.save();
        ctx.translate(8, 9);
        for (const a of [-0.6, 0.6]) {
          ctx.save();
          ctx.rotate(a);
          px(ctx, -8, -1.5, '#7a5a2a', 16, 3);
          px(ctx, -9, -1, '#d0c0a0', 2, 2);
          px(ctx, 7, -1, '#d0c0a0', 2, 2);
          ctx.restore();
        }
        ctx.restore();
        px(ctx, 1, 12, '#5a4020', 14, 3);
      }) };
    case O.ARROW_TOWER:
      return { oy: -14, img: cached('o:tower', 16, 30, (ctx) => {
        px(ctx, 3, 12, '#7a5a3a', 10, 18);
        px(ctx, 3, 12, '#9a7450', 3, 18);
        for (let y = 14; y < 30; y += 5) px(ctx, 3, y, '#5a4028', 10, 1);
        px(ctx, 1, 8, '#8a7050', 14, 5);
        px(ctx, 0, 3, '#a04030', 16, 5);
        px(ctx, 3, 0, '#c05040', 10, 3);
        px(ctx, 7, 9, '#1a1010', 2, 3);
      }) };
    case O.STRUCT:
      return { oy: 0, img: cached('o:struct', 16, 16, () => {}) };
    case O.ALTAR:
    case O.ALTAR_DONE:
      return { oy: -8, img: cached(`o:altar:${id}:${frame}`, 16, 24, (ctx) => {
        const lit = id === O.ALTAR;
        px(ctx, 1, 18, '#8a8070', 14, 6);
        px(ctx, 2, 17, '#b0a890', 12, 2);
        px(ctx, 4, 8, '#9a9078', 8, 10);
        px(ctx, 4, 8, '#c0b898', 2, 10);
        px(ctx, 3, 6, '#b0a890', 10, 3);
        if (lit) {
          disk(ctx, 8, 3 - frame, 3, (dx, dy) => (Math.hypot(dx, dy) < 1.3 ? '#ffffff' : '#ffd080'));
          px(ctx, 6, 11, '#ffd080', 4, 1);
          px(ctx, 7, 13, '#ffd080', 2, 1);
        } else px(ctx, 6, 11, '#6a6050', 4, 1);
      }) };
    case O.WAYSTONE:
      return { oy: -6, img: cached(`o:way:${frame}`, 16, 22, (ctx) => {
        px(ctx, 3, 18, '#5a5a6a', 10, 4);
        for (let y = 0; y < 16; y++) {
          const w = y < 4 ? 2 + y : y > 12 ? 2 + (16 - y) : 6;
          px(ctx, 8 - Math.floor(w / 2), 2 + y, '#6a7a90', w, 1);
        }
        px(ctx, 7, 6 + frame, '#80e0ff', 2, 6);
        px(ctx, 6, 9, '#c0f4ff', 4, 1);
      }) };
    case O.SANCT_WALL:
      return { oy: 0, img: cached(`o:swall:${v}`, 16, 16, (ctx) => {
        px(ctx, 0, 0, '#b8a878', 16, 16);
        for (let y = 0; y < 16; y += 4) {
          px(ctx, 0, y, '#8a7a50', 16, 1);
          const off = (y / 4) % 2 ? 4 : 0;
          for (let x = off; x < 16; x += 8) px(ctx, x, y, '#8a7a50', 1, 4);
        }
        px(ctx, 0, 0, '#e0d0a0', 16, 2);
        px(ctx, 6 + v, 8, '#f0c040', 2, 1);
      }) };
    case O.SANCT_GATE:
      return { oy: 0, img: cached(`o:sgate:${frame}`, 16, 16, (ctx) => {
        px(ctx, 0, 0, '#6a5a30', 16, 16);
        for (let x = 1; x < 16; x += 3) px(ctx, x, 0, '#c0a050', 2, 16);
        px(ctx, 0, 6, '#f0d070', 16, 2);
        px(ctx, 6, 5 + frame, '#fff0b0', 4, 4);
      }) };
    case O.DEAD_TREE:
      return { oy: -14, img: cached(`o:dead:${v}`, 16, 30, (ctx) => {
        px(ctx, 6, 12, '#3a2440', 4, 18);
        px(ctx, 6, 12, '#4a3050', 2, 18);
        const branch = (x: number, y: number, dx: number) => { for (let i = 0; i < 5; i++) px(ctx, x + dx * i, y - i, '#3a2440', 2, 2); };
        branch(8, 14, 1);
        branch(6, 16, -1);
        branch(8, 8, 1);
        branch(6, 10, -1);
        px(ctx, 12, 4, '#b040d0');
        px(ctx, 2, 6, '#b040d0');
      }) };
    case O.CRYSTAL_TREE:
      return { oy: -14, img: cached(`o:ctree:${v}`, 16, 30, (ctx) => {
        px(ctx, 7, 18, '#d0f0f0', 2, 12);
        for (let i = 0; i < 4; i++) {
          const cx = 3 + ((i * 5 + v * 3) % 10);
          const h = 6 + ((i * 7) % 6);
          for (let y = 0; y < h; y++) {
            const w = Math.max(1, Math.min(3, y + 1, h - y));
            px(ctx, cx - Math.floor(w / 2), 18 - h - i * 3 + y, y < 2 ? '#e0ffff' : i % 2 ? '#80e0e8' : '#a0f0ff', w, 1);
          }
        }
      }) };
    case O.CRYSTAL_CLUSTER:
      return { oy: 0, img: cached(`o:ccl:${v}`, 16, 16, (ctx) => {
        for (const [cx, h] of [[5, 9], [9, 12], [12, 7]] as const) {
          for (let y = 0; y < h; y++) {
            const w = Math.max(1, Math.min(3, y + 1));
            px(ctx, cx - Math.floor(w / 2), 15 - h + y, y < 3 ? '#f0ffff' : '#90e8f8', w, 1);
          }
          px(ctx, cx + 1, 15 - h + 3, '#4aa8c0', 1, h - 3);
        }
      }) };
    case O.MITHRIL_ORE:
      return { oy: 0, img: cached(`o:mi:${v}`, 16, 16, (ctx) => {
        rockBlock(ctx, '#2e2838', v);
        speckles(ctx, '#7af0d0', v, 5);
      }) };
    case O.CORRUPT_ROCK:
      return { oy: 0, img: cached(`o:crk:${v}`, 16, 16, (ctx) => {
        disk(ctx, 8, 9, 6.5, (dx, dy) => (dx + dy < -4 ? '#7a5a8a' : dx + dy > 4 ? '#3a2440' : '#5a3a6a'));
        speckles(ctx, '#c050e0', v, 2);
      }) };
    case O.FIRE_TOWER:
    case O.ICE_TOWER:
    case O.STORM_TOWER:
      return { oy: -14, img: cached(`o:etower:${id}:${frame}`, 16, 30, (ctx) => {
        const c = objDef(id).color;
        px(ctx, 3, 14, '#4a4a5a', 10, 16);
        px(ctx, 3, 14, '#6a6a7a', 3, 16);
        for (let y = 17; y < 30; y += 4) px(ctx, 3, y, '#3a3a48', 10, 1);
        px(ctx, 2, 10, '#5a5a6a', 12, 4);
        // orbe elemental
        disk(ctx, 8, 6 - frame, 4.5, (dx, dy) => (Math.hypot(dx, dy) < 2 ? '#ffffff' : c));
        if (id === O.STORM_TOWER) { px(ctx, 5, 1, '#ffffa0'); px(ctx, 11, 3, '#ffffa0'); }
        if (id === O.FIRE_TOWER) px(ctx, 7, 0, '#ffd040', 2, 2);
        if (id === O.ICE_TOWER) { px(ctx, 3, 6, '#e0f4ff'); px(ctx, 12, 6, '#e0f4ff'); }
      }) };
    case O.DEEP_WALL:
      return { oy: 0, img: cached(`o:dw:${v}`, 16, 16, (ctx) => rockBlock(ctx, '#3a3448', v)) };
    case O.GEODE:
      return { oy: 0, img: cached(`o:geo:${v}`, 16, 16, (ctx) => {
        rockBlock(ctx, '#3a3448', v);
        disk(ctx, 8, 9, 4, (dx, dy) => (Math.hypot(dx, dy) < 2 ? '#f0d0ff' : '#a070f0'));
      }) };
    case O.DESCENT:
      return { oy: 0, img: cached('o:desc', 16, 16, (ctx) => {
        disk(ctx, 8, 8, 7.5, (_dx, dy) => (dy < -3 ? '#4a4258' : '#2a2436'));
        disk(ctx, 8, 9, 5.5, () => '#05030a');
        px(ctx, 6, 6, '#6050a0', 1, 1);
        px(ctx, 10, 11, '#6050a0', 1, 1);
      }) };
    case O.CONV_E:
    case O.CONV_S:
    case O.CONV_W:
    case O.CONV_N:
      return { oy: 0, img: cached(`o:conv:${id}:${frame % 4}`, 16, 16, (ctx) => {
        const rot = (id - O.CONV_E) * (Math.PI / 2);
        ctx.translate(8, 8);
        ctx.rotate(rot);
        ctx.translate(-8, -8);
        px(ctx, 0, 2, '#3a3430', 16, 12);
        px(ctx, 0, 3, '#5a5048', 16, 10);
        px(ctx, 0, 2, '#8a8070', 16, 1);
        px(ctx, 0, 13, '#8a8070', 16, 1);
        for (let k = 0; k < 2; k++) {
          const x0 = ((frame % 4) * 2 + k * 8) % 16;
          px(ctx, x0, 6, '#e0c060', 2, 4);
          px(ctx, x0 + 2, 7, '#e0c060', 1, 2);
        }
      }) };
    case O.INSCRIPTION:
      return { oy: -6, img: cached('o:insc', 16, 22, (ctx) => {
        px(ctx, 3, 2, '#4a4a5a', 10, 18);
        px(ctx, 4, 1, '#6a6a7a', 8, 2);
        px(ctx, 2, 19, '#3a3a48', 12, 3);
        for (let y = 5; y < 17; y += 3) px(ctx, 5, y, '#60d0e0', 1 + ((y * 7) % 5), 1);
        px(ctx, 8, 6, '#a0f0ff', 2, 1);
      }) };
    case O.ANCIENT_WALL:
      return { oy: 0, img: cached(`o:aw:${v}`, 16, 16, (ctx) => {
        px(ctx, 0, 0, '#4a4a62', 16, 16);
        for (let y = 0; y < 16; y += 4) {
          px(ctx, 0, y, '#33334a', 16, 1);
          const off = (y / 4) % 2 ? 4 : 0;
          for (let x = off; x < 16; x += 8) px(ctx, x, y, '#33334a', 1, 4);
        }
        px(ctx, 0, 0, '#6a6a88', 16, 2);
        px(ctx, 6 + v, 7, '#5ab0c0', 2, 1);
      }) };
    case O.PILLAR:
      return { oy: -14, img: cached('o:pillar', 16, 30, (ctx) => {
        px(ctx, 2, 0, '#7a7a92', 12, 3);
        px(ctx, 4, 3, '#5a5a70', 8, 23);
        px(ctx, 4, 3, '#7a7a90', 2, 23);
        for (let y = 6; y < 26; y += 5) px(ctx, 4, y, '#4a4a5e', 8, 1);
        px(ctx, 2, 26, '#6a6a80', 12, 4);
        px(ctx, 7, 12, '#5ab0c0', 2, 2);
      }) };
    case O.WEB:
      return { oy: 0, img: cached(`o:web:${v}`, 16, 16, (ctx) => {
        ctx.strokeStyle = 'rgba(235,235,250,0.75)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI + v;
          ctx.moveTo(8 - Math.cos(a) * 8, 8 - Math.sin(a) * 8);
          ctx.lineTo(8 + Math.cos(a) * 8, 8 + Math.sin(a) * 8);
        }
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(8, 8, 3, 0, Math.PI * 2);
        ctx.arc(8, 8, 6, 0, Math.PI * 2);
        ctx.stroke();
      }) };
    case O.SILVER_ORE:
      return { oy: 0, img: cached(`o:ag:${v}`, 16, 16, (ctx) => {
        rockBlock(ctx, '#3a3448', v);
        speckles(ctx, '#e8eef8', v, 5);
      }) };
    case O.GEM_ORE:
      return { oy: 0, img: cached(`o:gem:${v}`, 16, 16, (ctx) => {
        rockBlock(ctx, '#2e2838', v);
        speckles(ctx, ['#ff4a6a', '#4a8aff', '#40e0a0'][v], v, 3);
        px(ctx, 7, 7, '#ffffff', 1, 1);
      }) };
    case O.ABYSS_WALL:
      return { oy: 0, img: cached(`o:abw:${v}`, 16, 16, (ctx) => rockBlock(ctx, '#2e2838', v)) };
    case O.DART_WORKSHOP:
      return { oy: -2, img: cached(`o:dart:${frame}`, 16, 18, (ctx) => {
        px(ctx, 1, 6, '#3a3440', 14, 12);
        px(ctx, 2, 7, '#8a7050', 12, 10);
        px(ctx, 2, 7, '#a88a62', 12, 2);
        px(ctx, 0, 3, '#6a4a2a', 16, 4);
        px(ctx, 1, 3, '#8a643a', 14, 1);
        // bancada de flechas
        for (let i = 0; i < 4; i++) {
          px(ctx, 4 + i * 2, 10, '#d8c8a0', 1, 5);
          px(ctx, 4 + i * 2, 9, '#c0c0c8', 1, 1);
          px(ctx, 4 + i * 2, 15, '#c04030', 1, 1);
        }
        disk(ctx, 13, 4.5, 2.5, (dx, dy) => (Math.hypot(dx, dy) < 1 ? '#2a2420' : '#d0a050'));
        px(ctx, 13 + (frame ? 1 : 0), 1, '#d0a050', 1, 1);
      }) };
    case O.STORAGE:
    case O.HARVESTER:
    case O.EXTRACTOR:
    case O.IRRIGATOR:
    case O.COLLECTOR:
    case O.FEEDER:
    case O.AUTO_SMELTER:
      return { oy: 0, img: cached(`o:mach:${id}:${frame}`, 16, 16, (ctx) => {
        const body = objDef(id).color;
        px(ctx, 1, 4, '#3a3440', 14, 12);
        px(ctx, 2, 5, body, 12, 10);
        px(ctx, 2, 5, shade(body, 0.3), 12, 2);
        // engrenagem
        disk(ctx, 8, 3.5, 3.2, (dx, dy) => (Math.hypot(dx, dy) < 1.2 ? '#2a2420' : '#d0a050'));
        const r = frame ? 1 : 0;
        px(ctx, 7 + r, 0, '#d0a050', 2, 1);
        if (id === O.IRRIGATOR) { px(ctx, 4, 9, '#80c0ff', 8, 3); px(ctx, 6, 12, '#a0d0ff', 1, 2); px(ctx, 9, 12, '#a0d0ff', 1, 2); }
        if (id === O.COLLECTOR) { disk(ctx, 8, 10.5, 3, (dx, dy) => (Math.hypot(dx, dy) < 1.5 ? '#ffe080' : '#806020')); }
        if (id === O.FEEDER) { px(ctx, 4, 9, '#e0c050', 8, 4); px(ctx, 4, 12, '#7a5028', 8, 2); }
        if (id === O.STORAGE) { px(ctx, 3, 8, '#5a4a7a', 10, 6); px(ctx, 4, 9, '#c0a0ff', 2, 2); px(ctx, 7, 9, '#c0a0ff', 2, 2); px(ctx, 10, 9, '#c0a0ff', 2, 2); }
        if (id === O.HARVESTER) { px(ctx, 3, 9, '#e0d060', 10, 2); for (let k = 0; k < 4; k++) px(ctx, 3 + k * 3, 11 + r, '#a0a0a8', 1, 3); }
        if (id === O.EXTRACTOR) { px(ctx, 5, 8, '#3a3440', 6, 6); px(ctx, 7, 9 + r, '#c0c0c8', 2, 5 - r); px(ctx, 6, 13, '#e0e0e8', 4, 1); }
        if (id === O.AUTO_SMELTER) { px(ctx, 4, 9, '#1a1010', 8, 5); px(ctx, 5, 11 + r, '#ff8020', 6, 3 - r); px(ctx, 0, 9, '#5a5a62', 2, 3); px(ctx, 14, 9, '#5a5a62', 2, 3); }
      }) };
    case O.RUBBLE:
      return { oy: 0, img: cached(`o:rub:${v}`, 16, 16, (ctx) => {
        for (let i = 0; i < 4; i++) {
          const h = hash2(v, i, 21);
          px(ctx, 2 + (h % 11), 5 + ((h >>> 8) % 9), i % 2 ? '#7a7070' : '#5a5050', 3, 2);
        }
      }) };
    default:
      return { oy: 0, img: cached(`o:def:${id}`, 16, 16, (ctx) => px(ctx, 2, 2, objDef(id).color, 12, 12)) };
  }
}

export function cropSprite(type: 'trigo' | 'baga', stage: number): HTMLCanvasElement {
  return cached(`crop:${type}:${stage}`, 16, 16, (ctx) => {
    if (type === 'trigo') {
      const col = stage >= 3 ? '#e0c050' : stage === 2 ? '#a8c040' : '#6aa040';
      const h = 3 + stage * 3;
      for (let x = 3; x < 14; x += 3) {
        px(ctx, x, 15 - h, col, 1, h);
        if (stage >= 2) px(ctx, x - 1, 15 - h, shade(col, 0.2), 3, 2);
      }
    } else {
      if (stage === 0) {
        px(ctx, 7, 11, '#6aa040', 2, 3);
        return;
      }
      disk(ctx, 8, 11, 2 + stage * 1.3, (_dx, dy) => (dy < 0 ? '#4a9a5a' : '#2a6a3a'));
      if (stage >= 3)
        for (let i = 0; i < 5; i++) {
          const hh = hash2(5, i, 3);
          px(ctx, 4 + (hh % 8), 7 + ((hh >>> 8) % 6), '#80a0ff', 2, 2);
          px(ctx, 4 + (hh % 8), 7 + ((hh >>> 8) % 6), '#c0d0ff');
        }
    }
  });
}

/** Forja (3x2 tiles, desenhada com 10px de sobra em cima) */
export function forgeSprite(active: boolean, frame: number): HTMLCanvasElement {
  return cached(`forge:${active}:${frame}`, 48, 42, (ctx) => {
    const st = active ? '#7a7a8a' : '#5a5a62';
    px(ctx, 2, 10, shade(st, -0.3), 44, 32);
    px(ctx, 3, 11, st, 42, 30);
    for (let y = 14; y < 40; y += 5) {
      px(ctx, 3, y, shade(st, -0.25), 42, 1);
      const off = (y / 5) % 2 ? 6 : 0;
      for (let x = 3 + off; x < 45; x += 12) px(ctx, x, y, shade(st, -0.25), 1, 5);
    }
    // telhado
    px(ctx, 0, 4, active ? '#8a3a2a' : '#5a3a30', 48, 7);
    px(ctx, 4, 0, active ? '#a04a3a' : '#6a4a40', 40, 4);
    // chaminé
    px(ctx, 36, 0, '#4a4a52', 6, 8);
    // boca da forja
    px(ctx, 6, 22, '#1a1010', 16, 14);
    if (active) {
      px(ctx, 8, 28 + frame, '#ff7020', 12, 8 - frame);
      px(ctx, 10, 31, '#ffd040', 8, 4);
    } else px(ctx, 8, 32, '#3a2a20', 12, 4);
    // bigorna
    px(ctx, 28, 28, '#303038', 12, 4);
    px(ctx, 31, 32, '#303038', 6, 4);
    px(ctx, 26, 28, '#404048', 3, 2);
    px(ctx, 28, 28, '#505060', 12, 1);
    // runas
    const rune = active ? '#60e0ff' : '#3a4a50';
    px(ctx, 24, 15, rune, 2, 2);
    px(ctx, 30, 15, rune, 2, 2);
    px(ctx, 36, 15, rune, 2, 2);
  });
}

export function nexusSprite(active: boolean, frame: number): HTMLCanvasElement {
  return cached(`nexus:${active}:${frame}`, 16, 34, (ctx) => {
    px(ctx, 2, 28, '#5a5a6a', 12, 6);
    px(ctx, 3, 27, '#7a7a8a', 10, 2);
    const core = active ? (frame ? '#80f0ff' : '#60d0ff') : '#40506a';
    const dark = active ? '#3080c0' : '#2a3040';
    const oy = active ? frame : 2;
    for (let y = 0; y < 20; y++) {
      const w = y < 10 ? 1 + Math.floor(y / 2) : 1 + Math.floor((20 - y) / 2);
      px(ctx, 8 - w, 4 + y + oy, dark, w * 2, 1);
      px(ctx, 8 - w + 1, 4 + y + oy, core, Math.max(1, w - 1), 1);
    }
    if (active) px(ctx, 7, 8 + oy, '#ffffff', 2, 3);
  });
}

// ---------------- Personagens ----------------
/**
 * Daniel — protagonista. Pixel art baseada na arte original do autor:
 * cabelo castanho bagunçado, capa vermelha com broche dourado, camisa creme,
 * cinto de couro, luvas, calça escura, botas e mochila.
 */
const DANIEL_PAL: Record<string, string> = {
  d: '#3e200c', h: '#6e3c1a', H: '#a0622e',
  s: '#f2c49a', S: '#d49a70', e: '#2a1a10',
  r: '#b23a28', R: '#7a2216', g: '#e8b840',
  c: '#ecdfc0', C: '#c4b08a', l: '#7a4a26',
  b: '#5e3618', B: '#e0b040', p: '#4a2e1c', o: '#2a180c',
  k: '#a87444', K: '#6e4824',
};
const DANIEL_BODY: Record<'down' | 'up' | 'side', string[]> = {
  down: [
    '....dhhhhd....',
    '...dhHhhHhd...',
    '..dhhhHhhHhd..',
    '..dhhhhhhhhd..',
    '..dhshhhhshd..',
    '...hssssssh...',
    '...sesssses...',
    '...Sssssssss..',
    '.....SssS.....',
    '...rrrggrrr...',
    '..rRccCcccRr..',
    '..lrccCcccrl..',
    '..lrbbBBbbrl..',
    '...Rpppppp R..',
  ],
  up: [
    '....dhhhhd....',
    '...dhHhhHhd...',
    '..dhhhHhhHhd..',
    '..dhhhhhhhhd..',
    '..dhhhHhhhhd..',
    '...dhhhhhhd...',
    '...dhhhhhhd...',
    '....dhhhhd....',
    '.....SssS.....',
    '...rrrrrrrr...',
    '..rRkkkkkkRr..',
    '..lrkKkkKkrl..',
    '..lRkkkkkkRl..',
    '...RrrrrrrR...',
  ],
  side: [
    '.....dhhhd....',
    '....dhHhhhd...',
    '...dhhhHhhhd..',
    '..dhhhhhhhhd..',
    '..dhhhhhhsh...',
    '..dhhhhsssss..',
    '...dhhhssess..',
    '...dhhSsssss..',
    '.....SsssS....',
    '...rrrrgcc....',
    '..kRrcccccc...',
    '..kKrcclcc....',
    '..kRbbbBbb....',
    '...Rpppppp....',
  ],
};
const DANIEL_LEGS: Record<'down' | 'up' | 'side', string[][]> = {
  down: [
    ['....pp..pp....', '....pp..pp....', '....oo..oo....'],
    ['....pp..pp....', '....oo..pp....', '........oo....'],
    ['....pp..pp....', '....pp..oo....', '....oo........'],
  ],
  up: [
    ['....pp..pp....', '....pp..pp....', '....oo..oo....'],
    ['....pp..pp....', '....oo..pp....', '........oo....'],
    ['....pp..pp....', '....pp..oo....', '....oo........'],
  ],
  side: [
    ['.....pp.pp....', '.....pp.pp....', '.....oo.ooo...'],
    ['....pp...pp...', '...pp.....pp..', '...oo.....ooo.'],
    ['.....pppp.....', '......pp......', '......ooo.....'],
  ],
};

export type DanielDir = 'down' | 'up' | 'side';

export function playerSprite(frame: number, dir: DanielDir = 'side'): HTMLCanvasElement {
  const key = `daniel:${dir}:${frame}`;
  let c = cache.get(key);
  if (!c) {
    const rows = [...DANIEL_BODY[dir], ...DANIEL_LEGS[dir][frame]].map((r) => r.replace(/ /g, '.'));
    c = fromMap(rows, DANIEL_PAL);
    cache.set(key, c);
  }
  return c;
}

const MOBS: Record<string, { rows: string[][]; pal: Record<string, string> }> = {
  goblin: {
    pal: { g: '#6aa040', G: '#4a7a30', e: '#ffe040', r: '#7a5a3a', d: '#5a4028', k: '#202010' },
    rows: [
      ['g..gggggg..g', 'gg.gggggg.gg', '.ggggegkegg.', '..gggggggg..', '...gGkkGg...', '..rrrrrrrr..', '.g.rrrrrr.g.', '...rrrrrr...', '...dd..dd...', '...gg..gg...'],
      ['g..gggggg..g', 'gg.gggggg.gg', '.ggggegkegg.', '..gggggggg..', '...gGkkGg...', '..rrrrrrrr..', '.g.rrrrrr.g.', '...rrrrrr...', '..dd....dd..', '..gg....gg..'],
    ],
  },
  arqueiro: {
    pal: { g: '#6aa040', G: '#4a7a30', e: '#ffe040', r: '#3a5a3a', h: '#2a4a2a', d: '#5a4028', k: '#202010' },
    rows: [
      ['...hhhhhh...', 'g.hhhhhhhh.g', '.ghggegegg..', '..gggggggg..', '...gGkkGg...', '..rrrrrrrr..', '.g.rrrrrr.g.', '...rrrrrr...', '...dd..dd...', '...gg..gg...'],
      ['...hhhhhh...', 'g.hhhhhhhh.g', '.ghggegegg..', '..gggggggg..', '...gGkkGg...', '..rrrrrrrr..', '.g.rrrrrr.g.', '...rrrrrr...', '..dd....dd..', '..gg....gg..'],
    ],
  },
  aranha: {
    pal: { k: '#2a2030', K: '#5a4a6a', e: '#ff3030', l: '#1a1520' },
    rows: [
      ['l..l..KK..l..l', '.l..lKKKKl..l.', '..llKkkkkKll..', 'lllKkkkkkkKlll', '..lkkekkekkl..', '.l.lkkkkkkl.l.', 'l..l.kkkk.l..l', '......kk......'],
      ['.l..l.KK.l..l.', 'l..l.KKKKl..l..', '..llKkkkkKll..', 'lllKkkkkkkKlll', '..lkkekkekkl..', 'l..lkkkkkkl..l', '.l.l.kkkk.l.l.', '......kk......'],
    ],
  },
  javaporco: {
    pal: { b: '#3a5aa8', B: '#22366a', l: '#7aa0e0', e: '#ffd040', t: '#f4ead0', n: '#6a4a5a', N: '#3a2a34', k: '#1a1420' },
    rows: [
      ['.........ll.....', '......lllbbl....', '...llbbbbbbbbb..', '..lbbbbbbbbbbeb.', '.BbbbbbbbbbbbbnN', '.BBbbbbbbbbbbtt.', '..BBBBBBBBBBB...', '..kk.kk...kk.kk.', '..kk.kk...kk.kk.'],
      ['.........ll.....', '......lllbbl....', '...llbbbbbbbbb..', '..lbbbbbbbbbbeb.', '.BbbbbbbbbbbbbnN', '.BBbbbbbbbbbbtt.', '..BBBBBBBBBBB...', '.kk..kk..kk..kk.', 'kk....kk.kk...kk'],
    ],
  },
  ovelhaca: {
    pal: { f: '#f2e6c8', F: '#d4c4a0', m: '#b08a5a', h: '#5a4030', s: '#ecd0b8', p: '#e89090', e: '#2a2020', l: '#4a3a30' },
    rows: [
      ['..ffff........', '.ffmfff..hh...', 'fffffffffhsh..', 'ffmffffffssse.', 'fffffmffffspp.', '.FfffffffFF...', '..FFFFFFFF....', '..l.l...l.l...', '..l.l...l.l...'],
      ['..ffff........', '.ffmfff..hh...', 'fffffffffhsh..', 'ffmffffffssse.', 'fffffmffffspp.', '.FfffffffFF...', '..FFFFFFFF....', '.l..l..l..l...', '.l..l..l..l...'],
    ],
  },
  escaravelho: {
    pal: { c: '#c07a3a', C: '#7a4a20', h: '#f0b070', l: '#3a2a1a', e: '#ff6030' },
    rows: [
      ['....CeeC....', '..lCchhcCl..', '.lCcchhccCl.', '..CccccccC..', '.lCccCCccCl.', '..CccCCccC..', '...CCCCCC...', '..l..ll..l..'],
      ['....CeeC....', '.l.CchhcC.l.', '..lcchhccl..', '.lCccccccCl.', '..CccCCccC..', '.lCccCCccCl.', '...CCCCCC...', '...l.ll.l...'],
    ],
  },
};

MOBS.hobgoblin = {
  pal: { o: '#c06a3a', O: '#8a4424', e: '#ffe040', k: '#201010', a: '#5a5a66', A: '#3a3a44', l: '#8a8a98', b: '#5a3a20', t: '#e8e0c8' },
  rows: [
    ['..o..oooo..o..', '..oo.oooo.oo..', '...ooeokeoo...', '...oooooooo...', '...oOtkktOo...', '..aaallllaaa..', '.oaAaaaaaaAao.', '.o.aAaaaaAa.o.', '...bbbbbbbb...', '...aaa..aaa...', '...AA....AA...', '..bbb....bbb..'],
    ['..o..oooo..o..', '..oo.oooo.oo..', '...ooeokeoo...', '...oooooooo...', '...oOtkktOo...', '..aaallllaaa..', '.oaAaaaaaaAao.', '.o.aAaaaaAa.o.', '...bbbbbbbb...', '..aaa....aaa..', '..AA......AA..', '.bbb......bbb.'],
  ],
};
MOBS.cocatriz = {
  pal: { c: '#d03828', w: '#f0e6cc', W: '#c8b890', b: '#8a5a30', B: '#5e3a1c', y: '#e0a030', e: '#202020', t: '#6a8a5a', T: '#4a6a3a' },
  rows: [
    ['.......cc...', '......cwwc..', '......wwew..', '.....Wwwwyy.', 'tT..wwwwww..', 'T.Twbbbwww..', 'T..bbBbwww..', '.TTWbbbWW...', '.....y..y...', '....yy.yy...'],
    ['.......cc...', '......cwwc..', '......wwew..', '.....Wwwwyy.', 'tT..wwwwww..', 'T.Twbbbwww..', 'T..bbBbwww..', '.TTWbbbWW...', '....y...y...', '...yy..yy...'],
  ],
};
MOBS.golem = {
  pal: { s: '#8a8478', S: '#5a5650', l: '#b0aa98', e: '#ffb040', m: '#5a7a4a' },
  rows: [
    ['...ssssss...', '..slsssssS..', '..sseSSesS..', 'ss.ssssss.ss', 'sls.lsssS.sS', 'sls.ssmsS.sS', 'SS..ssssS..S', '....SSSS....', '...ss..ss...', '...SS..SS...'],
    ['...ssssss...', '..slsssssS..', '..sseSSesS..', '.ss.ssss.ss.', 'sls.lsssS.sS', 'sls.ssmsS.sS', 'SS..ssssS.SS', '....SSSS....', '..ss....ss..', '..SS....SS..'],
  ],
};
MOBS.guardiao = {
  pal: { s: '#6a6a7a', S: '#3a3a4a', l: '#9a9aac', c: '#60e0ff', C: '#2080c0', g: '#d0a050', e: '#ffffff' },
  rows: [
    ['....gssssg....', '...slsssssS...', '...ssceecsS...', '...sSSccSSS...', '.ss.ssssss.ss.', 'slsslsCCsSSssS', 'sls.ssccsS.ssS', 'SSs.ssCCsS.sSS', '....sSSSSS....', '...ssS..sSS...', '...SSS..SSS...'],
    ['....gssssg....', '...slsssssS...', '...ssceecsS...', '...sSSccSSS...', 'ss..ssssss..ss', 'slsslsCCsSSssS', 'sls.ssccsS.ssS', 'SS..ssCCsS..SS', '....sSSSSS....', '..ssS....sSS..', '..SSS....SSS..'],
  ],
};
MOBS.salamandra = {
  pal: { r: '#e05020', R: '#9a3010', y: '#ffc040', e: '#202020', s: '#ff9040' },
  rows: [
    ['..............', '.........rrr..', '..r....rrrery.', '.rRrrrrrrrrrr.', 'rr.RrsrsrsrR..', 'r...RrrrrrR...', '....R.R..R.R..', '...RR.RR.RR.RR'],
    ['..............', '.........rrr..', 'r......rrrery.', '.rRrrrrrrrrrr.', '.r.RrsrsrsrR..', '....RrrrrrR...', '...R.R..R.R...', '..RR.RR.RR.RR.'],
  ],
};
MOBS.esqueleto = {
  pal: { b: '#e8e0d0', B: '#a8a090', e: '#ff5050', k: '#202020' },
  rows: [
    ['...bbbbbb...', '..bbkbbkbb..', '..bbebbebb..', '...bbkkbb...', '....bBBb....', '..b.bbbb.b..', '.b..BbbB..b.', '....bBBb....', '...bb..bb...', '...BB..BB...'],
    ['...bbbbbb...', '..bbkbbkbb..', '..bbebbebb..', '...bbkkbb...', '....bBBb....', '.b..bbbb..b.', '..b.BbbB.b..', '....bBBb....', '..bb....bb..', '..BB....BB..'],
  ],
};
MOBS.matriarca = {
  pal: { k: '#2a1a38', K: '#6a4a8a', p: '#c080ff', e: '#ff3060', l: '#1a1020', w: '#e0e0f0' },
  rows: [
    ['l...l...KK...l...l', '.l...l.KKKK.l...l.', '..l..lKkkkkKl..l..', '...llKkpkkpkKll...', 'llllKkkkkkkkkKllll', '...lKkekkkkekKl...', '..l.lKkkkkkkKl.l..', '.l..l.KkwwkK.l..l.', 'l...l..KkkK..l...l', '.......Kk.K.......'],
    ['.l...l..KK..l...l.', 'l...l..KKKK..l...l', '..l..lKkkkkKl..l..', '...llKkpkkpkKll...', 'llllKkkkkkkkkKllll', '...lKkekkkkekKl...', '.l..lKkkkkkkKl..l.', 'l...l.KkwwkK.l...l', '.l..l..KkkK..l..l.', '.......K.kK.......'],
  ],
};
MOBS.tita = {
  pal: { s: '#6a5a4a', S: '#3a3028', l: '#9a8a70', o: '#ff9040', O: '#ffd080', m: '#4a6a5a' },
  rows: [
    ['....llllll....', '...lssssssS...', '..lsoOssOosS..', '..ssssssssSS..', 'll.sSSooSSS.ll', 'lsslssooss.Sss', 'lss.ssssssS.sS', 'SSs.smssmsS.SS', '....sSSSSS....', '...SsS..SsS...', '..SSSS..SSSS..'],
    ['....llllll....', '...lssssssS...', '..lsoOssOosS..', '..ssssssssSS..', '.ll.sSooSS.ll.', 'lsslssooss.Sss', 'lss.ssssssS.sS', 'SS..smssmsS..S', '....sSSSSS....', '..SsS....SsS..', '.SSSS....SSSS.'],
  ],
};
MOBS.javaporco_corrompido = {
  pal: { b: '#5a3a7a', B: '#2e1a48', l: '#c060f0', e: '#ff40ff', t: '#e0d0f0', n: '#4a2a4a', N: '#2a1428', k: '#140a1a' },
  rows: MOBS.javaporco.rows,
};
MOBS.espectro = {
  pal: { s: '#c0c8f0', S: '#8088c0', e: '#202040', g: '#e0e8ff' },
  rows: [
    ['...ssssss...', '..sgssssss..', '.sseesseess.', '.sssssssss..', '.ssssssssss.', 'sSsssssssSs.', 'sS.ssssss.Ss', '..SsSsSsS...', '..S.S.S.S...'],
    ['...ssssss...', '..sgssssss..', '.sseesseess.', '.sssssssss..', '.ssssssssss.', '.SsssssssSs.', 'Ss.ssssss.sS', '...SsSsSsS..', '...S.S.S.S..'],
  ],
};
MOBS.foco = {
  pal: { c: '#b040d0', C: '#5a1a70', w: '#ffc0ff', k: '#2a0a38' },
  rows: [
    ['....c....', '...cwc...', '..cccCc..', '.ccwcCCc.', 'kccccCCck', '.kCccCCk.', '.kkCCCkk.', 'kkkkkkkkk'],
    ['....w....', '...cwc...', '..cwcCc..', '.ccccCCc.', 'kccccCCck', '.kCccCCk.', '.kkCCCkk.', 'kkkkkkkkk'],
  ],
};
MOBS.cavaleiro = {
  pal: { a: '#8a90a8', A: '#4a5068', l: '#c0c8e0', e: '#ff4060', r: '#6a2030', g: '#c0a050', s: '#a0a8c0' },
  rows: [
    ['....aaaa....', '...alaaaA...', '...aeAAea...', '....aaaa..s.', '..rraaaarrs.', '.aAaalaaaAs.', 'g.AaaaaaA.s.', 'g..aAaaA....', '...aa..aa...', '...AA..AA...'],
    ['....aaaa....', '...alaaaA...', '...aeAAea...', '....aaaa...s', '..rraaaarr.s', '.aAaalaaaA.s', 'g.AaaaaaA...', 'g..aAaaA....', '..aa....aa..', '..AA....AA..'],
  ],
};
MOBS.soberano = {
  pal: { r: '#2a1038', R: '#4a1a60', c: '#ffd040', e: '#ff40ff', s: '#d0a0ff', k: '#100818', v: '#9040ff' },
  rows: [
    ['.....c.c.c....', '....ccccccc...', '....rRRRRRr...', '...rRkeRkeRr..', '...rRRRRRRRr..', '..vrRRsRRRRrv.', '.v.rRRsRRRRr.v', 'v..rRRRRRRRr..', '...rRRRRRRRr..', '..rRRRRRRRRRr.', '.rRRRRRRRRRRRr'],
    ['.....c.c.c....', '....ccccccc...', '....rRRRRRr...', '...rRkeRkeRr..', '...rRRRRRRRr..', '.v.rRRsRRRRr.v', 'v..rRRsRRRRr..', '.v.rRRRRRRRr.v', '...rRRRRRRRr..', '..rRRRRRRRRRr.', 'rRRRRRRRRRRRRr'],
  ],
};
MOBS.nucleo = {
  pal: { c: '#60e0ff', C: '#2080c0', w: '#ffffff' },
  rows: [
    ['....c....', '...cwc...', '..ccwcc..', '.cccccCC.', 'ccccccCCC', '.CcccCCC.', '..CCcCC..', '...CCC...', '....C....'],
    ['....C....', '...cwC...', '..cwccC..', '.cccccCC.', 'ccccccCCC', '.cccCCCC.', '..CCcCC..', '...CCC...', '....C....'],
  ],
};

export function mobSprite(kind: string, frame: number): HTMLCanvasElement {
  const key = `mob:${kind}:${frame}`;
  let c = cache.get(key);
  if (!c) {
    const m = MOBS[kind];
    c = fromMap(m.rows[frame % m.rows.length], m.pal);
    cache.set(key, c);
  }
  return c;
}

export function bagSprite(): HTMLCanvasElement {
  return cached('bag', 12, 12, (ctx) => {
    disk(ctx, 6, 7.5, 4.5, (dx, dy) => (dx + dy < -2 ? '#c09060' : '#8a6038'));
    px(ctx, 4, 1, '#8a6038', 4, 2);
    px(ctx, 5, 3, '#5a3a20', 2, 1);
    px(ctx, 5, 6, '#ff6060', 2, 2);
  });
}

// ---------------- Ícones de itens ----------------
export function itemIcon(id: string): HTMLCanvasElement {
  return cached(`icon:${id}`, 16, 16, (ctx) => {
    const d = item(id);
    const c = d.color;
    const mat = d.gear ? MATERIALS[d.gear.material] : null;
    const handle = '#7a4a24';
    const line = (x0: number, y0: number, x1: number, y1: number, col: string, w = 1) => {
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
      for (let i = 0; i <= n; i++) px(ctx, Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), col, w, w);
    };
    switch (d.icon) {
      case 'sword':
        line(3, 12, 12, 3, mat!.color, 2);
        line(4, 12, 12, 4, shade(mat!.color, 0.35));
        line(2, 10, 6, 14, '#5a4030');
        px(ctx, 1, 13, handle, 3, 2);
        break;
      case 'spear':
        line(1, 15, 11, 5, handle);
        line(2, 15, 12, 5, shade(handle, 0.2));
        px(ctx, 11, 2, mat!.color, 3, 3);
        px(ctx, 13, 1, shade(mat!.color, 0.3), 2, 2);
        px(ctx, 10, 4, mat!.color, 2, 2);
        break;
      case 'armor':
        px(ctx, 3, 3, shade(c, -0.35), 10, 11);
        px(ctx, 4, 3, c, 8, 10);
        px(ctx, 1, 4, c, 3, 5);
        px(ctx, 12, 4, c, 3, 5);
        px(ctx, 6, 2, '#1a1410', 4, 2);
        px(ctx, 4, 4, shade(c, 0.35), 8, 2);
        px(ctx, 7, 6, shade(c, -0.25), 2, 7);
        break;
      case 'boots':
        px(ctx, 3, 3, c, 4, 9);
        px(ctx, 9, 3, c, 4, 9);
        px(ctx, 1, 11, shade(c, -0.2), 6, 3);
        px(ctx, 7, 11, shade(c, -0.2), 6, 3);
        px(ctx, 3, 3, shade(c, 0.3), 4, 2);
        px(ctx, 9, 3, shade(c, 0.3), 4, 2);
        px(ctx, 11, 1, '#f0f0e0', 3, 2);
        break;
      case 'amulet':
        for (let i = 0; i < 10; i++) {
          const a = Math.PI * 1.1 + (i / 9) * Math.PI * 0.8;
          px(ctx, Math.round(8 + Math.cos(a) * 6), Math.round(8 + Math.sin(a) * 6), '#c8a050');
        }
        disk(ctx, 8, 11, 3.5, (dx, dy) => (Math.hypot(dx, dy) < 1.5 ? '#ffffff' : c));
        break;
      case 'lantern':
        px(ctx, 6, 1, '#6a6a70', 4, 2);
        px(ctx, 4, 3, '#8a7a5a', 8, 2);
        px(ctx, 5, 5, c, 6, 7);
        px(ctx, 6, 6, '#ffffff', 2, 3);
        px(ctx, 4, 12, '#8a7a5a', 8, 2);
        break;
      case 'ring':
        disk(ctx, 8, 9, 5, (dx, dy) => (Math.hypot(dx, dy) < 3 ? null : dx + dy < -2 ? shade(c, 0.4) : c));
        px(ctx, 6, 2, '#ff5050', 2, 3);
        px(ctx, 9, 2, '#5070ff', 2, 3);
        break;
      case 'bone':
        line(3, 12, 12, 3, c, 2);
        disk(ctx, 3, 13, 2, () => c);
        disk(ctx, 2, 11, 1.6, () => c);
        disk(ctx, 13, 3, 2, () => c);
        disk(ctx, 12, 1.6, 1.6, () => c);
        break;
      case 'milk':
        px(ctx, 4, 3, '#c8d0d8', 8, 2);
        px(ctx, 3, 5, '#e8eef4', 10, 10);
        px(ctx, 4, 6, '#ffffff', 8, 6);
        px(ctx, 3, 9, '#8ab0d0', 10, 1);
        break;
      case 'fang':
        line(5, 2, 4, 8, c, 2);
        line(4, 8, 7, 13, c, 2);
        line(7, 13, 11, 14, shade(c, -0.25), 2);
        px(ctx, 5, 3, '#ffffff', 1, 3);
        break;
      case 'feather':
        line(3, 14, 12, 2, '#5a3a20');
        for (let i = 0; i < 8; i++) {
          line(4 + i, 12 - i * 1.3, 7 + i, 13 - i * 1.3, i % 3 === 0 ? shade(c, 0.35) : c);
          line(4 + i, 12 - i * 1.3, 3 + i, 9 - i * 1.3, shade(c, -0.2));
        }
        break;
      case 'egg':
        disk(ctx, 8, 9, 5, (dx, dy) => (dx + dy < -2 ? '#ffffff' : c));
        px(ctx, 6, 8, '#a08060');
        px(ctx, 10, 11, '#a08060');
        break;
      case 'gear':
        disk(ctx, 8, 8, 6, (dx, dy) => {
          const r = Math.hypot(dx, dy);
          const a = Math.atan2(dy, dx);
          if (r < 2) return null;
          if (r > 4.6 && Math.cos(a * 8) < 0) return null;
          return dx + dy < -2 ? shade(c, 0.3) : c;
        });
        px(ctx, 7, 7, '#80e0ff', 2, 2);
        break;
      case 'seal':
        disk(ctx, 8, 8, 7, (dx, dy) => (Math.hypot(dx, dy) > 5.8 ? '#4a6a8a' : dx + dy < -3 ? '#b0e8ff' : c));
        px(ctx, 7, 3, '#ffffff', 2, 10);
        px(ctx, 3, 7, '#ffffff', 10, 2);
        px(ctx, 6, 6, '#1a3050', 4, 4);
        break;
      case 'rapier':
        line(3, 13, 14, 2, shade(mat!.color, 0.35));
        line(4, 13, 14, 3, mat!.color);
        for (let i = 0; i < 6; i++) {
          const a = Math.PI * 0.6 + (i / 5) * Math.PI;
          px(ctx, Math.round(4 + Math.cos(a) * 3), Math.round(12 + Math.sin(a) * 3), '#e0c060');
        }
        px(ctx, 1, 13, handle, 3, 2);
        break;
      case 'chakram':
        disk(ctx, 8, 8, 7, (dx, dy) => {
          const r = Math.hypot(dx, dy);
          if (r < 2.5) return null;
          if (r < 4) return shade(mat!.color, -0.35);
          return dx + dy < -2 ? shade(mat!.color, 0.4) : mat!.color;
        });
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2 + 0.4;
          px(ctx, Math.round(8 + Math.cos(a) * 7), Math.round(8 + Math.sin(a) * 7), '#ffffff');
        }
        break;
      case 'flail':
        line(1, 15, 5, 11, handle, 2);
        for (let i = 0; i < 4; i++) px(ctx, 6 + i, 10 - i, '#9a9aa2');
        disk(ctx, 11.5, 5, 3.5, (dx, dy) => (dx + dy < -1 ? shade(mat!.color, 0.35) : mat!.color));
        px(ctx, 11, 0, '#e0e0e8');
        px(ctx, 15, 5, '#e0e0e8');
        px(ctx, 7, 4, '#e0e0e8');
        px(ctx, 11, 9, '#e0e0e8');
        break;
      case 'bow':
        for (let i = 0; i < 14; i++) {
          const a = -1.2 + (i / 13) * 2.4;
          px(ctx, Math.round(4 + Math.cos(a) * 7), Math.round(8 + Math.sin(a) * 7), mat!.color, 2, 1);
        }
        line(4, 2, 4, 14, '#f0f0e0');
        break;
      case 'pickaxe':
        line(3, 14, 11, 6, handle, 2);
        for (let i = 0; i < 12; i++) {
          const a = Math.PI * 1.1 + (i / 11) * Math.PI * 0.8;
          px(ctx, Math.round(10 + Math.cos(a) * 6), Math.round(10 + Math.sin(a) * 6), mat!.color, 2, 2);
        }
        break;
      case 'axe':
        line(4, 14, 11, 3, handle, 2);
        px(ctx, 9, 2, mat!.color, 5, 6);
        px(ctx, 13, 3, shade(mat!.color, 0.3), 2, 4);
        break;
      case 'hoe':
        line(3, 14, 12, 4, handle, 2);
        px(ctx, 10, 2, '#a0a0a8', 5, 3);
        break;
      case 'can':
        px(ctx, 3, 6, c, 9, 8);
        px(ctx, 3, 6, shade(c, 0.3), 9, 2);
        line(11, 8, 15, 4, c);
        px(ctx, 5, 3, shade(c, -0.3), 5, 1);
        break;
      case 'log':
        px(ctx, 2, 5, c, 12, 7);
        px(ctx, 2, 5, shade(c, 0.2), 12, 2);
        disk(ctx, 13, 8.5, 3.5, (dx, dy) => (dx * dx + dy * dy < 2 ? '#d8b080' : '#c09060'));
        break;
      case 'stone':
        disk(ctx, 8, 9, 5.5, (dx, dy) => (dx + dy < -2 ? shade(c, 0.25) : dx + dy > 3 ? shade(c, -0.3) : c));
        break;
      case 'ore':
        disk(ctx, 8, 9, 5.5, (dx, dy) => (dx + dy < -2 ? '#8a8a90' : '#5a5a62'));
        speckles(ctx, c, hash2(7, id.length, 1), 3);
        break;
      case 'ingot':
        px(ctx, 2, 7, shade(c, -0.3), 12, 6);
        px(ctx, 4, 5, c, 8, 6);
        px(ctx, 4, 5, shade(c, 0.4), 8, 2);
        break;
      case 'fiber':
        for (let i = 0; i < 5; i++) line(4 + i, 2, 6 + i * 1, 14, i % 2 ? c : shade(c, -0.2));
        break;
      case 'hide':
        px(ctx, 3, 3, c, 10, 10);
        px(ctx, 1, 5, c, 14, 6);
        px(ctx, 4, 4, shade(c, 0.2), 8, 2);
        break;
      case 'meat':
        disk(ctx, 9, 8, 5, (dx) => (dx < -2 ? shade(c, 0.2) : c));
        px(ctx, 2, 11, '#f0e8d8', 4, 2);
        break;
      case 'wheat':
        for (let i = 0; i < 3; i++) {
          line(5 + i * 3, 15, 6 + i * 2, 4, '#a08030');
          px(ctx, 5 + i * 2, 2, c, 2, 5);
        }
        break;
      case 'berry':
        disk(ctx, 6, 9, 3.5, () => c);
        disk(ctx, 10.5, 10, 3.5, () => shade(c, -0.15));
        px(ctx, 5, 7, '#ffffff');
        px(ctx, 8, 3, '#4a8a3a', 2, 4);
        break;
      case 'bread':
        disk(ctx, 8, 9, 5.5, (_dx, dy) => (dy < -1 ? shade(c, 0.2) : c));
        line(5, 7, 7, 9, shade(c, -0.3));
        line(8, 6, 10, 8, shade(c, -0.3));
        break;
      case 'pie':
        px(ctx, 2, 8, '#d8a050', 12, 5);
        px(ctx, 3, 6, c, 10, 3);
        px(ctx, 2, 12, '#a07030', 12, 1);
        break;
      case 'seed':
        for (let i = 0; i < 4; i++) {
          const h = hash2(id.length, i, 4);
          px(ctx, 4 + (h % 8), 5 + ((h >>> 8) % 7), c, 2, 3);
        }
        px(ctx, 3, 2, '#c8b080', 10, 2);
        break;
      case 'gem':
        for (let y = 0; y < 12; y++) {
          const w = y < 4 ? 2 + y : 2 + Math.max(0, 11 - y) / 1.5;
          px(ctx, Math.round(8 - w), 2 + y, y < 4 ? shade(c, 0.4) : c, Math.round(w * 2), 1);
        }
        px(ctx, 6, 4, '#ffffff', 2, 2);
        break;
      case 'dust':
        for (let i = 0; i < 9; i++) {
          const h = hash2(3, i, 4);
          px(ctx, 3 + (h % 10), 4 + ((h >>> 8) % 9), i % 3 ? c : '#ffffff');
        }
        break;
      case 'arrow':
        line(2, 14, 12, 4, '#c0a070');
        px(ctx, 11, 2, '#a0a0a8', 3, 3);
        px(ctx, 1, 12, '#f0f0f0', 2, 3);
        px(ctx, 3, 14, '#f0f0f0', 2, 2);
        break;
      case 'essence':
        disk(ctx, 8, 8, 6, (dx, dy) => {
          const r = Math.hypot(dx, dy);
          return r < 2 ? '#ffffff' : r < 4 ? c : shade(c, -0.4);
        });
        break;
      case 'tile': {
        if (d.place !== undefined) {
          const s = objSprite(d.place, 0, 0).img;
          ctx.drawImage(s, 0, 0, s.width, s.height, s.height > 16 ? 2 : 0, 0, s.height > 16 ? 12 * (s.width / s.height) * 1.9 : 16, 16);
        } else if (d.placeGround !== undefined) ctx.drawImage(groundSprite(d.placeGround, 0), 1, 1, 14, 14);
        break;
      }
      default:
        px(ctx, 3, 3, c, 10, 10);
    }
  });
}

const urlCache = new Map<string, string>();
export function itemIconUrl(id: string): string {
  let u = urlCache.get(id);
  if (!u) {
    u = itemIcon(id).toDataURL();
    urlCache.set(id, u);
  }
  return u;
}
