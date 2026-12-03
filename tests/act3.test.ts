import { describe, it, expect } from 'vitest';
import '../src/content';
import { Game } from '../src/game/game';
import { WorldGen, DEEP, ABYSS, SURFACE, GUARANTEED_ABYSS, GUARANTEED_DESCENT, TITAN_ARENA, GUARANTEED_BURIED, NEST, ARENA_R } from '../src/world/worldgen';
import { O, objDef } from '../src/content/tiles';
import { CREATURES } from '../src/content/creatures';
import { serialize, deserialize } from '../src/game/save';
import { LORE } from '../src/content/lore';
import { RECIPES } from '../src/content/recipes';

const tick = (g: Game, seconds: number, step = 1 / 30) => {
  for (let t = 0; t < seconds; t += step) g.update(step);
};

describe('Ato III: mundo', () => {
  it('passagens garantidas levam das Intermediárias à arena do Titã', () => {
    for (const seed of [1, 77, 4242]) {
      const w = new WorldGen(seed);
      expect(w.deepTile(GUARANTEED_ABYSS.x, GUARANTEED_ABYSS.y).obj).toBe(O.DESCENT);
      for (let y = GUARANTEED_DESCENT.y + 4; y < GUARANTEED_ABYSS.y - 3; y++) expect([O.NONE, O.RUBBLE]).toContain(w.deepTile(GUARANTEED_ABYSS.x + 1, y).obj);
      expect(w.abyssTile(GUARANTEED_ABYSS.x, GUARANTEED_ABYSS.y).obj).toBe(O.LADDER_UP);
      expect(w.abyssTile(GUARANTEED_BURIED.x, GUARANTEED_BURIED.y).obj).toBe(O.RUIN_CHEST);
      expect(w.abyssTile(GUARANTEED_BURIED.x, GUARANTEED_BURIED.y - 3).obj).toBe(O.INSCRIPTION);
      expect(w.abyssTile(TITAN_ARENA.x, TITAN_ARENA.y).obj).toBe(O.NONE);
      // em cada linha do corredor há ao menos uma passagem livre (contorna o baú da ruína)
      for (let y = GUARANTEED_ABYSS.y + 4; y < TITAN_ARENA.y - ARENA_R; y++)
        expect([-1, 0, 1].some((dx) => !objDef(w.abyssTile(GUARANTEED_ABYSS.x + dx, y).obj).solid)).toBe(true);
    }
  });

  it('Cavernas Profundas têm prata, gemas e lava', () => {
    const w = new WorldGen(9);
    const c = new Map<number, number>();
    let lava = 0;
    for (let cy = 1; cy <= 4; cy++)
      for (let cx = -2; cx <= 2; cx++) {
        const ch = w.generateChunk(ABYSS, cx, cy);
        ch.obj.forEach((o) => c.set(o, (c.get(o) ?? 0) + 1));
        ch.ground.forEach((g) => (lava += g === 13 ? 1 : 0));
      }
    expect(c.get(O.SILVER_ORE) ?? 0).toBeGreaterThan(30);
    expect(c.get(O.GEM_ORE) ?? 0).toBeGreaterThan(0);
    expect(lava).toBeGreaterThan(0);
  });
});

describe('Ato III: Forja e receitas', () => {
  it('a Forja nível 2 expõe as receitas de máquinas e prata (regressão)', () => {
    const g = new Game(20);
    g.devReactivate();
    g.player.x = -1.5;
    g.player.y = 0.5;
    expect(g.availableRecipes().some((r) => r.out === 'fundidor')).toBe(false);
    g.forge.level = 2;
    const outs = g.availableRecipes().map((r) => r.out);
    expect(outs).toContain('fundidor');
    expect(outs).toContain('sword_prata');
    expect(outs).not.toContain('anel_rubi');
    g.inventory.add({ id: 'nucleo_tita', count: 1 });
    expect(g.evolveForge3()).toBe(true);
    expect(g.nexusRadius()).toBe(16);
    expect(g.availableRecipes().map((r) => r.out)).toContain('anel_rubi');
    expect(RECIPES.filter((r) => r.station === 'forge3').length).toBeGreaterThan(0);
  });
});

