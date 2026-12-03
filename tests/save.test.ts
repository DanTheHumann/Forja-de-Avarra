import { describe, it, expect } from 'vitest';
import '../src/content';
import { Game } from '../src/game/game';
import { serialize, deserialize, migrate, type SaveV1 } from '../src/game/save';
import { SURFACE } from '../src/world/worldgen';
import { O } from '../src/content/tiles';

// btoa/atob existem no Node 18+

describe('salvamento', () => {
  it('ida e volta preserva mundo, inventário e progresso', () => {
    const g = new Game(777);
    g.newGameKit();
    g.world.setObj(SURFACE, 10, 10, O.STONE_WALL);
    g.world.markExplored(SURFACE, 3, 4);
    g.objectives.add('madeira');
    g.forge.active = true;
    g.bestiary.goblin.kills = 4;
    g.player.x = 12.5;
    const data = JSON.parse(JSON.stringify(serialize(g)));
    const g2 = deserialize(data);
    expect(g2.seed).toBe(777);
    expect(g2.world.obj(SURFACE, 10, 10)).toBe(O.STONE_WALL);
    expect(g2.world.isExplored(SURFACE, 3, 4)).toBe(true);
    expect(g2.objectives.has('madeira')).toBe(true);
    expect(g2.forge.active).toBe(true);
    expect(g2.bestiary.goblin.kills).toBe(4);
    expect(g2.player.x).toBe(12.5);
    expect(g2.inventory.slots.filter(Boolean).length).toBe(g.inventory.slots.filter(Boolean).length);
  });

  it('migra saves v1 para v2', () => {
    const v1: SaveV1 = {
      version: 1, seed: 5, time: { day: 3, hour: 9 }, player: { x: 1, y: 2, layer: 0, hp: 50 },
      inventory: [{ id: 'sword_madeira', count: 1, gear: { uid: 41, material: 'madeira', rarity: 'comum', modifier: null, durability: 10, maxDurability: 60, essence: null } }],
      diffs: [], chests: [], crops: [], forgeActive: true, objectives: ['madeira'],
    };
    const v2 = migrate(v1);
    expect(v2.version).toBe(7);
    expect(v2.equipment).toEqual([null, null, null]);
    expect(v2.forge.active).toBe(true);
    expect(v2.bestiary).toEqual({});
    expect(v2.nextUid).toBe(42);
    const g = deserialize(v1);
    expect(g.inventory.slots[0]!.gear!.durability).toBe(10);
    expect(g.bestiary.goblin.kills).toBe(0);
  });

  it('preserva equipamento e aplica defesa, velocidade e imunidades', () => {
    const g = new Game(31);
    g.inventory.add({ id: 'armadura_ferro', count: 1 });
    g.inventory.add({ id: 'amuleto_antidoto', count: 1 });
    expect(g.tryEquip(g.inventory.slots.findIndex((s) => s?.id === 'armadura_ferro'))).toBe(true);
    expect(g.tryEquip(g.inventory.slots.findIndex((s) => s?.id === 'amuleto_antidoto'))).toBe(true);
    const st = g.equipStats();
    expect(st.def).toBe(12);
    expect(st.speed).toBeCloseTo(-0.08);
    g.addStatus(g.player, 'poison', 5);
    expect(g.player.statuses).toHaveLength(0);
    g.damagePlayer(20, g.player.x + 1, g.player.y);
    expect(g.player.hp).toBe(100 - Math.round((20 * 15) / 27));
    expect(g.objectives.has('armadura')).toBe(true);
    const g2 = deserialize(JSON.parse(JSON.stringify(serialize(g))));
    expect(g2.equipment.map((s) => s?.id ?? null)).toEqual(['armadura_ferro', 'amuleto_antidoto', null]);
  });

  it('não equipa o mesmo acessório duas vezes nem item errado no espaço', () => {
    const g = new Game(32);
    g.inventory.add({ id: 'anel_ima', count: 1 });
    g.inventory.add({ id: 'anel_ima', count: 1 });
    g.tryEquip(g.inventory.slots.findIndex((s) => s?.id === 'anel_ima'));
    expect(g.tryEquip(g.inventory.slots.findIndex((s) => s?.id === 'anel_ima'))).toBe(false);
    expect(g.equipFits(0, { id: 'anel_ima', count: 1 })).toBe(false);
    expect(g.equipFits(2, { id: 'botas_ligeiras', count: 1 })).toBe(true);
  });

  it('migra saves v2 para v3', () => {
    const g = new Game(33);
    const v2 = { ...JSON.parse(JSON.stringify(serialize(g))), version: 2 };
    delete v2.equipment;
    const g2 = deserialize(v2);
    expect(g2.equipment).toEqual([null, null, null]);
  });

  it('rejeita versões desconhecidas', () => {
    expect(() => migrate({ version: 99 } as never)).toThrow();
  });
});
