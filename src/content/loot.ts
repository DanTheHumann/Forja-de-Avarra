import type { GearCategory, MaterialId, Rarity } from './items';

export interface LootTable {
  gearRolls: [number, number];
  gearCategories: [GearCategory, number][];
  materials: [MaterialId, number][];
  rarities: [Rarity, number][];
  extras: { item: string; min: number; max: number; chance: number }[];
}

export const LOOT: Record<'ruin' | 'cave', LootTable> = {
  ruin: {
    gearRolls: [1, 2],
    gearCategories: [['sword', 4], ['spear', 3], ['bow', 3], ['chakram', 2], ['flail', 2], ['pickaxe', 2], ['axe', 2]],
    materials: [['madeira', 30], ['pedra', 45], ['cobre', 25]],
    rarities: [['comum', 50], ['incomum', 35], ['raro', 15]],
    extras: [
      { item: 'flecha', min: 10, max: 25, chance: 0.6 },
      { item: 'carvao', min: 2, max: 6, chance: 0.5 },
      { item: 'tocha', min: 2, max: 5, chance: 0.5 },
      { item: 'semente_baga', min: 1, max: 3, chance: 0.4 },
      { item: 'nucleo_runico', min: 1, max: 1, chance: 0.35 },
      { item: 'po_arcano', min: 1, max: 3, chance: 0.3 },
      { item: 'botas_ligeiras', min: 1, max: 1, chance: 0.08 },
      { item: 'anel_ima', min: 1, max: 1, chance: 0.06 },
    ],
  },
  cave: {
    gearRolls: [1, 1],
    gearCategories: [['sword', 3], ['spear', 3], ['bow', 2], ['rapier', 2], ['chakram', 2], ['flail', 2], ['pickaxe', 3]],
    materials: [['pedra', 40], ['cobre', 50], ['ferro', 10]],
    rarities: [['comum', 40], ['incomum', 40], ['raro', 20]],
    extras: [
      { item: 'minerio_cobre', min: 3, max: 8, chance: 0.6 },
      { item: 'carvao', min: 3, max: 8, chance: 0.6 },
      { item: 'po_arcano', min: 1, max: 4, chance: 0.5 },
      { item: 'lingote_cobre', min: 1, max: 3, chance: 0.3 },
      { item: 'nucleo_runico', min: 1, max: 1, chance: 0.15 },
      { item: 'lanterna_cristal', min: 1, max: 1, chance: 0.08 },
      { item: 'amuleto_antidoto', min: 1, max: 1, chance: 0.05 },
    ],
  },
};
