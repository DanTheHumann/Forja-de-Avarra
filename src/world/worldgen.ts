import { makeNoise2D, fbm } from '../engine/noise';
import { hash2, hash01 } from '../engine/rng';
import { G, O } from '../content/tiles';
import type { Biome } from '../content/creatures';

export const CHUNK = 32;
export const SURFACE = 0;
export const CAVE = 1;
export const DEEP = 2;

export const FORGE_ORIGIN = { x: -3, y: -3 }; // forja ocupa 3x2
export const NEXUS_POS = { x: 1, y: -3 };
export const SPAWN = { x: 0.5, y: 0.5 };
/** Entrada de caverna e ruína garantidas perto do início */
export const GUARANTEED_ENTRANCE = { x: 21, y: 9 };
export const GUARANTEED_RUIN = { x: -32, y: -24 };
/** Fenda garantida para as Cavernas Intermediárias, ligada à primeira caverna por uma passagem antiga */
export const GUARANTEED_DESCENT = { x: 34, y: 22 };
export const ABYSS = 3;
/** Ato III: fenda garantida das Cavernas Intermediárias para as Cavernas Profundas */
export const GUARANTEED_ABYSS = { x: 34, y: 50 };
/** Ninho da Matriarca das Teias (Cavernas Intermediárias) */
export const NEST = { x: 58, y: 36 };
/** Arena do Titã (Cavernas Profundas) e a primeira Ruína Enterrada no caminho */
export const TITAN_ARENA = { x: 34, y: 86 };
export const ARENA_R = 11;
/** Ato IV: bosque de cristal garantido, fortaleza do Cavaleiro e focos de corrupção garantidos */
export const GUARANTEED_CRYSTAL = { x: 96, y: -48 };
export const CORRUPTION_Y = 150;
export const GUARANTEED_KEEP = { x: 0, y: 212 };
export const KEEP_R = 8;
/** Ato V: altares das Provações e o Santuário de Avarra */
export const ALTAR_CRYSTAL = { x: 96, y: -55 };
export const ALTAR_ABYSS = { x: 34, y: 92 };
export const ALTAR_CORRUPT = { x: -70, y: 200 };
export const SANCTUARY = { x: 0, y: 330 };
export const SANCT_R = 13;
/** um por chunk: o gerador posiciona no máximo um foco por chunk */
export const GUARANTEED_FOCI = [
  { x: -26, y: 182 },
  { x: 6, y: 178 },
  { x: 40, y: 184 },
];
export const GUARANTEED_BURIED = { x: 34, y: 64 };
const BURIED_W = 6;
const BURIED_H = 4;

const RUIN_R = 4; // ruína 9x9
export const CAMP_R = 5; // acampamento goblin 11x11

export interface ChunkData {
  ground: Uint8Array;
  obj: Uint8Array;
}

export class WorldGen {
  readonly seed: number;
  private elev: (x: number, y: number) => number;
  private forest: (x: number, y: number) => number;
  private river: (x: number, y: number) => number;
  private rock: (x: number, y: number) => number;
  private caveA: (x: number, y: number) => number;
  private caveB: (x: number, y: number) => number;
  private oreN: (x: number, y: number) => number;
  private entranceCache = new Map<string, { x: number; y: number } | null>();
  private ruinCache = new Map<string, { x: number; y: number } | null>();
  private caveChestCache = new Map<string, { x: number; y: number } | null>();
  private descentCache = new Map<string, { x: number; y: number } | null>();
  private deepA: (x: number, y: number) => number;
  private deepB: (x: number, y: number) => number;
  private abyssA: (x: number, y: number) => number;
  private abyssB: (x: number, y: number) => number;
  private lavaN: (x: number, y: number) => number;
  private crystalN!: (x: number, y: number) => number;
  private corruptN!: (x: number, y: number) => number;
  private focusCache = new Map<string, { x: number; y: number } | null>();
  private abyssDescentCache = new Map<string, { x: number; y: number } | null>();
  private buriedCache = new Map<string, { x: number; y: number } | null>();
  private campCache = new Map<string, { x: number; y: number; size: 0 | 1 | 2 } | null>();

  constructor(seed: number) {
    this.seed = seed >>> 0;
    this.elev = makeNoise2D(seed ^ 0x1111);
    this.forest = makeNoise2D(seed ^ 0x2222);
    this.river = makeNoise2D(seed ^ 0x3333);
    this.rock = makeNoise2D(seed ^ 0x4444);
    this.caveA = makeNoise2D(seed ^ 0x5555);
    this.caveB = makeNoise2D(seed ^ 0x6666);
    this.oreN = makeNoise2D(seed ^ 0x7777);
    this.deepA = makeNoise2D(seed ^ 0x8888);
    this.deepB = makeNoise2D(seed ^ 0x9999);
    this.abyssA = makeNoise2D(seed ^ 0xaaaa);
    this.abyssB = makeNoise2D(seed ^ 0xbbbb);
    this.lavaN = makeNoise2D(seed ^ 0xcccc);
    this.crystalN = makeNoise2D(seed ^ 0xdddd);
    this.corruptN = makeNoise2D(seed ^ 0xeeee);
  }

