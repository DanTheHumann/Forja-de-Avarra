import { describe, it, expect } from 'vitest';
import '../src/content';
import { Game, FORGE5_COST } from '../src/game/game';
import { WorldGen, SURFACE, ABYSS, ALTAR_CRYSTAL, ALTAR_ABYSS, ALTAR_CORRUPT, SANCTUARY, SANCT_R } from '../src/world/worldgen';
import { O } from '../src/content/tiles';
import { CREATURES } from '../src/content/creatures';
import { serialize, deserialize } from '../src/game/save';

const tick = (g: Game, seconds: number, step = 1 / 30) => {
  for (let t = 0; t < seconds; t += step) g.update(step);
};

describe('Ato V: mundo', () => {
  it('altares e Santuário murado com portão selado', () => {
    for (const seed of [5, 4242]) {
      const w = new WorldGen(seed);
      expect(w.surfaceTile(ALTAR_CRYSTAL.x, ALTAR_CRYSTAL.y).obj).toBe(O.ALTAR);
      expect(w.surfaceTile(ALTAR_CORRUPT.x, ALTAR_CORRUPT.y).obj).toBe(O.ALTAR);
      expect(w.abyssTile(ALTAR_ABYSS.x, ALTAR_ABYSS.y).obj).toBe(O.ALTAR);
      expect(w.surfaceTile(SANCTUARY.x, SANCTUARY.y - SANCT_R - 1).obj).toBe(O.SANCT_GATE);
      expect(w.surfaceTile(SANCTUARY.x + SANCT_R + 1, SANCTUARY.y).obj).toBe(O.SANCT_WALL);
      expect(w.surfaceTile(SANCTUARY.x, SANCTUARY.y + SANCT_R - 2).obj).toBe(O.INSCRIPTION);
      expect(w.loreAt(SURFACE, SANCTUARY.x, SANCTUARY.y + SANCT_R - 2, 9)).toBe(7);
    }
  });
});

describe('Ato V: Provações, Forja Primordial e viagem', () => {
  it('provação de três ondas concede artefato e essência extraordinária', () => {
    const g = new Game(50);
    g.dev.god = true;
    g.devTeleport(ALTAR_CRYSTAL.x, ALTAR_CRYSTAL.y + 2, SURFACE);
    g.startTrial(SURFACE, ALTAR_CRYSTAL.x, ALTAR_CRYSTAL.y);
    for (let wave = 0; wave < 3; wave++) {
      tick(g, 2.2);
      const guards = g.mobs.filter((m) => m.trial);
      expect(guards.length).toBeGreaterThan(0);
      guards.forEach((m) => g.damageMob(m, 99999, 0, 0));
    }
    tick(g, 2.5);
    expect(g.altarsDone.has('altar_cristal')).toBe(true);
    expect(g.world.obj(SURFACE, ALTAR_CRYSTAL.x, ALTAR_CRYSTAL.y)).toBe(O.ALTAR_DONE);
    expect(g.drops.some((d) => d.stack.id === 'artefato_cristal') || g.inventory.count('artefato_cristal') > 0).toBe(true);
    expect(g.drops.some((d) => d.stack.id === 'ess_fenix') || g.inventory.count('ess_fenix') > 0).toBe(true);
  });

  it('afastar-se do altar interrompe a provação', () => {
    const g = new Game(51);
    g.dev.god = true;
    g.devTeleport(ALTAR_ABYSS.x, ALTAR_ABYSS.y - 2, ABYSS);
    g.startTrial(ABYSS, ALTAR_ABYSS.x, ALTAR_ABYSS.y);
    tick(g, 2.2);
    expect(g.mobs.some((m) => m.trial)).toBe(true);
    g.player.y -= 40;
    tick(g, 0.2);
    expect(g.trial).toBeNull();
    expect(g.mobs.some((m) => m.trial)).toBe(false);
  });

  it('Forja Primordial com os 3 artefatos; âncora permite viagem rápida', () => {
    const g = new Game(52);
    g.devReactivate();
    g.forge.level = 4;
    for (const c of FORGE5_COST) g.inventory.add({ id: c.id, count: c.count });
    expect(g.evolveForge5()).toBe(true);
    expect(g.nexusRadius()).toBe(26);
    g.player.x = -1.5;
    g.player.y = 0.5;
    expect(g.availableRecipes().map((r) => r.out)).toContain('chave_santuario');
    // âncora
    g.world.setObj(SURFACE, 80, 80, O.WAYSTONE);
    (g as any).placeAnchor(SURFACE, 80, 80);
    expect(g.travelToAnchor()).toBe(true);
    expect(Math.hypot(g.player.x - 80.5, g.player.y - 81.5)).toBeLessThan(0.01);
    expect(g.objectives.has('ancora')).toBe(true);
  });
});

