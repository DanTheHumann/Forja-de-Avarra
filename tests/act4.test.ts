import { describe, it, expect } from 'vitest';
import '../src/content';
import { Game, FORGE4_COST } from '../src/game/game';
import { WorldGen, SURFACE, ABYSS, GUARANTEED_CRYSTAL, GUARANTEED_KEEP, GUARANTEED_FOCI, KEEP_R } from '../src/world/worldgen';
import { O, G } from '../src/content/tiles';
import { CREATURES } from '../src/content/creatures';
import { createGear } from '../src/game/gear';
import { Rng } from '../src/engine/rng';
import { serialize, deserialize } from '../src/game/save';

const tick = (g: Game, seconds: number, step = 1 / 30) => {
  for (let t = 0; t < seconds; t += step) g.update(step);
};

const forge4 = (seed: number) => {
  const g = new Game(seed);
  g.devReactivate();
  g.forge.level = 3;
  for (const c of FORGE4_COST) g.inventory.add({ id: c.id, count: c.count });
  expect(g.evolveForge4()).toBe(true);
  return g;
};

describe('Ato IV: mundo', () => {
  it('Terras Corrompidas ao sul, bosque de cristal garantido, fortaleza e mithril', () => {
    for (const seed of [3, 4242]) {
      const w = new WorldGen(seed);
      expect(w.biomeAt(0, 0)).not.toBe('corrupted');
      expect(w.biomeAt(0, 200)).toBe('corrupted');
      expect(w.biomeAt(GUARANTEED_CRYSTAL.x, GUARANTEED_CRYSTAL.y)).toBe('crystal');
      expect(w.surfaceTile(GUARANTEED_KEEP.x, GUARANTEED_KEEP.y + KEEP_R - 1).obj).toBe(O.INSCRIPTION);
      expect(w.loreAt(SURFACE, GUARANTEED_KEEP.x, GUARANTEED_KEEP.y + KEEP_R - 1, 7)).toBe(6);
      for (const f of GUARANTEED_FOCI) expect(w.focusFor(Math.floor(f.x / 32), Math.floor(f.y / 32))).toEqual(f);
    }
    const w = new WorldGen(8);
    let mithril = 0;
    for (let cy = 2; cy <= 5; cy++) for (let cx = -3; cx <= 3; cx++) for (const o of w.generateChunk(ABYSS, cx, cy).obj) if (o === O.MITHRIL_ORE) mithril++;
    expect(mithril).toBeGreaterThan(10);
  });
});

describe('Ato IV: Forja Etérea e automação avançada', () => {
  it('Armazém Rúnico permite fabricar com ingredientes dos baús do Nexus', () => {
    const g = forge4(30);
    g.player.x = -1.5;
    g.player.y = 0.5;
    g.world.setObj(SURFACE, 5, 2, O.CHEST);
    g.world.chests.set('0:5:2', [{ id: 'lingote_mithril', count: 10 }, { id: 'cristal_magico', count: 2 }, ...new Array(16).fill(null)]);
    const r = g.availableRecipes().find((x) => x.out === 'sword_mithril')!;
    expect(g.maxCraft(r)).toBe(0);
    g.world.setObj(SURFACE, 4, 4, O.STORAGE);
    tick(g, 3.5);
    expect(g.storageActive()).toBe(true);
    expect(g.objectives.has('armazem')).toBe(true);
    expect(g.maxCraft(r)).toBe(1);
    expect(g.craft(r, 1)).toBe(true);
    expect(g.world.chests.get('0:5:2')![0]!.count).toBe(4);
    expect(g.objectives.has('equip_mithril')).toBe(true);
  });

  it('Colheitadeira colhe, replanta e entrega no baú', () => {
    const g = forge4(31);
    g.world.set(SURFACE, 6, 1, G.TILLED, O.CROP);
    g.world.crops.set('0:6:1', { type: 'trigo', stage: 3, growth: 0 });
    g.world.setObj(SURFACE, 5, 1, O.HARVESTER);
    g.world.setObj(SURFACE, 5, 2, O.CHEST);
    g.player.x = -6.5;
    g.player.y = 8.5;
    tick(g, 4);
    expect(g.world.crops.get('0:6:1')!.stage).toBe(0);
    expect(g.world.chests.get('0:5:2')?.some((s) => s?.id === 'trigo')).toBe(true);
    expect(g.objectives.has('colheitadeira')).toBe(true);
  });

  it('torre de raios encadeia; torre de gelo deixa lento', () => {
    const g = forge4(32);
    g.dev.god = true;
    g.world.setObj(SURFACE, 3, -6, O.STORM_TOWER);
    tick(g, 0.1);
    expect(g.towerAmmoAt(3, -6)).toBe(0);
    g.towerAmmo.set('3,-6', 8); // torres gastam munição real
    const mobs = [0, 1, 2].map((i) => g.spawnMob(CREATURES.goblin, 3.5 + i * 1.5, -3, SURFACE));
    mobs.forEach((m) => (m.hp = m.maxHp = 500));
    g.player.x = -8.5;
    g.player.y = 6.5;
    tick(g, 0.5);
    expect(mobs.filter((m) => m.hp < 500).length).toBeGreaterThanOrEqual(2);
    const ice = forge4(33);
    const m = ice.spawnMob(CREATURES.goblin, 50, 50, SURFACE);
    ice.damageMob(m, 5, 0, 0, { slow: true, tower: true });
    expect(m.statuses.some((s) => s.id === 'slow')).toBe(true);
  });
});

