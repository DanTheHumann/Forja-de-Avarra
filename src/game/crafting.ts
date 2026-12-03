import type { Recipe, Station } from '../content/recipes';
import { item } from '../content/items';
import type { Cost } from './gear';

/** Fonte de ingredientes: o inventário ou a rede de baús do Armazém Rúnico. */
export interface ItemSource {
  count(id: string): number;
  removeAll(costs: Cost[], times?: number): boolean;
}
import { createGear, type ItemStack } from './gear';
import type { Rng } from '../engine/rng';

export function maxCraftable(recipe: Recipe, inv: ItemSource): number {
  let max = Infinity;
  for (const i of recipe.ins) max = Math.min(max, Math.floor(inv.count(i.id) / i.count));
  return max === Infinity ? 0 : max;
}

export function recipeAvailable(recipe: Recipe, stations: Set<Station>): boolean {
  return recipe.station === 'hand' || stations.has(recipe.station);
}

/** Fabrica `times` vezes. Retorna os itens produzidos (ainda não adicionados ao inventário). */
export function craft(recipe: Recipe, inv: ItemSource, times: number, rng: Rng): ItemStack[] | null {
  times = Math.floor(times);
  if (times <= 0 || maxCraftable(recipe, inv) < times) return null;
  inv.removeAll(recipe.ins, times);
  const d = item(recipe.out);
  if (d.gear) {
    const out: ItemStack[] = [];
    for (let i = 0; i < times * recipe.count; i++) out.push(createGear(recipe.out, rng));
    return out;
  }
  return [{ id: recipe.out, count: recipe.count * times }];
}
