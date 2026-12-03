import { Game } from './game';
import type { ItemStack } from './gear';
import { getNextUid, setNextUid } from './gear';
import type { Crop } from '../world/world';
import type { Bag, Tamed } from './entities';
import { CREATURES } from '../content/creatures';
import { hasItem } from '../content/items';

export const SAVE_VERSION = 8;
export const SAVE_KEY = 'forja-de-avarra:save';

export interface SavedAnimal {
  def: string;
  x: number;
  y: number;
  layer: number;
  hp: number;
  tamed: Tamed;
}

export interface SavedDrop {
  x: number;
  y: number;
  layer: number;
  stack: ItemStack;
}

/** v8: itens no chão e campos das fases de reconciliação (opcionais). */
export interface SaveV8 extends Omit<SaveV7, 'version'> {
  version: 8;
  drops: SavedDrop[];
  extra?: Record<string, unknown>;
}

export interface SaveV7 extends Omit<SaveV6, 'version'> {
  version: 7;
  altarsDone: string[];
  sanctuaryOpen: boolean;
  sovereignDefeated: boolean;
  campaignComplete: boolean;
  anchor: { layer: number; x: number; y: number } | null;
}

export interface SaveV6 extends Omit<SaveV5, 'version'> {
  version: 6;
  destroyedFoci: string[];
  knightDefeated: boolean;
}

export interface SaveV5 extends Omit<SaveV4, 'version'> {
  version: 5;
  titanDefeated: boolean;
  matriarchDay: number;
  lore: number[];
}

export interface SaveV4 extends Omit<SaveV3, 'version'> {
  version: 4;
  act: number;
  bossDefeated: boolean;
  animals: SavedAnimal[];
}

export interface SaveV3 extends Omit<SaveV2, 'version'> {
  version: 3;
  equipment: (ItemStack | null)[];
}

export interface SaveV2 {
  version: 2;
  seed: number;
  savedAt: number;
  time: { day: number; hour: number };
  player: { x: number; y: number; layer: number; hp: number; selected: number };
  inventory: (ItemStack | null)[];
  diffs: [string, [number, number][]][];
  chests: [string, (ItemStack | null)[]][];
  crops: [string, Crop][];
  explored: [string, string][];
  bestiary: Game['bestiary'];
  forge: Game['forge'];
  defense: Game['defense'];
  objectives: string[];
  bags: Bag[];
  nextUid: number;
}

/** Formato antigo (v1): sem bestiário, forja como booleano. */
export interface SaveV1 {
  version: 1;
  seed: number;
  time: { day: number; hour: number };
  player: { x: number; y: number; layer: number; hp: number };
  inventory: (ItemStack | null)[];
  diffs: [string, [number, number][]][];
  chests: [string, (ItemStack | null)[]][];
  crops: [string, Crop][];
  forgeActive: boolean;
  objectives: string[];
}

type AnySave = SaveV1 | SaveV2 | SaveV3 | SaveV4 | SaveV5 | SaveV6 | SaveV7 | SaveV8;

const toB64 = (u: Uint8Array) => {
  let s = '';
  for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]);
  return btoa(s);
};
const fromB64 = (s: string) => {
  const b = atob(s);
  const u = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  return u;
};

export function migrate(data: AnySave): SaveV8 {
  let d: AnySave = data;
  if (d.version === 1) {
    const v1 = d;
    d = {
      version: 2,
      seed: v1.seed,
      savedAt: Date.now(),
      time: v1.time,
      player: { ...v1.player, selected: 0 },
      inventory: v1.inventory,
      diffs: v1.diffs,
      chests: v1.chests,
      crops: v1.crops,
      explored: [],
      bestiary: {},
      forge: { active: v1.forgeActive, nexusHp: 300, nexusMax: 300, weakened: false, activatedDay: v1.forgeActive ? v1.time.day : 0, level: 1 },
      defense: { wave: 0, nextDay: v1.time.day + 1, warned: false, active: false, enabled: false },
      objectives: v1.objectives,
      bags: [],
      nextUid: 1 + Math.max(0, ...v1.inventory.map((s) => s?.gear?.uid ?? 0)),
    };
  }
  if (d.version === 2) d = { ...d, version: 3, equipment: [null, null, null] };
  if (d.version === 3) {
    const act = d.objectives.includes('forja') && d.objectives.includes('invasao') ? 2 : 1;
    d = { ...d, version: 4, act, bossDefeated: false, animals: [], forge: { ...d.forge, level: d.forge.level ?? 1 } };
  }
  if (d.version === 4) d = { ...d, version: 5, titanDefeated: false, matriarchDay: 0, lore: [] };
  if (d.version === 5) d = { ...d, version: 6, destroyedFoci: [], knightDefeated: false };
  if (d.version === 6) d = { ...d, version: 7, altarsDone: [], sanctuaryOpen: false, sovereignDefeated: false, campaignComplete: false, anchor: null };
  if (d.version === 7) d = { ...d, version: 8, drops: [] };
  if (d.version !== SAVE_VERSION) throw new Error(`Versão de save não suportada: ${(d as { version: number }).version}`);
  return d;
}