describe('Ato V: Santuário e Soberano', () => {
  it('o portão exige a Chave; o Soberano desperta, ergue escudo de pilares e encerra a campanha', () => {
    const g = new Game(53);
    g.dev.god = true;
    g.devTeleport(SANCTUARY.x, SANCTUARY.y - SANCT_R - 3, SURFACE);
    (g as any).openSanctuary();
    expect(g.sanctuaryOpen).toBe(false);
    g.inventory.add({ id: 'chave_santuario', count: 1 });
    (g as any).openSanctuary();
    expect(g.sanctuaryOpen).toBe(true);
    expect(g.world.obj(SURFACE, SANCTUARY.x, SANCTUARY.y - SANCT_R - 1)).toBe(O.NONE);
    g.devTeleport(SANCTUARY.x, SANCTUARY.y - 4, SURFACE);
    tick(g, 0.6);
    const s = g.guardian()!;
    expect(s.def.id).toBe('soberano');
    s.boss!.stun = 0;
    g.damageMob(s, 1400, 0, 0);
    tick(g, 0.1);
    expect(s.boss!.shield).toBe(true);
    const pillars = g.mobs.filter((m) => m.def.id === 'pilar_corrupcao');
    expect(pillars).toHaveLength(4);
    expect(g.pools.length).toBeGreaterThan(0);
    const hp = s.hp;
    g.damageMob(s, 200, 0, 0);
    expect(s.hp).toBe(hp);
    pillars.forEach((p) => g.damageMob(p, 99999, 0, 0));
    tick(g, 0.1);
    expect(s.boss!.shield).toBe(false);
    for (let i = 0; i < 40 && g.guardian(); i++) g.damageMob(s, 99999, 0, 0);
    expect(g.sovereignDefeated).toBe(true);
    expect(g.campaignComplete).toBe(true);
    expect(g.act).toBe(6);
    expect(g.ui.panel).toBe('ending');
    expect(g.lore.has(8)).toBe(true);
    expect(g.currentObjectives()[0].id).toBe('eco');
    const g2 = deserialize(JSON.parse(JSON.stringify(serialize(g))));
    expect(g2.campaignComplete).toBe(true);
    expect(g2.sanctuaryOpen).toBe(true);
  });

  it('feixes giratórios ferem quem os cruza; orbes perseguem o jogador', () => {
    const g = new Game(54);
    const s = g.spawnMob(CREATURES.soberano, g.player.x + 3, g.player.y, SURFACE);
    s.boss = (g as any).newBossState({ cx: s.x, cy: s.y });
    g.beams.push({ x: s.x, y: s.y, a: Math.PI, len: 10, t: 1, tele: 1, dur: 2, rot: 0, dmg: 18, layer: SURFACE, hitCd: 0, owner: s.uid });
    const hp = g.player.hp;
    (g as any).updateBeamsAndPools(0.05);
    expect(g.player.hp).toBeLessThan(hp);
    g.projectiles.push({ x: g.player.x + 5, y: g.player.y + 5, vx: 4, vy: 0, layer: SURFACE, dmg: 1, kb: 0, crit: false, from: 'mob', life: 3, web: false, homing: 3 });
    (g as any).updateProjectiles(0.3);
    expect(g.projectiles[0].vy).toBeLessThan(0);
  });

  it('pós-jogo: Ecos fortalecidos e essências extraordinárias', () => {
    const g = new Game(55);
    g.devReactivate();
    g.campaignComplete = true;
    g.titanDefeated = true;
    g.inventory.add({ id: 'po_arcano', count: 10 });
    expect(g.echoAvailable().map((e) => e.id)).toContain('tita');
    expect(g.summonEcho('tita')).toBe(true);
    const e = g.guardian()!;
    expect(e.echo).toBe(true);
    expect(e.maxHp).toBe(Math.round(CREATURES.tita.hp * 1.8));
    for (let i = 0; i < 60 && g.guardian(); i++) g.damageMob(e, 99999, 0, 0);
    expect(g.objectives.has('eco')).toBe(true);
    // Vazio ignora defesa; Fênix cura
    const m1 = g.spawnMob(CREATURES.golem, 200, 200, SURFACE);
    const m2 = g.spawnMob(CREATURES.golem, 210, 210, SURFACE);
    m1.hp = m2.hp = 1000;
    g.damageMob(m1, 10, 0, 0, { tower: true });
    g.damageMob(m2, 10, 0, 0, { tower: true, essence: 'vazio' });
    expect(1000 - m2.hp).toBeGreaterThan(1000 - m1.hp);
    g.player.hp = 50;
    g.damageMob(m1, 100, 0, 0, { tower: true, essence: 'fenix' });
    expect(g.player.hp).toBeGreaterThan(50);
  });

  it('o Ato V começa após purificar 3 focos e a Forja Etérea', () => {
    const g = new Game(56);
    ['forja', 'invasao', 'guardiao', 'evoluir', 'tita', 'forja3', 'focos', 'forja4'].forEach((o) => g.objectives.add(o));
    tick(g, 1.2);
    expect(g.act).toBe(5);
    expect(g.currentObjectives()[0].id).toBe('altar_cristal');
  });
});
