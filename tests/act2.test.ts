import { describe, it, expect } from 'vitest';
import '../src/content';
import { Game, DAY_LENGTH } from '../src/game/game';
import { WorldGen, CAVE, DEEP, SURFACE, GUARANTEED_DESCENT, GUARANTEED_ENTRANCE } from '../src/world/worldgen';
import { O } from '../src/content/tiles';
import { CREATURES } from '../src/content/creatures';
import { serialize, deserialize } from '../src/game/save';

const tick = (g: Game, seconds: number, step = 1 / 30) => {
  for (let t = 0; t < seconds; t += step) g.update(step);
};

describe('Ato II: mundo', () => {
  it('fenda garantida liga a 1ª caverna às Cavernas Intermediárias por uma passagem aberta', () => {
    for (const seed of [1, 99, 4242]) {
      const w = new WorldGen(seed);
      expect(w.caveTile(GUARANTEED_DESCENT.x, GUARANTEED_DESCENT.y).obj).toBe(O.DESCENT);
      expect(w.deepTile(GUARANTEED_DESCENT.x, GUARANTEED_DESCENT.y).obj).toBe(O.LADDER_UP);
      // a passagem em L não tem paredes
      for (let x = GUARANTEED_ENTRANCE.x; x <= GUARANTEED_DESCENT.x; x++) expect(w.caveTile(x, GUARANTEED_ENTRANCE.y).obj).not.toBe(O.CAVE_WALL);
      for (let y = GUARANTEED_ENTRANCE.y; y <= GUARANTEED_DESCENT.y; y++) expect(w.caveTile(GUARANTEED_DESCENT.x, y).obj).not.toBe(O.CAVE_WALL);
    }
  });

  it('camada profunda é determinística e rica em ferro', () => {
    const a = new WorldGen(5).generateChunk(DEEP, 2, 2);
    const b = new WorldGen(5).generateChunk(DEEP, 2, 2);
    expect(Array.from(a.obj)).toEqual(Array.from(b.obj));
    let iron = 0;
    const g = new WorldGen(5);
    for (let cy = -1; cy <= 1; cy++) for (let cx = -1; cx <= 1; cx++) for (const o of g.generateChunk(DEEP, cx, cy).obj) if (o === O.IRON_ORE) iron++;
    expect(iron).toBeGreaterThan(40);
    expect(CAVE).toBe(1);
  });
});

describe('Ato II: pecuária', () => {
  it('domestica, alimenta, produz e reproduz', () => {
    const g = new Game(10);
    g.player.x = 0.5;
    g.player.y = 5.5;
    const a = g.spawnMob(CREATURES.ovelhaca, 1.2, 5.5, SURFACE);
    const b = g.spawnMob(CREATURES.ovelhaca, 1.6, 6.2, SURFACE);
    g.inventory.add({ id: 'trigo', count: 10 });
    const wheat = g.inventory.slots.find((s) => s?.id === 'trigo')!;
    // sem input, mouseWorld = jogador; ambos estão perto
    expect(g.tryFeedAnimal(wheat)).toBe(true);
    expect(g.tryFeedAnimal(wheat)).toBe(true);
    expect(a.tamed && b.tamed).toBeTruthy();
    expect(g.objectives.has('domesticar')).toBe(true);
    a.tamed!.love = 0;
    b.tamed!.love = 0;
    a.tamed!.fed = 0;
    g.feedAnimal(a);
    expect(g.objectives.has('cria')).toBe(true);
    const babies = g.mobs.filter((m) => m.tamed && m.tamed.grow > 0);
    expect(babies).toHaveLength(1);
    // produção quando alimentada
    a.tamed!.prod = 0.5;
    tick(g, 1);
    expect(g.drops.some((d) => d.stack.id === 'la') || g.inventory.count('la') > 0).toBe(true);
    // animais domesticados persistem no save
    const g2 = deserialize(JSON.parse(JSON.stringify(serialize(g))));
    expect(g2.mobs.filter((m) => m.tamed)).toHaveLength(3);
    expect(DAY_LENGTH).toBeGreaterThan(0);
  });
});

describe('Ato II: máquinas e Forja', () => {
  it('fundidor rúnico só funciona com a Forja nível 2 dentro do Nexus', () => {
    const g = new Game(11);
    g.devReactivate();
    // fundidor em (2,1) com baús em (1,1) e (3,1)
    g.world.setObj(SURFACE, 1, 1, O.CHEST);
    g.world.setObj(SURFACE, 2, 1, O.AUTO_SMELTER);
    g.world.setObj(SURFACE, 3, 1, O.CHEST);
    g.world.chests.set('0:1:1', [{ id: 'minerio_ferro', count: 4 }, { id: 'carvao', count: 2 }, ...new Array(16).fill(null)]);
    g.world.chests.set('0:3:1', new Array(18).fill(null));
    tick(g, 5);
    expect(g.world.chests.get('0:3:1')!.some((s) => s)).toBe(false);
    expect(g.machineStatus(2, 1)).toBe('off');
    g.inventory.add({ id: 'coracao_guardiao', count: 1 });
    expect(g.evolveForge()).toBe(true);
    expect(g.nexusRadius()).toBe(13);
    tick(g, 12);
    const out = g.world.chests.get('0:3:1')!.find((s) => s?.id === 'lingote_ferro');
    expect(out?.count).toBe(2);
  });
});

describe('Ato II: Guardião do Nexus', () => {
  it('ergue escudo com núcleos, fica atordoado quando caem e solta o Coração', () => {
    const g = new Game(12);
    g.devReactivate();
    g.dev.god = true;
    g.inventory.add({ id: 'selo_guardiao', count: 1 });
    expect(g.summonGuardian()).toBe(true);
    const boss = g.guardian()!;
    expect(boss).toBeTruthy();
    g.damageMob(boss, 400, 0, 0);
    tick(g, 0.1);
    expect(boss.boss!.shield).toBe(true);
    const cores = g.mobs.filter((m) => m.def.id === 'nucleo_guardiao');
    expect(cores).toHaveLength(3);
    const hp = boss.hp;
    g.damageMob(boss, 100, 0, 0);
    expect(boss.hp).toBe(hp);
    for (const c of cores) g.damageMob(c, 999, 0, 0);
    tick(g, 0.1);
    expect(boss.boss!.shield).toBe(false);
    expect(boss.boss!.stun).toBeGreaterThan(0);
    g.damageMob(boss, 9999, 0, 0);
    expect(g.guardian()).toBeNull();
    expect(g.objectives.has('guardiao')).toBe(true);
    expect(g.drops.some((d) => d.stack.id === 'coracao_guardiao')).toBe(true);
  });

  it('devolve o selo se o jogador cair durante a luta', () => {
    const g = new Game(13);
    g.devReactivate();
    g.inventory.add({ id: 'selo_guardiao', count: 1 });
    g.summonGuardian();
    g.damagePlayer(999, g.player.x + 1, g.player.y);
    expect(g.guardian()).toBeNull();
    expect(g.inventory.count('selo_guardiao')).toBe(1);
  });

  it('o Ato II começa após reativar a Forja e repelir uma invasão', () => {
    const g = new Game(14);
    g.objectives.add('forja');
    g.objectives.add('invasao');
    tick(g, 1.1);
    expect(g.act).toBe(2);
    expect(g.currentObjectives()[0].id).toBe('domesticar');
  });
});