export function serialize(g: Game): SaveV8 {
  // um chefe em andamento não é salvo: o item de invocação volta ao inventário salvo
  const inventory: (ItemStack | null)[] = g.inventory.slots.map((s) => (s ? (s.gear ? { ...s, gear: { ...s.gear } } : { ...s }) : null));
  const refund: ItemStack[] = [];
  for (const m of g.mobs) {
    if (!m.def.boss) continue;
    if (m.echo) refund.push({ id: 'po_arcano', count: 5 });
    else if (m.def.id === 'guardiao') refund.push({ id: 'selo_guardiao', count: 1 });
  }
  for (const r of refund) {
    const same = inventory.find((s) => s && s.id === r.id && !s.gear);
    if (same) same.count += r.count;
    else {
      const i = inventory.indexOf(null);
      if (i >= 0) inventory[i] = r;
    }
  }
  return {
    version: 8,
    drops: g.drops.filter((d) => d.stack.count > 0).map((d) => ({ x: d.x, y: d.y, layer: d.layer, stack: d.stack })),
    extra: g.saveExtra(),
    altarsDone: [...g.altarsDone],
    sanctuaryOpen: g.sanctuaryOpen,
    sovereignDefeated: g.sovereignDefeated,
    campaignComplete: g.campaignComplete,
    anchor: g.anchor,
    destroyedFoci: [...g.destroyedFoci],
    knightDefeated: g.knightDefeated,
    titanDefeated: g.titanDefeated,
    matriarchDay: g.matriarchDay,
    lore: [...g.lore],
    act: g.act,
    bossDefeated: g.bossDefeated,
    animals: g.mobs.filter((m) => m.tamed).map((m) => ({ def: m.def.id, x: m.x, y: m.y, layer: m.layer, hp: m.hp, tamed: { ...m.tamed! } })),
    equipment: g.equipment,
    seed: g.seed,
    savedAt: Date.now(),
    time: { ...g.time },
    player: { x: g.player.x, y: g.player.y, layer: g.player.layer, hp: g.player.hp, selected: g.player.selected },
    inventory,
    diffs: [...g.world.diffs].map(([k, m]) => [k, [...m]]),
    chests: [...g.world.chests],
    crops: [...g.world.crops],
    explored: [...g.world.explored].map(([k, u]) => [k, toB64(u)]),
    bestiary: g.bestiary,
    forge: { ...g.forge },
    defense: { ...g.defense, active: false, warned: false },
    objectives: [...g.objectives],
    bags: g.bags,
    nextUid: getNextUid(),
  };
}

const validStack = (s: ItemStack | null) => (s && hasItem(s.id) ? s : null);

export function deserialize(raw: AnySave): Game {
  const d = migrate(raw);
  const g = new Game(d.seed);
  g.time = { ...d.time };
  Object.assign(g.player, { x: d.player.x, y: d.player.y, layer: d.player.layer, hp: d.player.hp, selected: d.player.selected });
  g.inventory.slots = d.inventory.map(validStack);
  g.equipment = [0, 1, 2].map((i) => validStack(d.equipment[i] ?? null));
  g.act = d.act;
  g.bossDefeated = d.bossDefeated;
  g.titanDefeated = d.titanDefeated;
  g.matriarchDay = d.matriarchDay;
  g.lore = new Set(d.lore);
  g.destroyedFoci = new Set(d.destroyedFoci);
  g.knightDefeated = d.knightDefeated;
  g.altarsDone = new Set(d.altarsDone);
  g.sanctuaryOpen = d.sanctuaryOpen;
  g.sovereignDefeated = d.sovereignDefeated;
  g.campaignComplete = d.campaignComplete;
  g.anchor = d.anchor;
  for (const a of d.animals) {
    const def = CREATURES[a.def];
    if (!def) continue;
    const m = g.spawnMob(def, a.x, a.y, a.layer);
    m.hp = a.hp;
    m.tamed = { ...a.tamed };
  }
  while (g.inventory.slots.length < g.inventory.size) g.inventory.slots.push(null);
  for (const [k, entries] of d.diffs) g.world.diffs.set(k, new Map(entries));
  for (const [k, slots] of d.chests) g.world.chests.set(k, slots.map(validStack));
  for (const [k, c] of d.crops) g.world.crops.set(k, c);
  for (const [k, b] of d.explored) g.world.explored.set(k, fromB64(b));
  for (const [id, b] of Object.entries(d.bestiary)) if (g.bestiary[id]) g.bestiary[id] = b;
  g.forge = { ...g.forge, ...d.forge };
  g.defense = { ...g.defense, ...d.defense };
  g.objectives = new Set(d.objectives);
  g.bags = d.bags;
  for (const dr of d.drops) {
    const st = validStack(dr.stack);
    if (st) g.drops.push({ x: dr.x, y: dr.y, layer: dr.layer, stack: st, age: 1, z: 0, vz: 0 });
  }
  if (d.extra) g.loadExtra(d.extra);
  setNextUid(d.nextUid);
  g.cam.x = g.player.x;
  g.cam.y = g.player.y;
  return g;
}

export function saveToStorage(g: Game): boolean {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(serialize(g)));
    return true;
  } catch {
    return false;
  }
}

export function loadFromStorage(): Game | null {
  try {
    const s = localStorage.getItem(SAVE_KEY);
    if (!s) return null;
    return deserialize(JSON.parse(s));
  } catch (e) {
    console.warn('Falha ao carregar save', e);
    return null;
  }
}

export function hasSave(): { day: number; savedAt: number } | null {
  try {
    const s = localStorage.getItem(SAVE_KEY);
    if (!s) return null;
    const d = JSON.parse(s);
    return { day: d.time?.day ?? 1, savedAt: d.savedAt ?? 0 };
  } catch {
    return null;
  }
}

export function deleteSave() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    /* ignore */
  }
}
