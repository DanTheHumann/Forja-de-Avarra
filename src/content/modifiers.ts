import type { GearCategory, Rarity } from './items';
import { Rng } from '../engine/rng';

/** Modificadores no estilo de afixos. Valores em frações (0.1 = +10%). */
export interface ModStats {
  dmg?: number;
  spd?: number;
  crit?: number;
  kb?: number;
  vel?: number;
  dur?: number;
}

export type ModGroup = 'universal' | 'melee' | 'ranged';

export interface ModifierDef {
  id: string;
  name: string;
  group: ModGroup;
  stats: ModStats;
}

const m = (id: string, name: string, group: ModGroup, stats: ModStats): ModifierDef => ({ id, name, group, stats });

export const MODIFIERS: ModifierDef[] = [
  // Universais (nunca alteram velocidade)
  m('keen', 'Afiado', 'universal', { crit: 0.03 }),
  m('superior', 'Superior', 'universal', { dmg: 0.1, crit: 0.03, kb: 0.1 }),
  m('forceful', 'Potente', 'universal', { kb: 0.15 }),
  m('broken', 'Quebrado', 'universal', { dmg: -0.3, kb: -0.2 }),
  m('damaged', 'Danificado', 'universal', { dmg: -0.15 }),
  m('shoddy', 'Malfeito', 'universal', { dmg: -0.1, kb: -0.15 }),
  m('hurtful', 'Doloroso', 'universal', { dmg: 0.1 }),
  m('strong', 'Forte', 'universal', { kb: 0.15 }),
  m('unpleasant', 'Desagradável', 'universal', { dmg: 0.05, kb: 0.15 }),
  m('weak', 'Fraco', 'universal', { kb: -0.2 }),
  m('ruthless', 'Implacável', 'universal', { dmg: 0.18, kb: -0.1 }),
  m('godly', 'Divino', 'universal', { dmg: 0.15, crit: 0.05, kb: 0.15 }),
  m('demonic', 'Demoníaco', 'universal', { dmg: 0.15, crit: 0.05 }),
  m('zealous', 'Zeloso', 'universal', { crit: 0.05 }),
  m('sturdy', 'Robusto', 'universal', { dur: 0.3 }),
  m('fragile', 'Frágil', 'universal', { dur: -0.3 }),
  m('tempered', 'Temperado', 'universal', { dmg: 0.05, dur: 0.15 }),
  // Corpo a corpo (alteram velocidade)
  m('quick', 'Rápido', 'melee', { spd: 0.1 }),
  m('deadly', 'Mortal', 'melee', { dmg: 0.1, spd: 0.1 }),
  m('agile', 'Ágil', 'melee', { spd: 0.1, crit: 0.03 }),
  m('nimble', 'Lépido', 'melee', { spd: 0.05 }),
  m('murderous', 'Assassino', 'melee', { dmg: 0.07, spd: 0.06, crit: 0.03 }),
  m('slow', 'Lento', 'melee', { spd: -0.15 }),
  m('sluggish', 'Moroso', 'melee', { spd: -0.2 }),
  m('lazy', 'Preguiçoso', 'melee', { spd: -0.08 }),
  m('annoying', 'Irritante', 'melee', { dmg: -0.2, spd: -0.15 }),
  m('nasty', 'Sórdido', 'melee', { dmg: 0.05, spd: 0.1, crit: 0.02, kb: -0.1 }),
  m('legendary', 'Lendário', 'melee', { dmg: 0.15, spd: 0.1, crit: 0.05, kb: 0.15 }),
  // Distância (arco)
  m('sighted', 'Mirado', 'ranged', { dmg: 0.1, crit: 0.03 }),
  m('rapid', 'Veloz', 'ranged', { spd: 0.15, vel: 0.1 }),
  m('hasty', 'Apressado', 'ranged', { spd: 0.1, vel: 0.15 }),
  m('intimidating', 'Intimidador', 'ranged', { dmg: 0.05, kb: 0.15 }),
  m('staunch', 'Firme', 'ranged', { dmg: 0.1, kb: 0.15 }),
  m('awful', 'Horrível', 'ranged', { dmg: -0.15, vel: -0.1, kb: -0.1 }),
  m('lethargic', 'Letárgico', 'ranged', { spd: -0.15, vel: -0.1 }),
  m('awkward', 'Desajeitado', 'ranged', { spd: -0.1, kb: -0.2 }),
  m('powerful', 'Poderoso', 'ranged', { dmg: 0.15, spd: -0.1, crit: 0.01 }),
  m('frenzying', 'Frenético', 'ranged', { dmg: -0.15, spd: 0.15 }),
  m('unreal', 'Irreal', 'ranged', { dmg: 0.15, spd: 0.1, crit: 0.05, vel: 0.1, kb: 0.15 }),
];

const BY_ID = new Map(MODIFIERS.map((x) => [x.id, x]));
export const modifier = (id: string | null | undefined): ModifierDef | null => (id ? BY_ID.get(id) ?? null : null);

/** Grupos permitidos por categoria (GDD §10.4). */
export function groupsFor(cat: GearCategory): ModGroup[] {
  switch (cat) {
    case 'sword':
    case 'rapier':
    case 'pickaxe':
    case 'axe':
      return ['universal', 'melee'];
    case 'bow':
      return ['universal', 'ranged'];
    default:
      return ['universal'];
  }
}

export const modifiersFor = (cat: GearCategory) => {
  const gs = groupsFor(cat);
  return MODIFIERS.filter((x) => gs.includes(x.group));
};

/** Pontuação de "qualidade" do modificador (positivo = bom). */
export function modScore(md: ModifierDef): number {
  const s = md.stats;
  return (s.dmg ?? 0) * 100 + (s.spd ?? 0) * 100 + (s.crit ?? 0) * 200 + (s.kb ?? 0) * 30 + (s.vel ?? 0) * 30 + (s.dur ?? 0) * 30;
}

const RARITY_BIAS: Record<Rarity, { none: number; k: number }> = {
  comum: { none: 0.25, k: -0.02 },
  incomum: { none: 0.1, k: 0.035 },
  raro: { none: 0, k: 0.08 },
};

/** Sorteia um modificador: a raridade desloca a distribuição, sem garantias. */
export function rollModifier(cat: GearCategory, rarity: Rarity, rng: Rng): string | null {
  const bias = RARITY_BIAS[rarity];
  if (rng.chance(bias.none)) return null;
  const pool = modifiersFor(cat);
  return rng.weighted(pool.map((md) => [md.id, Math.exp(modScore(md) * bias.k)] as const));
}
