import { describe, it, expect } from 'vitest';
import '../src/content';
import { Rng } from '../src/engine/rng';
import { rollModifier, modifier, modScore, modifiersFor } from '../src/content/modifiers';
import {
  createGear, applyRepair, repairCost, recycleResult, insertEssence, removeEssence, canInsertEssence, gearStats, displayName, applyReforge,
} from '../src/game/gear';
import type { Rarity } from '../src/content/items';

describe('modificadores', () => {
  it('respeitam a categoria: lança só recebe universais; arco nunca recebe corpo a corpo', () => {
    const rng = new Rng(1);
    for (let i = 0; i < 2000; i++) {
      const s = modifier(rollModifier('spear', 'raro', rng));
      if (s) expect(s.group).toBe('universal');
      const b = modifier(rollModifier('bow', 'raro', rng));
      if (b) expect(b.group).not.toBe('melee');
    }
  });

  it('universais nunca alteram velocidade', () => {
    for (const m of modifiersFor('spear')) expect(m.stats.spd).toBeUndefined();
  });

  it('a raridade desloca a distribuição para melhores modificadores', () => {
    const avg = (r: Rarity) => {
      const rng = new Rng(99);
      let sum = 0;
      for (let i = 0; i < 6000; i++) {
        const m = modifier(rollModifier('sword', r, rng));
        sum += m ? modScore(m) : 0;
      }
      return sum / 6000;
    };
    const c = avg('comum');
    const u = avg('incomum');
    const r = avg('raro');
    expect(u).toBeGreaterThan(c);
    expect(r).toBeGreaterThan(u);
  });

  it('raro não garante modificador positivo', () => {
    const rng = new Rng(3);
    let negatives = 0;
    for (let i = 0; i < 4000; i++) {
      const m = modifier(rollModifier('sword', 'raro', rng));
      if (m && modScore(m) < 0) negatives++;
    }
    expect(negatives).toBeGreaterThan(0);
  });
});

describe('durabilidade, reparo e reciclagem', () => {
  it('reparo restaura durabilidade preservando modificador e essência', () => {
    const rng = new Rng(5);
    const s = createGear('sword_cobre', rng, { rarity: 'incomum', modifier: 'keen' });
    insertEssence(s, 'javaporco');
    s.gear!.durability = 0;
    expect(gearStats(s)!.broken).toBe(true);
    expect(repairCost(s)![0].id).toBe('lingote_cobre');
    applyRepair(s);
    expect(s.gear!.durability).toBe(s.gear!.maxDurability);
    expect(s.gear!.modifier).toBe('keen');
    expect(s.gear!.essence).toBe('javaporco');
    expect(repairCost(s)).toBeNull();
  });

  it('essências respeitam compatibilidade e podem ser removidas', () => {
    const rng = new Rng(6);
    const bow = createGear('bow_madeira', rng);
    expect(canInsertEssence(bow, 'aranha')).toBe(true);
    expect(canInsertEssence(bow, 'ovelhaca')).toBe(false);
    expect(() => insertEssence(bow, 'ovelhaca')).toThrow();
    expect(insertEssence(bow, 'aranha')).toBeNull();
    expect(removeEssence(bow)).toBe('ess_aranha');
    expect(bow.gear!.essence).toBeNull();
  });

  it('reciclagem devolve recursos e pó arcano por raridade', () => {
    const rng = new Rng(7);
    const s = createGear('sword_pedra', rng, { rarity: 'raro', modifier: null });
    const out = recycleResult(s);
    expect(out.find((c) => c.id === 'pedra')!.count).toBeGreaterThan(0);
    expect(out.find((c) => c.id === 'po_arcano')!.count).toBe(3);
  });

  it('reforja mantém a proporção de durabilidade', () => {
    const rng = new Rng(8);
    const s = createGear('pickaxe_pedra', rng, { modifier: null, rarity: 'comum' });
    s.gear!.durability = Math.round(s.gear!.maxDurability / 2);
    applyReforge(s, rng);
    expect(Math.abs(s.gear!.durability / s.gear!.maxDurability - 0.5)).toBeLessThan(0.02);
  });

  it('nome concorda em gênero com a categoria', () => {
    const rng = new Rng(9);
    expect(displayName(createGear('sword_cobre', rng, { modifier: 'keen' }))).toBe('Espada de Cobre Afiada');
    expect(displayName(createGear('bow_cobre', rng, { modifier: 'keen' }))).toBe('Arco de Cobre Afiado');
  });
});

describe('novas categorias de armas', () => {
  it('chakram e maça só recebem universais; rapieira aceita corpo a corpo', () => {
    const rng = new Rng(11);
    let rapierMelee = 0;
    for (let i = 0; i < 3000; i++) {
      for (const cat of ['chakram', 'flail'] as const) {
        const m = modifier(rollModifier(cat, 'raro', rng));
        if (m) expect(m.group).toBe('universal');
      }
      const r = modifier(rollModifier('rapier', 'raro', rng));
      if (r?.group === 'melee') rapierMelee++;
      if (r) expect(r.group).not.toBe('ranged');
    }
    expect(rapierMelee).toBeGreaterThan(0);
  });

  it('rapieira, chakram e maça são fabricáveis com durabilidade e stats próprios', () => {
    const rng = new Rng(12);
    for (const id of ['rapier_cobre', 'chakram_pedra', 'flail_ferro']) {
      const s = createGear(id, rng, { modifier: null });
      const st = gearStats(s)!;
      expect(s.gear!.maxDurability).toBeGreaterThan(0);
      expect(st.damage).toBeGreaterThan(0);
    }
    expect(gearStats(createGear('rapier_cobre', rng, { modifier: null }))!.critChance).toBeCloseTo(0.1);
    expect(gearStats(createGear('chakram_cobre', rng, { modifier: null }))!.projectileSpeed).toBeGreaterThan(0);
  });
});
