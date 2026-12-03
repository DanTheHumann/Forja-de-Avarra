import { describe, it, expect } from 'vitest';
import { WorldGen, SURFACE, CAVE, GUARANTEED_ENTRANCE, GUARANTEED_RUIN, CHUNK } from '../src/world/worldgen';
import { O, G } from '../src/content/tiles';
import { World } from '../src/world/world';

describe('geração procedural', () => {
  it('é determinística para a mesma semente', () => {
    const a = new WorldGen(1234).generateChunk(SURFACE, 3, -2);
    const b = new WorldGen(1234).generateChunk(SURFACE, 3, -2);
    expect(Array.from(a.ground)).toEqual(Array.from(b.ground));
    expect(Array.from(a.obj)).toEqual(Array.from(b.obj));
    const c1 = new WorldGen(1234).generateChunk(CAVE, -1, 4);
    const c2 = new WorldGen(1234).generateChunk(CAVE, -1, 4);
    expect(Array.from(c1.obj)).toEqual(Array.from(c2.obj));
  });

  it('sementes diferentes geram mundos diferentes', () => {
    const a = new WorldGen(1).generateChunk(SURFACE, 5, 5);
    const b = new WorldGen(2).generateChunk(SURFACE, 5, 5);
    expect(Array.from(a.obj)).not.toEqual(Array.from(b.obj));
  });

  it('garante entrada de caverna, ruína e clareira inicial sem água', () => {
    for (const seed of [1, 42, 999, 123456]) {
      const g = new WorldGen(seed);
      expect(g.surfaceTile(GUARANTEED_ENTRANCE.x, GUARANTEED_ENTRANCE.y).obj).toBe(O.CAVE_ENTRANCE);
      expect(g.surfaceTile(GUARANTEED_RUIN.x, GUARANTEED_RUIN.y).obj).toBe(O.RUIN_CHEST);
      expect(g.caveTile(GUARANTEED_ENTRANCE.x, GUARANTEED_ENTRANCE.y).obj).toBe(O.LADDER_UP);
      for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) expect(g.surfaceTile(x, y).ground).not.toBe(G.WATER);
    }
  });

  it('cavernas contêm minérios', () => {
    const g = new WorldGen(7);
    const counts = new Map<number, number>();
    for (let cy = -2; cy <= 2; cy++)
      for (let cx = -2; cx <= 2; cx++) for (const o of g.generateChunk(CAVE, cx, cy).obj) counts.set(o, (counts.get(o) ?? 0) + 1);
    expect(counts.get(O.COAL_ORE) ?? 0).toBeGreaterThan(20);
    expect(counts.get(O.COPPER_ORE) ?? 0).toBeGreaterThan(20);
  });

  it('alterações persistem após descarregar o chunk', () => {
    const w = new World(5);
    w.setObj(SURFACE, 100, 100, O.STONE_WALL);
    w.chunks.clear();
    expect(w.obj(SURFACE, 100, 100)).toBe(O.STONE_WALL);
    expect(Math.floor(100 / CHUNK)).toBe(3);
  });
});
