import { describe, it, expect } from 'vitest';
import '../src/content';
import { Inventory } from '../src/game/inventory';
import { RECIPES } from '../src/content/recipes';
import { craft, maxCraftable } from '../src/game/crafting';
import { Rng } from '../src/engine/rng';

describe('inventário e fabricação', () => {
  it('empilha até o limite e reporta sobra', () => {
    const inv = new Inventory(2);
    expect(inv.add({ id: 'madeira', count: 150 })).toBe(0);
    expect(inv.slots[0]!.count).toBe(99);
    expect(inv.slots[1]!.count).toBe(51);
    expect(inv.add({ id: 'madeira', count: 60 })).toBe(12);
  });

  it('remove preservando favoritos quando possível', () => {
    const inv = new Inventory(3);
    inv.slots[0] = { id: 'pedra', count: 5, fav: true };
    inv.slots[1] = { id: 'pedra', count: 5 };
    inv.remove('pedra', 5);
    expect(inv.slots[0]!.count).toBe(5);
    expect(inv.slots[1]).toBeNull();
  });

  it('calcula a quantidade máxima e fabrica em lote', () => {
    const inv = new Inventory(10);
    inv.add({ id: 'minerio_cobre', count: 9 });
    inv.add({ id: 'carvao', count: 3 });
    const r = RECIPES.find((x) => x.out === 'lingote_cobre')!;
    expect(maxCraftable(r, inv)).toBe(3);
    expect(craft(r, inv, 4, new Rng(1))).toBeNull();
    const out = craft(r, inv, 3, new Rng(1))!;
    expect(out[0]).toEqual({ id: 'lingote_cobre', count: 3 });
    expect(inv.count('minerio_cobre')).toBe(3);
    expect(inv.count('carvao')).toBe(0);
  });

  it('equipamentos fabricados são individuais e têm durabilidade', () => {
    const inv = new Inventory(10);
    inv.add({ id: 'madeira', count: 30 });
    const r = RECIPES.find((x) => x.out === 'sword_madeira')!;
    const out = craft(r, inv, 2, new Rng(2))!;
    expect(out).toHaveLength(2);
    expect(out[0].gear!.uid).not.toBe(out[1].gear!.uid);
    expect(out[0].gear!.durability).toBeGreaterThan(0);
  });

  it('todas as receitas referenciam itens existentes', async () => {
    const { hasItem } = await import('../src/content/items');
    for (const r of RECIPES) {
      expect(hasItem(r.out)).toBe(true);
      for (const i of r.ins) expect(hasItem(i.id)).toBe(true);
    }
  });
});