  private clearZoneDist(x: number, y: number): number {
    const d0 = Math.hypot(x, y) - 14;
    const d1 = Math.hypot(x - GUARANTEED_ENTRANCE.x, y - GUARANTEED_ENTRANCE.y) - 4;
    const d2 = Math.hypot(x - GUARANTEED_RUIN.x, y - GUARANTEED_RUIN.y) - 7;
    return Math.min(d0, d1, d2);
  }

  isWaterBase(x: number, y: number): boolean {
    if (this.clearZoneDist(x, y) < 0) return false;
    const e = fbm(this.elev, x / 90, y / 90, 3);
    if (e < -0.4) return true;
    const rv = Math.abs(fbm(this.river, x / 170, y / 170 + 50, 2));
    return rv < 0.022;
  }

  biomeAt(x: number, y: number): Biome {
    if (this.corruptedAt(x, y)) return 'corrupted';
    if (this.crystalAt(x, y)) return 'crystal';
    return fbm(this.forest, x / 140 + 100, y / 140, 2) > 0.1 ? 'forest' : 'plains';
  }

  /** Terras Corrompidas: tudo ao sul de uma fronteira irregular (o colapso veio do sul). */
  corruptedAt(x: number, y: number): boolean {
    return y > CORRUPTION_Y + fbm(this.corruptN, x / 60, 0.5, 2) * 22;
  }

  crystalAt(x: number, y: number): boolean {
    if (Math.hypot(x - GUARANTEED_CRYSTAL.x, y - GUARANTEED_CRYSTAL.y) < 16) return true;
    return Math.hypot(x, y) > 110 && fbm(this.crystalN, x / 70, y / 70, 2) > 0.34;
  }

  /** Focos de Corrupção (viram criaturas estáticas no jogo). */
  focusFor(cx: number, cy: number): { x: number; y: number } | null {
    const key = `${cx},${cy}`;
    const c = this.focusCache.get(key);
    if (c !== undefined) return c;
    let res: { x: number; y: number } | null = null;
    const g = GUARANTEED_FOCI.find((f) => Math.floor(f.x / CHUNK) === cx && Math.floor(f.y / CHUNK) === cy);
    if (g) res = { ...g };
    else if (hash01(this.seed ^ 0xf0c, cx, cy) < 0.4) {
      const h = hash2(this.seed ^ 0xf0d, cx, cy);
      const x = cx * CHUNK + 6 + (h % (CHUNK - 12));
      const y = cy * CHUNK + 6 + ((h >>> 8) % (CHUNK - 12));
      if (this.corruptedAt(x, y) && y > CORRUPTION_Y + 30 && Math.hypot(x - GUARANTEED_KEEP.x, y - GUARANTEED_KEEP.y) > KEEP_R + 8 && Math.hypot(x - SANCTUARY.x, y - SANCTUARY.y) > SANCT_R + 12 && Math.hypot(x - ALTAR_CORRUPT.x, y - ALTAR_CORRUPT.y) > 10) res = { x, y };
    }
    this.focusCache.set(key, res);
    return res;
  }