describe('Ato IV: equipamentos especiais e corrupção', () => {
  it('Arco Prismático dispara três flechas gastando uma; Lâmina Cristalina dispara estilhaços', () => {
    const g = new Game(40);
    const bow = createGear('arco_prismatico', new Rng(1), { modifier: null });
    g.inventory.slots[0] = bow;
    g.inventory.add({ id: 'flecha', count: 5 });
    (g as any).fireBow(bow, 1);
    expect(g.projectiles.length).toBe(3);
    expect(g.inventory.count('flecha')).toBe(4);
    const g2 = new Game(41);
    const sword = createGear('lamina_cristalina', new Rng(2), { modifier: null });
    (g2 as any).startSwing('sword', sword, 0.2);
    expect(g2.projectiles.length).toBe(3);
  });

  it('solo corrompido impede regeneração; o Amuleto Purificador protege', () => {
    const g = new Game(42);
    g.devTeleport(0, 200, SURFACE);
    g.world.setGround(SURFACE, 0, 200, G.CORRUPT_GROUND);
    tick(g, 0.2);
    expect(g.player.statuses.some((s) => s.id === 'corrupcao')).toBe(true);
    expect(g.objectives.has('corrupcao')).toBe(true);
    const g2 = new Game(43);
    g2.inventory.add({ id: 'amuleto_purificador', count: 1 });
    g2.tryEquip(g2.inventory.slots.findIndex((s) => s?.id === 'amuleto_purificador'));
    g2.devTeleport(0, 200, SURFACE);
    g2.world.setGround(SURFACE, 0, 200, G.CORRUPT_GROUND);
    tick(g2, 0.2);
    expect(g2.player.statuses.some((s) => s.id === 'corrupcao')).toBe(false);
  });

  it('destruir 3 focos purifica a terra e conclui o objetivo', () => {
    const g = new Game(44);
    g.dev.god = true;
    for (const f of GUARANTEED_FOCI) {
      g.devTeleport(f.x, f.y - 6, SURFACE);
      tick(g, 0.6);
      const foco = g.mobs.find((m) => m.focusKey === `${f.x},${f.y}`);
      expect(foco).toBeTruthy();
      g.damageMob(foco!, 99999, 0, 0);
      expect(g.world.ground(SURFACE, f.x + 2, f.y)).not.toBe(G.CORRUPT_GROUND);
    }
    expect(g.destroyedFoci.size).toBe(3);
    expect(g.objectives.has('focos')).toBe(true);
    // focos destruídos não reaparecem
    g.devTeleport(GUARANTEED_FOCI[0].x, GUARANTEED_FOCI[0].y - 6, SURFACE);
    tick(g, 0.6);
    expect(g.mobs.some((m) => m.focusKey === `${GUARANTEED_FOCI[0].x},${GUARANTEED_FOCI[0].y}`)).toBe(false);
    const g2 = deserialize(JSON.parse(JSON.stringify(serialize(g))));
    expect(g2.destroyedFoci.size).toBe(3);
  });

  it('Cavaleiro bloqueia golpes frontais, aceita golpes pelas costas e solta essência', () => {
    const g = new Game(45);
    g.dev.god = true;
    g.devTeleport(GUARANTEED_KEEP.x, GUARANTEED_KEEP.y - 2, SURFACE);
    tick(g, 0.6);
    const k = g.guardian()!;
    expect(k.def.id).toBe('cavaleiro');
    k.boss!.stun = 0;
    k.boss!.attack = 'none';
    k.boss!.dirX = 0;
    k.boss!.dirY = -1; // encara o norte (onde está o jogador)
    const hp = k.hp;
    g.damageMob(k, 100, 0, 3); // golpe vindo do norte, empurrando para o sul (frontal)
    expect(k.hp).toBe(hp);
    expect(k.boss!.guardHits).toBe(1);
    g.damageMob(k, 100, 0, -3); // pelas costas
    expect(k.hp).toBeLessThan(hp);
    for (let i = 0; i < 40 && g.guardian(); i++) {
      k.boss!.stun = 1;
      g.damageMob(k, 99999, 0, 0);
    }
    expect(g.knightDefeated).toBe(true);
    expect(g.drops.some((d) => d.stack.id === 'ess_cavaleiro')).toBe(true);
  });

  it('o Ato IV começa após o Titã e a Forja nível 3', () => {
    const g = new Game(46);
    ['forja', 'invasao', 'guardiao', 'evoluir', 'tita', 'forja3'].forEach((o) => g.objectives.add(o));
    tick(g, 1.2);
    expect(g.act).toBe(4);
    expect(g.currentObjectives()[0].id).toBe('cristal');
  });
});