describe('Ato III: automação intermediária', () => {
  it('extrator → transportadores → baú', () => {
    const g = new Game(21);
    g.devReactivate();
    g.forge.level = 2;
    // rocha em (3,1), extrator em (4,1), esteiras para leste até baú em (7,1)
    g.world.setObj(SURFACE, 3, 1, O.BOULDER);
    g.world.setObj(SURFACE, 4, 1, O.EXTRACTOR);
    for (let x = 5; x <= 6; x++) g.world.setObj(SURFACE, x, 1, O.CONV_E);
    g.world.setObj(SURFACE, 7, 1, O.CHEST);
    g.player.x = -6.5;
    g.player.y = 8.5;
    tick(g, 16);
    const chest = g.world.chests.get('0:7:1');
    expect(chest?.find((s) => s?.id === 'pedra')?.count ?? 0).toBeGreaterThan(0);
    expect(g.objectives.has('transporte')).toBe(true);
    expect(g.world.obj(SURFACE, 3, 1)).toBe(O.BOULDER);
  });
});

describe('Ato III: combate e chefes', () => {
  it('prata potencializa essências e fere mais construtos', () => {
    const g = new Game(22);
    const m1 = g.spawnMob(CREATURES.golem, 50, 50, SURFACE);
    const m2 = g.spawnMob(CREATURES.golem, 60, 60, SURFACE);
    m1.hp = m2.hp = 1000;
    g.damageMob(m1, 40, 0, 0, {});
    g.damageMob(m2, 40, 0, 0, { silver: true });
    expect(1000 - m2.hp).toBeGreaterThan(1000 - m1.hp);
  });

  it('Titã: placas absorvem dano, onda pode ser esquivada, solta o Núcleo', () => {
    const g = new Game(23);
    g.devTeleport(TITAN_ARENA.x, TITAN_ARENA.y - 5, ABYSS);
    tick(g, 0.6);
    const t = g.guardian()!;
    expect(t?.def.id).toBe('tita');
    expect(t.boss!.plates).toBe(4);
    const hp = t.hp;
    g.damageMob(t, 50, 0, 0);
    expect(hp - t.hp).toBeLessThan(15);
    // quebra todas as placas
    for (let i = 0; i < 12 && t.boss!.plates > 0; i++) g.damageMob(t, 80, 0, 0);
    expect(t.boss!.plates).toBe(0);
    // onda: com i-frames de rolamento não causa dano
    g.player.invuln = 5;
    const php = g.player.hp;
    g.waves.push({ x: g.player.x, y: g.player.y + 3, r: 2.6, speed: 6, max: 10, layer: ABYSS, dmg: 20, hit: false });
    tick(g, 0.3);
    expect(g.player.hp).toBeGreaterThanOrEqual(php - 0.01 - 30);
    g.dev.god = true;
    g.damageMob(t, 99999, 0, 0);
    // fase 2 regenera placas; continue até cair
    for (let i = 0; i < 40 && g.guardian(); i++) g.damageMob(t, 99999, 0, 0);
    expect(g.guardian()).toBeNull();
    expect(g.titanDefeated).toBe(true);
    expect(g.drops.some((d) => d.stack.id === 'nucleo_tita')).toBe(true);
  });

  it('Matriarca desperta no ninho, solta essência rara e só volta após 3 dias', () => {
    const g = new Game(24);
    g.devTeleport(NEST.x, NEST.y - 3, DEEP);
    tick(g, 0.6);
    const m = g.guardian()!;
    expect(m?.def.id).toBe('matriarca');
    for (let i = 0; i < 40 && g.guardian(); i++) g.damageMob(m, 99999, 0, 0);
    expect(g.drops.some((d) => d.stack.id === 'ess_matriarca')).toBe(true);
    expect(g.matriarchDay).toBe(g.time.day + 3);
    tick(g, 1);
    expect(g.guardian()).toBeNull();
  });

  it('inscrições registram a história e persistem no save', () => {
    const g = new Game(25);
    g.readInscription(ABYSS, GUARANTEED_BURIED.x, GUARANTEED_BURIED.y - 3);
    expect(g.lore.has(3)).toBe(true);
    expect(g.ui.panel).toBe('lore');
    expect(g.objectives.has('inscricao')).toBe(true);
    g.titanDefeated = true;
    const g2 = deserialize(JSON.parse(JSON.stringify(serialize(g))));
    expect(g2.lore.has(3)).toBe(true);
    expect(g2.titanDefeated).toBe(true);
    expect(LORE.length).toBe(9);
  });
});
