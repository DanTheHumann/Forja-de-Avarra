import { CATEGORIES, MATERIALS, item, type GearCategory, type MaterialId, type Rarity, RARITY_INFO } from '../content/items';
import { modifier, rollModifier } from '../content/modifiers';
import { essence, essenceItemId } from '../content/essences';
import { RECIPES } from '../content/recipes';
import type { Rng } from '../engine/rng';

export interface Gear {
  uid: number;
  material: MaterialId;
  rarity: Rarity;
  modifier: string | null;
  durability: number;
  maxDurability: number;
  essence: string | null;
}

export interface ItemStack {
  id: string;
  count: number;
  gear?: Gear;
  fav?: boolean;
}

let nextUid = 1;
export const getNextUid = () => nextUid;
export const setNextUid = (n: number) => {
  nextUid = Math.max(1, n);
};

export function maxDurabilityFor(cat: GearCategory, mat: MaterialId, modId: string | null): number {
  const md = modifier(modId);
  return Math.round(MATERIALS[mat].durability * CATEGORIES[cat].durabilityMul * (1 + (md?.stats.dur ?? 0)));
}

export function createGear(itemId: string, rng: Rng, opts: { rarity?: Rarity; worn?: boolean; modifier?: string | null } = {}): ItemStack {
  const d = item(itemId);
  if (!d.gear) return { id: itemId, count: 1 };
  const rarity = opts.rarity ?? rng.weighted<Rarity>([['comum', 80], ['incomum', 17], ['raro', 3]]);
  const mod = opts.modifier !== undefined ? opts.modifier : rollModifier(d.gear.category, rarity, rng);
  const max = maxDurabilityFor(d.gear.category, d.gear.material, mod);
  const durability = opts.worn ? Math.max(1, Math.round(max * rng.range(0.25, 0.6))) : max;
  return { id: itemId, count: 1, gear: { uid: nextUid++, material: d.gear.material, rarity, modifier: mod, durability, maxDurability: max, essence: null } };
}

export interface GearStats {
  category: GearCategory;
  material: MaterialId;
  damage: number;
  cooldown: number;
  critChance: number;
  critMult: number;
  knockback: number;
  projectileSpeed: number;
  range: number;
  arc: number;
  toolPower: number;
  broken: boolean;
}

export function gearStats(stack: ItemStack): GearStats | null {
  const d = item(stack.id);
  if (!d.gear || !stack.gear) return null;
  const c = CATEGORIES[d.gear.category];
  const mat = MATERIALS[stack.gear.material];
  const s = modifier(stack.gear.modifier)?.stats ?? {};
  const ess = essence(stack.gear.essence);
  let toolPower = d.gear.category === 'pickaxe' || d.gear.category === 'axe' ? mat.toolPower : 0;
  if (ess?.effect === 'beetle') toolPower += 1;
  return {
    category: d.gear.category,
    material: stack.gear.material,
    damage: Math.max(1, Math.round(c.baseDamage * mat.dmgMul * (1 + (s.dmg ?? 0)))),
    cooldown: c.cooldown / (mat.speedMul * (1 + (s.spd ?? 0))),
    critChance: 0.04 + (d.gear.category === 'rapier' ? 0.06 : 0) + (s.crit ?? 0),
    critMult: 1.75,
    knockback: c.knockback * (1 + (s.kb ?? 0)),
    projectileSpeed: (c.projectileSpeed ?? 0) * (1 + (s.vel ?? 0)),
    range: c.range,
    arc: c.arc,
    toolPower,
    broken: stack.gear.durability <= 0,
  };
}

const feminize = (adj: string) => (adj.endsWith('o') ? adj.slice(0, -1) + 'a' : adj);

export function displayName(stack: ItemStack): string {
  const d = item(stack.id);
  if (!d.gear || !stack.gear) return d.name;
  const md = modifier(stack.gear.modifier);
  if (!md) return d.name;
  const adj = CATEGORIES[d.gear.category].fem ? feminize(md.name) : md.name;
  return `${d.name} ${adj}`;
}

export const rarityColor = (stack: ItemStack) => (stack.gear ? RARITY_INFO[stack.gear.rarity].color : '#e8e8e8');

export interface Cost {
  id: string;
  count: number;
}

export function repairCost(stack: ItemStack): Cost[] | null {
  const g = stack.gear;
  if (!g || g.durability >= g.maxDurability) return null;
  const missing = 1 - g.durability / g.maxDurability;
  const n = Math.max(1, Math.ceil(missing * 6));
  return [{ id: MATERIALS[g.material].repairItem, count: n }];
}

/** Reparo mágico: restaura durabilidade, preservando modificador e essência. */
export function applyRepair(stack: ItemStack) {
  if (stack.gear) stack.gear.durability = stack.gear.maxDurability;
}

export function recycleResult(stack: ItemStack): Cost[] {
  const g = stack.gear;
  const out = new Map<string, number>();
  const recipe = RECIPES.find((r) => r.out === stack.id);
  const frac = g ? 0.35 + 0.25 * (g.durability / g.maxDurability) : 0.5;
  if (recipe) {
    for (const i of recipe.ins) {
      const n = Math.floor(i.count * frac);
      if (n > 0) out.set(i.id, n);
    }
  }
  if (g && out.size === 0) out.set(MATERIALS[g.material].repairItem, 2);
  if (g?.rarity === 'incomum') out.set('po_arcano', (out.get('po_arcano') ?? 0) + 1);
  if (g?.rarity === 'raro') out.set('po_arcano', (out.get('po_arcano') ?? 0) + 3);
  return [...out].map(([id, count]) => ({ id, count }));
}

export function reforgeCost(stack: ItemStack): Cost[] | null {
  const g = stack.gear;
  if (!g) return null;
  const dust = g.rarity === 'comum' ? 2 : g.rarity === 'incomum' ? 3 : 4;
  return [{ id: 'po_arcano', count: dust }, { id: MATERIALS[g.material].repairItem, count: 1 }];
}

export function applyReforge(stack: ItemStack, rng: Rng) {
  const g = stack.gear;
  const d = item(stack.id);
  if (!g || !d.gear) return;
  const frac = g.durability / g.maxDurability;
  g.modifier = rollModifier(d.gear.category, g.rarity, rng);
  g.maxDurability = maxDurabilityFor(d.gear.category, g.material, g.modifier);
  g.durability = Math.round(g.maxDurability * frac);
}

export function canInsertEssence(stack: ItemStack, essenceId: string): boolean {
  const d = item(stack.id);
  const e = essence(essenceId);
  return !!(d.gear && stack.gear && e && e.compatible.includes(d.gear.category));
}

/** Insere essência; devolve a essência anterior (se houver) como id de item. */
export function insertEssence(stack: ItemStack, essenceId: string): string | null {
  if (!stack.gear || !canInsertEssence(stack, essenceId)) throw new Error('Essência incompatível');
  const prev = stack.gear.essence;
  stack.gear.essence = essenceId;
  return prev ? essenceItemId(prev) : null;
}

export function removeEssence(stack: ItemStack): string | null {
  if (!stack.gear?.essence) return null;
  const id = essenceItemId(stack.gear.essence);
  stack.gear.essence = null;
  return id;
}

export function cloneStack(s: ItemStack): ItemStack {
  return { ...s, gear: s.gear ? { ...s.gear } : undefined };
}