  private nearFocus(x: number, y: number, r: number) {
    const cx = Math.floor(x / CHUNK);
    const cy = Math.floor(y / CHUNK);
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const f = this.focusFor(cx + dx, cy + dy);
        if (f && Math.hypot(x - f.x, y - f.y) <= r) return f;
      }
    return null;
  }

  /** Santuário de Avarra: arena circular murada com portão selado ao norte. */
  sanctuaryTile(x: number, y: number): { ground: number; obj: number } | null {
    const d = Math.hypot(x - SANCTUARY.x, y - SANCTUARY.y);
    if (d > SANCT_R + 7) return null;
    if (d > SANCT_R + 1.5) return { ground: G.CORRUPT_GROUND, obj: O.NONE };
    if (d > SANCT_R) {
      if (Math.abs(x - SANCTUARY.x) <= 1 && y < SANCTUARY.y) return { ground: G.SANCT_FLOOR, obj: O.SANCT_GATE };
      return { ground: G.SANCT_FLOOR, obj: O.SANCT_WALL };
    }
    const a = Math.atan2(y - SANCTUARY.y, x - SANCTUARY.x);
    if (Math.abs(d - 9) < 0.6 && Math.abs(Math.sin(a * 3)) < 0.15) return { ground: G.SANCT_FLOOR, obj: O.PILLAR };
    if (x === SANCTUARY.x && y === SANCTUARY.y + SANCT_R - 2) return { ground: G.SANCT_FLOOR, obj: O.INSCRIPTION };
    return { ground: G.SANCT_FLOOR, obj: O.NONE };
  }

  private altarPlatform(x: number, y: number, a: { x: number; y: number }): { ground: number; obj: number } | null {
    const d = Math.hypot(x - a.x, y - a.y);
    if (d > 3.5) return null;
    if (x === a.x && y === a.y) return { ground: G.SANCT_FLOOR, obj: O.ALTAR };
    return { ground: d < 2.5 ? G.SANCT_FLOOR : G.STONE_FLOOR, obj: O.NONE };
  }

  private keepTile(x: number, y: number): { ground: number; obj: number } | null {
    const lx = x - GUARANTEED_KEEP.x;
    const ly = y - GUARANTEED_KEEP.y;
    if (Math.abs(lx) > KEEP_R + 2 || Math.abs(ly) > KEEP_R + 2) return null;
    if (Math.abs(lx) > KEEP_R || Math.abs(ly) > KEEP_R) return { ground: G.CORRUPT_GROUND, obj: O.NONE };
    const edge = Math.abs(lx) === KEEP_R || Math.abs(ly) === KEEP_R;
    if (edge) {
      if (ly === -KEEP_R && Math.abs(lx) <= 1) return { ground: G.STONE_FLOOR, obj: O.NONE };
      return { ground: G.STONE_FLOOR, obj: hash01(this.seed ^ 0x6ee, x, y) < 0.15 ? O.RUBBLE : O.ANCIENT_WALL };
    }
    if (Math.abs(lx) === 4 && Math.abs(ly) === 4) return { ground: G.STONE_FLOOR, obj: O.PILLAR };
    if (lx === 0 && ly === KEEP_R - 1) return { ground: G.STONE_FLOOR, obj: O.INSCRIPTION };
    return { ground: G.STONE_FLOOR, obj: O.NONE };
  }

  entranceFor(cx: number, cy: number): { x: number; y: number } | null {
    const key = `${cx},${cy}`;
    const c = this.entranceCache.get(key);
    if (c !== undefined) return c;
    let res: { x: number; y: number } | null = null;
    const gcx = Math.floor(GUARANTEED_ENTRANCE.x / CHUNK);
    const gcy = Math.floor(GUARANTEED_ENTRANCE.y / CHUNK);
    if (cx === gcx && cy === gcy) res = { ...GUARANTEED_ENTRANCE };
    else if (hash01(this.seed ^ 0xe17, cx, cy) < 0.33) {
      for (let t = 0; t < 8; t++) {
        const h = hash2(this.seed ^ 0xe18, cx * 31 + t, cy);
        const x = cx * CHUNK + 4 + (h % (CHUNK - 8));
        const y = cy * CHUNK + 4 + ((h >>> 8) % (CHUNK - 8));
        if (Math.hypot(x, y) < 30) continue;
        if (this.isWaterBase(x, y)) continue;
        res = { x, y };
        break;
      }
    }
    this.entranceCache.set(key, res);
    return res;
  }

  ruinFor(cx: number, cy: number): { x: number; y: number } | null {
    const key = `${cx},${cy}`;
    const c = this.ruinCache.get(key);
    if (c !== undefined) return c;
    let res: { x: number; y: number } | null = null;
    const gcx = Math.floor(GUARANTEED_RUIN.x / CHUNK);
    const gcy = Math.floor(GUARANTEED_RUIN.y / CHUNK);
    if (cx === gcx && cy === gcy) res = { ...GUARANTEED_RUIN };
    else if (hash01(this.seed ^ 0x7a1, cx, cy) < 0.08) {
      const h = hash2(this.seed ^ 0x7a2, cx, cy);
      const x = cx * CHUNK + 6 + (h % (CHUNK - 12));
      const y = cy * CHUNK + 6 + ((h >>> 8) % (CHUNK - 12));
      if (Math.hypot(x, y) > 40 && !this.isWaterBase(x, y)) res = { x, y };
    }
    this.ruinCache.set(key, res);
    return res;
  }

  /** Acampamentos goblin: paliçada, tendas e um baú guardado. */
  campFor(cx: number, cy: number): { x: number; y: number; size: 0 | 1 | 2 } | null {
    const key = `${cx},${cy}`;
    const c = this.campCache.get(key);
    if (c !== undefined) return c;
    let res: { x: number; y: number; size: 0 | 1 | 2 } | null = null;
    if (!this.ruinFor(cx, cy) && hash01(this.seed ^ 0xca1, cx, cy) < 0.07) {
      const h = hash2(this.seed ^ 0xca2, cx, cy);
      const x = cx * CHUNK + 7 + (h % (CHUNK - 14));
      const y = cy * CHUNK + 7 + ((h >>> 8) % (CHUNK - 14));
      const bio = this.biomeAt(x, y);
      const far = Math.hypot(x, y);
      if (far > 45 && (bio === 'forest' || bio === 'plains') && !this.isWaterBase(x, y) && !this.isWaterBase(x + CAMP_R, y) && !this.isWaterBase(x - CAMP_R, y)) {
        const size = (far > 220 ? 2 : far > 110 ? 1 : 0) as 0 | 1 | 2;
        res = { x, y, size: Math.min(2, size + ((h >>> 16) % 3 === 0 ? 1 : 0)) as 0 | 1 | 2 };
      }
    }
    this.campCache.set(key, res);
    return res;
  }

  campAt(x: number, y: number, pad = 0): { x: number; y: number; size: 0 | 1 | 2 } | null {
    const cx = Math.floor(x / CHUNK);
    const cy = Math.floor(y / CHUNK);
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const c = this.campFor(cx + dx, cy + dy);
        if (c && Math.abs(x - c.x) <= CAMP_R + pad && Math.abs(y - c.y) <= CAMP_R + pad) return c;
      }
    return null;
  }

  private campTile(x: number, y: number): { ground: number; obj: number } | null {
    const c = this.campAt(x, y);
    if (!c) return null;
    const lx = x - c.x;
    const ly = y - c.y;
    const edge = Math.abs(lx) === CAMP_R || Math.abs(ly) === CAMP_R;
    if (edge) {
      if ((ly === CAMP_R || ly === -CAMP_R) && Math.abs(lx) <= 1) return { ground: G.DIRT, obj: O.NONE };
      return { ground: G.DIRT, obj: O.PALISADE };
    }
    if (lx === 0 && ly === -1) return { ground: G.DIRT, obj: O.CAMP_CHEST };
    if ((lx === -3 || lx === 3) && ly === -3) return { ground: G.DIRT, obj: O.TENT };
    if (c.size >= 1 && lx === -3 && ly === 2) return { ground: G.DIRT, obj: O.TENT };
    if (c.size >= 2 && lx === 3 && ly === 2) return { ground: G.DIRT, obj: O.TENT };
    if ((lx === -1 || lx === 1) && ly === 1) return { ground: G.DIRT, obj: O.TORCH };
    return { ground: hash01(this.seed ^ 0xca3, x, y) < 0.3 ? G.GRASS : G.DIRT, obj: O.NONE };
  }

  /** Estrutura de ruína no tile (x,y), se houver. */
  private ruinTile(x: number, y: number): { ground: number; obj: number } | null {
    const cx = Math.floor(x / CHUNK);
    const cy = Math.floor(y / CHUNK);
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const r = this.ruinFor(cx + dx, cy + dy);
        if (!r) continue;
        const lx = x - r.x;
        const ly = y - r.y;
        if (Math.abs(lx) > RUIN_R || Math.abs(ly) > RUIN_R) continue;
        if (lx === 0 && ly === 0) return { ground: G.STONE_FLOOR, obj: O.RUIN_CHEST };
        if (lx === 0 && ly === -2) return { ground: G.STONE_FLOOR, obj: O.INSCRIPTION };
        const edge = Math.abs(lx) === RUIN_R || Math.abs(ly) === RUIN_R;
        if (edge) {
          if (ly === RUIN_R && Math.abs(lx) <= 1) return { ground: G.STONE_FLOOR, obj: O.NONE };
          const broken = hash01(this.seed ^ 0xb0b, x, y) < 0.25;
          return { ground: G.STONE_FLOOR, obj: broken ? O.RUBBLE : O.RUIN_WALL };
        }
        const deco = hash01(this.seed ^ 0xdec, x, y);
        return { ground: G.STONE_FLOOR, obj: deco < 0.06 ? O.RUBBLE : O.NONE };
      }
    return null;
  }

  surfaceTile(x: number, y: number): { ground: number; obj: number } {
    // Forja e Nexus
    if (x >= FORGE_ORIGIN.x && x < FORGE_ORIGIN.x + 3 && y >= FORGE_ORIGIN.y && y < FORGE_ORIGIN.y + 2) return { ground: G.STONE_FLOOR, obj: O.STRUCT };
    if (x === NEXUS_POS.x && y === NEXUS_POS.y) return { ground: G.STONE_FLOOR, obj: O.STRUCT };
    const spawnD = Math.hypot(x + 0.5, y + 1.5);
    if (spawnD < 4.5) return { ground: G.STONE_FLOOR, obj: O.NONE };

    const ruin = this.ruinTile(x, y);
    if (ruin) return ruin;
    const camp = this.campTile(x, y);
    if (camp) return camp;
    const keep = this.keepTile(x, y);
    if (keep) return keep;
    const sanct = this.sanctuaryTile(x, y);
    if (sanct) return sanct;
    const altar = this.altarPlatform(x, y, ALTAR_CRYSTAL) ?? this.altarPlatform(x, y, ALTAR_CORRUPT);
    if (altar) return altar;

    const cx = Math.floor(x / CHUNK);
    const cy = Math.floor(y / CHUNK);
    const ent = this.entranceFor(cx, cy);
    if (ent && ent.x === x && ent.y === y) return { ground: G.DIRT, obj: O.CAVE_ENTRANCE };

    if (this.isWaterBase(x, y)) return { ground: G.WATER, obj: O.NONE };
    const e = fbm(this.elev, x / 90, y / 90, 3);
    const rv = Math.abs(fbm(this.river, x / 170, y / 170 + 50, 2));
    const nearClear = this.clearZoneDist(x, y) < 0;
    if (!nearClear && (e < -0.34 || rv < 0.034)) return { ground: G.SAND, obj: O.NONE };

    const biome = this.biomeAt(x, y);
    const ground = biome === 'forest' ? G.FOREST_GRASS : biome === 'corrupted' ? G.CORRUPT_GROUND : biome === 'crystal' ? G.CRYSTAL_GRASS : G.GRASS;
    if (spawnD < 9) return { ground, obj: hash01(this.seed ^ 0xf10, x, y) < 0.05 ? O.FLOWER : O.NONE };
    if (ent && Math.hypot(x - ent.x, y - ent.y) < 2.5) return { ground: G.DIRT, obj: O.NONE };

    const r = hash01(this.seed ^ 0x0b1, x, y);
    if (biome === 'corrupted') {
      if (this.nearFocus(x, y, 2.5)) return { ground, obj: O.NONE };
      if (r < 0.07) return { ground, obj: O.DEAD_TREE };
      if (r < 0.1) return { ground, obj: O.CORRUPT_ROCK };
      return { ground, obj: O.NONE };
    }
    if (biome === 'crystal') {
      if (r < 0.07) return { ground, obj: O.CRYSTAL_TREE };
      if (r < 0.1) return { ground, obj: O.CRYSTAL_CLUSTER };
      if (r < 0.16) return { ground, obj: O.FLOWER };
      return { ground, obj: O.NONE };
    }
    const rockiness = fbm(this.rock, x / 40, y / 40, 2);
    if (rockiness > 0.38) {
      if (r < 0.04) return { ground: G.DIRT, obj: O.COPPER_ROCK };
      if (r < 0.32) return { ground: G.DIRT, obj: O.BOULDER };
      return { ground: G.DIRT, obj: O.NONE };
    }
    if (biome === 'forest') {
      if (r < 0.13) return { ground, obj: O.TREE };
      if (r < 0.22) return { ground, obj: O.PINE };
      if (r < 0.25) return { ground, obj: O.BUSH };
      if (r < 0.31) return { ground, obj: O.TALL_GRASS };
      if (r < 0.315) return { ground, obj: O.BOULDER };
      return { ground, obj: O.NONE };
    }
    if (r < 0.025) return { ground, obj: O.TREE };
    if (r < 0.04) return { ground, obj: O.BUSH };
    if (r < 0.13) return { ground, obj: O.TALL_GRASS };
    if (r < 0.16) return { ground, obj: O.FLOWER };
    if (r < 0.166) return { ground, obj: O.BOULDER };
    return { ground, obj: O.NONE };
  }

  caveChestFor(cx: number, cy: number): { x: number; y: number } | null {
    const key = `${cx},${cy}`;
    const c = this.caveChestCache.get(key);
    if (c !== undefined) return c;
    let res: { x: number; y: number } | null = null;
    if (hash01(this.seed ^ 0xc4e, cx, cy) < 0.3) {
      for (let t = 0; t < 30; t++) {
        const h = hash2(this.seed ^ 0xc4f, cx * 17 + t, cy);
        const x = cx * CHUNK + 2 + (h % (CHUNK - 4));
        const y = cy * CHUNK + 2 + ((h >>> 8) % (CHUNK - 4));
        if (this.caveOpen(x, y) && !this.nearEntrance(x, y, 5)) {
          res = { x, y };
          break;
        }
      }
    }
    this.caveChestCache.set(key, res);
    return res;
  }

  private nearEntrance(x: number, y: number, r: number): { x: number; y: number } | null {
    const cx = Math.floor(x / CHUNK);
    const cy = Math.floor(y / CHUNK);
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const e = this.entranceFor(cx + dx, cy + dy);
        if (e && Math.hypot(x - e.x, y - e.y) <= r) return e;
      }
    return null;
  }

  caveOpen(x: number, y: number): boolean {
    const a = Math.abs(fbm(this.caveA, x / 30, y / 30, 2));
    if (a < 0.075) return true;
    const b = fbm(this.caveB, x / 42, y / 42, 3);
    return b > 0.3;
  }

  /** profundidade relativa: cavernas mais distantes do início são mais ricas e perigosas */
  depthAt(x: number, y: number): number {
    return Math.min(1, Math.hypot(x, y) / 220);
  }

  /** Fenda da caverna para as Cavernas Intermediárias. */
  descentFor(cx: number, cy: number): { x: number; y: number } | null {
    const key = `${cx},${cy}`;
    const c = this.descentCache.get(key);
    if (c !== undefined) return c;
    let res: { x: number; y: number } | null = null;
    const gcx = Math.floor(GUARANTEED_DESCENT.x / CHUNK);
    const gcy = Math.floor(GUARANTEED_DESCENT.y / CHUNK);
    if (cx === gcx && cy === gcy) res = { ...GUARANTEED_DESCENT };
    else if (hash01(this.seed ^ 0xd35, cx, cy) < 0.16) {
      const h = hash2(this.seed ^ 0xd36, cx, cy);
      const x = cx * CHUNK + 5 + (h % (CHUNK - 10));
      const y = cy * CHUNK + 5 + ((h >>> 8) % (CHUNK - 10));
      if (Math.hypot(x, y) > 45 && !this.nearEntrance(x, y, 9)) res = { x, y };
    }
    this.descentCache.set(key, res);
    return res;
  }

  private nearDescent(x: number, y: number, r: number): { x: number; y: number } | null {
    const cx = Math.floor(x / CHUNK);
    const cy = Math.floor(y / CHUNK);
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const e = this.descentFor(cx + dx, cy + dy);
        if (e && Math.hypot(x - e.x, y - e.y) <= r) return e;
      }
    return null;
  }

  /** Passagem antiga entre a entrada garantida e a fenda garantida. */
  private inAncientPassage(x: number, y: number): boolean {
    const ax = GUARANTEED_ENTRANCE.x;
    const ay = GUARANTEED_ENTRANCE.y;
    const bx = GUARANTEED_DESCENT.x;
    const by = GUARANTEED_DESCENT.y;
    // caminho em L: horizontal depois vertical
    if (y >= ay - 1 && y <= ay + 1 && x >= Math.min(ax, bx) && x <= Math.max(ax, bx)) return true;
    if (x >= bx - 1 && x <= bx + 1 && y >= Math.min(ay, by) && y <= Math.max(ay, by)) return true;
    return false;
  }

  /** Fendas das Cavernas Intermediárias para as Cavernas Profundas. */
  abyssDescentFor(cx: number, cy: number): { x: number; y: number } | null {
    const key = `${cx},${cy}`;
    const c = this.abyssDescentCache.get(key);
    if (c !== undefined) return c;
    let res: { x: number; y: number } | null = null;
    if (cx === Math.floor(GUARANTEED_ABYSS.x / CHUNK) && cy === Math.floor(GUARANTEED_ABYSS.y / CHUNK)) res = { ...GUARANTEED_ABYSS };
    else if (hash01(this.seed ^ 0xab5, cx, cy) < 0.1) {
      const h = hash2(this.seed ^ 0xab6, cx, cy);
      const x = cx * CHUNK + 5 + (h % (CHUNK - 10));
      const y = cy * CHUNK + 5 + ((h >>> 8) % (CHUNK - 10));
      if (Math.hypot(x, y) > 70 && !this.nearDescent(x, y, 9)) res = { x, y };
    }
    this.abyssDescentCache.set(key, res);
    return res;
  }

  nearAbyssDescent(x: number, y: number, r: number): { x: number; y: number } | null {
    const cx = Math.floor(x / CHUNK);
    const cy = Math.floor(y / CHUNK);
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const e = this.abyssDescentFor(cx + dx, cy + dy);
        if (e && Math.hypot(x - e.x, y - e.y) <= r) return e;
      }
    return null;
  }

  /** Ruínas Enterradas (salas ancestrais com baú e inscrição). */
  buriedRuinFor(cx: number, cy: number): { x: number; y: number } | null {
    const key = `${cx},${cy}`;
    const c = this.buriedCache.get(key);
    if (c !== undefined) return c;
    let res: { x: number; y: number } | null = null;
    if (cx === Math.floor(GUARANTEED_BURIED.x / CHUNK) && cy === Math.floor(GUARANTEED_BURIED.y / CHUNK)) res = { ...GUARANTEED_BURIED };
    else if (hash01(this.seed ^ 0xb71, cx, cy) < 0.14) {
      const h = hash2(this.seed ^ 0xb72, cx, cy);
      const x = cx * CHUNK + 8 + (h % (CHUNK - 16));
      const y = cy * CHUNK + 6 + ((h >>> 8) % (CHUNK - 12));
      if (Math.hypot(x - TITAN_ARENA.x, y - TITAN_ARENA.y) > ARENA_R + 10) res = { x, y };
    }
    this.buriedCache.set(key, res);
    return res;
  }

  private buriedTile(x: number, y: number): { ground: number; obj: number } | null {
    const cx = Math.floor(x / CHUNK);
    const cy = Math.floor(y / CHUNK);
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const r = this.buriedRuinFor(cx + dx, cy + dy);
        if (!r) continue;
        const lx = x - r.x;
        const ly = y - r.y;
        if (Math.abs(lx) > BURIED_W || Math.abs(ly) > BURIED_H) continue;
        if (lx === 0 && ly === 0) return { ground: G.STONE_FLOOR, obj: O.RUIN_CHEST };
        if (lx === 0 && ly === -BURIED_H + 1) return { ground: G.STONE_FLOOR, obj: O.INSCRIPTION };
        const edge = Math.abs(lx) === BURIED_W || Math.abs(ly) === BURIED_H;
        if (edge) {
          // portas no meio de cada lado
          if ((ly === 0 && Math.abs(lx) === BURIED_W) || (lx === 0 && Math.abs(ly) === BURIED_H)) return { ground: G.STONE_FLOOR, obj: O.NONE };
          return { ground: G.STONE_FLOOR, obj: O.ANCIENT_WALL };
        }
        if ((Math.abs(lx) === 3 && Math.abs(ly) === 2)) return { ground: G.STONE_FLOOR, obj: O.PILLAR };
        return { ground: G.STONE_FLOOR, obj: hash01(this.seed ^ 0xbd0, x, y) < 0.05 ? O.RUBBLE : O.NONE };
      }
    return null;
  }

  abyssTile(x: number, y: number): { ground: number; obj: number } {
    const ad = this.nearAbyssDescent(x, y, 3.6);
    if (ad) return { ground: G.ABYSS_FLOOR, obj: ad.x === x && ad.y === y ? O.LADDER_UP : O.NONE };
    // arena do Titã
    const ar = Math.hypot(x - TITAN_ARENA.x, y - TITAN_ARENA.y);
    if (ar <= ARENA_R + 1) {
      if (ar > ARENA_R) return { ground: G.STONE_FLOOR, obj: Math.abs(x - TITAN_ARENA.x) <= 1 && y < TITAN_ARENA.y ? O.NONE : O.ANCIENT_WALL };
      const ang = Math.atan2(y - TITAN_ARENA.y, x - TITAN_ARENA.x);
      if (Math.abs(ar - 7) < 0.6 && Math.abs(Math.sin(ang * 3)) < 0.18) return { ground: G.STONE_FLOOR, obj: O.PILLAR };
      if (x === TITAN_ARENA.x + 2 && y === TITAN_ARENA.y - ARENA_R + 1) return { ground: G.STONE_FLOOR, obj: O.INSCRIPTION };
      if (x === ALTAR_ABYSS.x && y === ALTAR_ABYSS.y) return { ground: G.SANCT_FLOOR, obj: O.ALTAR };
      return { ground: G.STONE_FLOOR, obj: O.NONE };
    }
    const br = this.buriedTile(x, y);
    if (br) return br;
    // corredor ancestral: fenda → ruína garantida → arena
    if (x >= GUARANTEED_ABYSS.x - 1 && x <= GUARANTEED_ABYSS.x + 1 && y >= GUARANTEED_ABYSS.y && y <= TITAN_ARENA.y)
      return { ground: G.STONE_FLOOR, obj: hash01(this.seed ^ 0xa9c, x, y) < 0.03 ? O.RUBBLE : O.NONE };
    const lava = fbm(this.lavaN, x / 22, y / 22, 2);
    const a = Math.abs(fbm(this.abyssA, x / 26, y / 26, 2));
    const b = fbm(this.abyssB, x / 34, y / 34, 3);
    const open = a < 0.075 || b > 0.27;
    if (open) {
      if (lava > 0.42) return { ground: G.LAVA, obj: O.NONE };
      return { ground: G.ABYSS_FLOOR, obj: hash01(this.seed ^ 0xab0, x, y) < 0.01 ? O.RUBBLE : O.NONE };
    }
    const h = hash01(this.seed ^ 0xab1, x, y);
    if (fbm(this.oreN, x / 5 - 4100, y / 5 + 800, 2) > 0.56 - Math.min(0.12, this.depthAt(x, y) * 0.1)) return { ground: G.ABYSS_FLOOR, obj: O.MITHRIL_ORE };
    if (fbm(this.oreN, x / 5 + 2500, y / 5, 2) > 0.36) return { ground: G.ABYSS_FLOOR, obj: O.SILVER_ORE };
    if (h < 0.01) return { ground: G.ABYSS_FLOOR, obj: O.GEM_ORE };
    if (fbm(this.oreN, x / 6 - 2500, y / 6 + 90, 2) > 0.45) return { ground: G.ABYSS_FLOOR, obj: O.IRON_ORE };
    if (h > 0.993) return { ground: G.ABYSS_FLOOR, obj: O.GEODE };
    return { ground: G.ABYSS_FLOOR, obj: O.ABYSS_WALL };
  }

  /** Índice da inscrição (registro de história) em cada posição. */
  loreAt(layer: number, x: number, y: number, count: number): number {
    if (layer === SURFACE && Math.hypot(x - SANCTUARY.x, y - SANCTUARY.y) <= SANCT_R) return 7;
    if (layer === SURFACE && Math.abs(x - GUARANTEED_KEEP.x) <= KEEP_R && Math.abs(y - GUARANTEED_KEEP.y) <= KEEP_R) return 6;
    if (layer === SURFACE) return Math.hypot(x - GUARANTEED_RUIN.x, y - GUARANTEED_RUIN.y + 2) < 1 ? 0 : 1 + (hash2(this.seed ^ 0x10e, x, y) % 2);
    if (x === GUARANTEED_BURIED.x && y === GUARANTEED_BURIED.y - BURIED_H + 1) return 3;
    if (Math.hypot(x - TITAN_ARENA.x, y - TITAN_ARENA.y) <= ARENA_R) return 4;
    // registros comuns do subsolo; os demais têm lugar fixo na campanha
    const pool = layer === ABYSS ? [2, 5] : [1, 2];
    void count;
    return pool[hash2(this.seed ^ 0x10f, x, y) % pool.length];
  }

  deepTile(x: number, y: number): { ground: number; obj: number } {
    const d = this.nearDescent(x, y, 3.6);
    if (d) return { ground: G.DEEP_FLOOR, obj: d.x === x && d.y === y ? O.LADDER_UP : O.NONE };
    const ad = this.nearAbyssDescent(x, y, 2.6);
    if (ad) return { ground: G.DEEP_FLOOR, obj: ad.x === x && ad.y === y ? O.DESCENT : O.NONE };
    // passagem antiga até a fenda abissal
    if (x >= GUARANTEED_DESCENT.x - 1 && x <= GUARANTEED_DESCENT.x + 1 && y >= GUARANTEED_DESCENT.y && y <= GUARANTEED_ABYSS.y)
      return { ground: G.STONE_FLOOR, obj: hash01(this.seed ^ 0xa9b, x, y) < 0.04 ? O.RUBBLE : O.NONE };
    // ninho da Matriarca
    const nd = Math.hypot(x - NEST.x, y - NEST.y);
    if (nd < 7.5) return { ground: G.DEEP_FLOOR, obj: nd > 2 && hash01(this.seed ^ 0x3eb, x, y) < 0.22 ? O.WEB : O.NONE };
    const a = Math.abs(fbm(this.deepA, x / 24, y / 24, 2));
    const b = fbm(this.deepB, x / 36, y / 36, 3);
    if (a < 0.07 || b > 0.28) return { ground: G.DEEP_FLOOR, obj: hash01(this.seed ^ 0xdee, x, y) < 0.012 ? O.RUBBLE : O.NONE };
    const o1 = fbm(this.oreN, x / 6 + 900, y / 6, 2);
    const o2 = fbm(this.oreN, x / 7 - 900, y / 7 + 40, 2);
    const h = hash01(this.seed ^ 0xde0, x, y);
    if (o1 > 0.36) return { ground: G.DEEP_FLOOR, obj: O.IRON_ORE };
    if (fbm(this.oreN, x / 5 + 1700, y / 5 - 300, 2) > 0.52) return { ground: G.DEEP_FLOOR, obj: O.SILVER_ORE };
    if (h < 0.006) return { ground: G.DEEP_FLOOR, obj: O.GEODE };
    if (o2 > 0.45) return { ground: G.DEEP_FLOOR, obj: O.COAL_ORE };
    if (h > 0.992) return { ground: G.DEEP_FLOOR, obj: O.COPPER_ORE };
    return { ground: G.DEEP_FLOOR, obj: O.DEEP_WALL };
  }

  caveTile(x: number, y: number): { ground: number; obj: number } {
    const desc = this.nearDescent(x, y, 2.6);
    if (desc) return { ground: G.CAVE_FLOOR, obj: desc.x === x && desc.y === y ? O.DESCENT : O.NONE };
    const ent = this.nearEntrance(x, y, 3.6);
    if (ent) {
      if (ent.x === x && ent.y === y) return { ground: G.CAVE_FLOOR, obj: O.LADDER_UP };
      return { ground: G.CAVE_FLOOR, obj: O.NONE };
    }
    if (this.inAncientPassage(x, y)) return { ground: G.STONE_FLOOR, obj: hash01(this.seed ^ 0xa9a, x, y) < 0.04 ? O.RUBBLE : O.NONE };
    if (this.caveOpen(x, y)) {
      const cc = this.caveChestFor(Math.floor(x / CHUNK), Math.floor(y / CHUNK));
      if (cc && cc.x === x && cc.y === y) return { ground: G.CAVE_FLOOR, obj: O.RUIN_CHEST };
      return { ground: G.CAVE_FLOOR, obj: hash01(this.seed ^ 0x9a9, x, y) < 0.015 ? O.RUBBLE : O.NONE };
    }
    const depth = this.depthAt(x, y);
    const o1 = fbm(this.oreN, x / 7, y / 7, 2);
    const o2 = fbm(this.oreN, x / 6 + 300, y / 6, 2);
    const o3 = fbm(this.oreN, x / 5 - 300, y / 5 + 70, 2);
    const h = hash01(this.seed ^ 0x0e0, x, y);
    if (o3 > 0.5 - depth * 0.12 && depth > 0.1) return { ground: G.CAVE_FLOOR, obj: O.IRON_ORE };
    if (o2 > 0.42) return { ground: G.CAVE_FLOOR, obj: O.COPPER_ORE };
    if (o1 > 0.4 || h < 0.012) return { ground: G.CAVE_FLOOR, obj: O.COAL_ORE };
    if (h > 0.994) return { ground: G.CAVE_FLOOR, obj: O.COPPER_ORE };
    return { ground: G.CAVE_FLOOR, obj: O.CAVE_WALL };
  }

  generateChunk(layer: number, cx: number, cy: number): ChunkData {
    const ground = new Uint8Array(CHUNK * CHUNK);
    const obj = new Uint8Array(CHUNK * CHUNK);
    for (let ly = 0; ly < CHUNK; ly++)
      for (let lx = 0; lx < CHUNK; lx++) {
        const x = cx * CHUNK + lx;
        const y = cy * CHUNK + ly;
        const t = layer === SURFACE ? this.surfaceTile(x, y) : layer === CAVE ? this.caveTile(x, y) : layer === DEEP ? this.deepTile(x, y) : this.abyssTile(x, y);
        ground[ly * CHUNK + lx] = t.ground;
        obj[ly * CHUNK + lx] = t.obj;
      }
    return { ground, obj };
  }
}
