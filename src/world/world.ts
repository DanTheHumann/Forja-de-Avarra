import { CHUNK, WorldGen, SURFACE, type ChunkData } from './worldgen';
import { objDef, groundDef, O } from '../content/tiles';
import type { ItemStack } from '../game/gear';

export interface Crop {
  type: 'trigo' | 'baga';
  stage: number; // 0..3 (3 = maduro)
  growth: number; // segundos acumulados no estágio
}

export const tileKey = (layer: number, x: number, y: number) => `${layer}:${x}:${y}`;
export const chunkKey = (layer: number, cx: number, cy: number) => `${layer}:${cx}:${cy}`;

interface LoadedChunk extends ChunkData {
  lastUsed: number;
}

export class World {
  gen: WorldGen;
  chunks = new Map<string, LoadedChunk>();
  /** alterações persistentes por chunk: idx -> (ground << 8 | obj) */
  diffs = new Map<string, Map<number, number>>();
  explored = new Map<string, Uint8Array>();
  chests = new Map<string, (ItemStack | null)[]>();
  crops = new Map<string, Crop>();
  /** dano acumulado em tiles (mineração/ataques) */
  damage = new Map<string, { dmg: number; t: number }>();
  frame = 0;
  /** versão para invalidar caches de render (minimapa) */
  version = 0;

  constructor(seed: number) {
    this.gen = new WorldGen(seed);
  }

  get seed() {
    return this.gen.seed;
  }

  chunk(layer: number, cx: number, cy: number): LoadedChunk {
    const k = chunkKey(layer, cx, cy);
    let c = this.chunks.get(k);
    if (!c) {
      const data = this.gen.generateChunk(layer, cx, cy);
      c = { ...data, lastUsed: this.frame };
      const diff = this.diffs.get(k);
      if (diff)
        for (const [idx, packed] of diff) {
          c.ground[idx] = packed >> 8;
          c.obj[idx] = packed & 0xff;
        }
      this.chunks.set(k, c);
    }
    c.lastUsed = this.frame;
    return c;
  }

  private locate(x: number, y: number) {
    const cx = Math.floor(x / CHUNK);
    const cy = Math.floor(y / CHUNK);
    return { cx, cy, idx: (y - cy * CHUNK) * CHUNK + (x - cx * CHUNK) };
  }

  ground(layer: number, x: number, y: number): number {
    const { cx, cy, idx } = this.locate(x, y);
    return this.chunk(layer, cx, cy).ground[idx];
  }

  obj(layer: number, x: number, y: number): number {
    const { cx, cy, idx } = this.locate(x, y);
    return this.chunk(layer, cx, cy).obj[idx];
  }

  set(layer: number, x: number, y: number, ground: number | null, obj: number | null) {
    const { cx, cy, idx } = this.locate(x, y);
    const c = this.chunk(layer, cx, cy);
    if (ground !== null) c.ground[idx] = ground;
    if (obj !== null) c.obj[idx] = obj;
    const k = chunkKey(layer, cx, cy);
    let d = this.diffs.get(k);
    if (!d) this.diffs.set(k, (d = new Map()));
    d.set(idx, (c.ground[idx] << 8) | c.obj[idx]);
    this.damage.delete(tileKey(layer, x, y));
    this.version++;
  }

  setObj(layer: number, x: number, y: number, obj: number) {
    this.set(layer, x, y, null, obj);
  }
  setGround(layer: number, x: number, y: number, ground: number) {
    this.set(layer, x, y, ground, null);
  }

  /** sólido para o jogador */
  solid(layer: number, x: number, y: number): boolean {
    if (!groundDef(this.ground(layer, x, y)).walkable) return true;
    return objDef(this.obj(layer, x, y)).solid;
  }

  blocksEnemies(layer: number, x: number, y: number): boolean {
    if (!groundDef(this.ground(layer, x, y)).walkable) return true;
    return objDef(this.obj(layer, x, y)).blocksEnemies;
  }

  opaque(layer: number, x: number, y: number): boolean {
    return objDef(this.obj(layer, x, y)).opaque;
  }

  /** Mantém carregados apenas os chunks próximos. */
  manage(layer: number, px: number, py: number, radius = 2) {
    this.frame++;
    const pcx = Math.floor(px / CHUNK);
    const pcy = Math.floor(py / CHUNK);
    for (let dy = -radius; dy <= radius; dy++) for (let dx = -radius; dx <= radius; dx++) this.chunk(layer, pcx + dx, pcy + dy);
    if (this.frame % 60 === 0) {
      for (const [k, c] of this.chunks) if (this.frame - c.lastUsed > 600) this.chunks.delete(k);
    }
  }

  markExplored(layer: number, x: number, y: number) {
    const { cx, cy, idx } = this.locate(x, y);
    const k = chunkKey(layer, cx, cy);
    let e = this.explored.get(k);
    if (!e) this.explored.set(k, (e = new Uint8Array(CHUNK * CHUNK)));
    e[idx] = 1;
  }

  isExplored(layer: number, x: number, y: number): boolean {
    const { cx, cy, idx } = this.locate(x, y);
    const e = this.explored.get(chunkKey(layer, cx, cy));
    return !!e && e[idx] === 1;
  }

  /** Encontra estações de trabalho próximas */
  stationsNear(layer: number, x: number, y: number, r = 4): Set<'workbench' | 'furnace'> {
    const out = new Set<'workbench' | 'furnace'>();
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    for (let dy = -r; dy <= r; dy++)
      for (let dx = -r; dx <= r; dx++) {
        const st = objDef(this.obj(layer, ix + dx, iy + dy)).station;
        if (st) out.add(st);
      }
    return out;
  }

  isSurface(layer: number) {
    return layer === SURFACE;
  }

  hasObj(layer: number, x: number, y: number, id: number) {
    return this.obj(layer, x, y) === id;
  }

  static readonly O = O;
}
