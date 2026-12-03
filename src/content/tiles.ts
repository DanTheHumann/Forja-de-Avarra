/** Registro de tiles (orientado a dados). Chão e objeto são camadas separadas por célula. */

export const G = {
  VOID: 0,
  GRASS: 1,
  DIRT: 2,
  SAND: 3,
  WATER: 4,
  TILLED: 5,
  TILLED_WET: 6,
  CAVE_FLOOR: 7,
  WOOD_FLOOR: 8,
  STONE_FLOOR: 9,
  FOREST_GRASS: 10,
  DEEP_FLOOR: 11,
  ABYSS_FLOOR: 12,
  LAVA: 13,
  CORRUPT_GROUND: 14,
  CRYSTAL_GRASS: 15,
  SANCT_FLOOR: 16,
} as const;

export const O = {
  NONE: 0,
  TREE: 1,
  PINE: 2,
  BUSH: 3,
  TALL_GRASS: 4,
  BOULDER: 5,
  COPPER_ROCK: 6,
  CAVE_ENTRANCE: 7,
  LADDER_UP: 8,
  CAVE_WALL: 9,
  COAL_ORE: 10,
  COPPER_ORE: 11,
  IRON_ORE: 12,
  RUIN_WALL: 13,
  CHEST: 14,
  WOOD_WALL: 15,
  STONE_WALL: 16,
  DOOR: 17,
  FENCE: 18,
  TORCH: 19,
  WORKBENCH: 20,
  FURNACE: 21,
  BARRICADE: 22,
  STRUCT: 23,
  ARROW_TOWER: 24,
  CROP: 25,
  FLOWER: 26,
  RUBBLE: 27,
  RUIN_CHEST: 28,
  IRRIGATOR: 29,
  COLLECTOR: 30,
  FEEDER: 31,
  AUTO_SMELTER: 32,
  DESCENT: 33,
  DEEP_WALL: 34,
  GEODE: 35,
  CONV_E: 36,
  CONV_S: 37,
  CONV_W: 38,
  CONV_N: 39,
  EXTRACTOR: 40,
  INSCRIPTION: 41,
  ANCIENT_WALL: 42,
  PILLAR: 43,
  WEB: 44,
  SILVER_ORE: 45,
  GEM_ORE: 46,
  ABYSS_WALL: 47,
  DEAD_TREE: 48,
  CRYSTAL_TREE: 49,
  CRYSTAL_CLUSTER: 50,
  MITHRIL_ORE: 51,
  FIRE_TOWER: 52,
  ICE_TOWER: 53,
  STORM_TOWER: 54,
  STORAGE: 55,
  HARVESTER: 56,
  CORRUPT_ROCK: 57,
  ALTAR: 58,
  ALTAR_DONE: 59,
  WAYSTONE: 60,
  SANCT_WALL: 61,
  SANCT_GATE: 62,
  PALISADE: 63,
  TENT: 64,
  CAMP_CHEST: 65,
  DART_WORKSHOP: 66,
} as const;

export interface GroundDef {
  id: number;
  name: string;
  color: string;
  walkable: boolean;
  tillable: boolean;
}

export const GROUNDS: Record<number, GroundDef> = {
  [G.VOID]: { id: 0, name: 'Vazio', color: '#000', walkable: false, tillable: false },
  [G.GRASS]: { id: 1, name: 'Grama', color: '#5a9a3c', walkable: true, tillable: true },
  [G.DIRT]: { id: 2, name: 'Terra', color: '#8a6440', walkable: true, tillable: true },
  [G.SAND]: { id: 3, name: 'Areia', color: '#d8c27a', walkable: true, tillable: false },
  [G.WATER]: { id: 4, name: 'Água', color: '#3a74b8', walkable: false, tillable: false },
  [G.TILLED]: { id: 5, name: 'Solo arado', color: '#6e4a2c', walkable: true, tillable: false },
  [G.TILLED_WET]: { id: 6, name: 'Solo irrigado', color: '#4a301c', walkable: true, tillable: false },
  [G.CAVE_FLOOR]: { id: 7, name: 'Chão de caverna', color: '#3b3640', walkable: true, tillable: false },
  [G.WOOD_FLOOR]: { id: 8, name: 'Piso de madeira', color: '#a87844', walkable: true, tillable: false },
  [G.STONE_FLOOR]: { id: 9, name: 'Piso de pedra', color: '#8a8a90', walkable: true, tillable: false },
  [G.FOREST_GRASS]: { id: 10, name: 'Grama da floresta', color: '#3c7a34', walkable: true, tillable: true },
  [G.DEEP_FLOOR]: { id: 11, name: 'Chão profundo', color: '#2c2a3a', walkable: true, tillable: false },
  [G.ABYSS_FLOOR]: { id: 12, name: 'Chão abissal', color: '#262230', walkable: true, tillable: false },
  [G.LAVA]: { id: 13, name: 'Lava', color: '#e0501a', walkable: false, tillable: false },
  [G.CORRUPT_GROUND]: { id: 14, name: 'Solo corrompido', color: '#4a2a5a', walkable: true, tillable: false },
  [G.CRYSTAL_GRASS]: { id: 15, name: 'Relva cristalina', color: '#7ac8c0', walkable: true, tillable: true },
  [G.SANCT_FLOOR]: { id: 16, name: 'Piso do Santuário', color: '#d8d0b8', walkable: true, tillable: false },
};

export type ToolKind = 'pickaxe' | 'axe' | 'any';

export interface Drop {
  item: string;
  min: number;
  max: number;
  chance?: number;
}

export interface ObjDef {
  id: number;
  name: string;
  solid: boolean;
  /** bloqueia inimigos (portas deixam o jogador passar) */
  blocksEnemies: boolean;
  /** bloqueia visão nas cavernas */
  opaque: boolean;
  tool: ToolKind | null;
  hardness: number;
  hp: number;
  drops: Drop[];
  color: string;
  light?: number;
  /** estrutura construída pelo jogador (inimigos atacam) */
  structure?: boolean;
  /** desenho alto/ordenado em Y */
  tall?: boolean;
  station?: 'workbench' | 'furnace';
  /** máquina mágica: só funciona dentro da influência do Nexus (Forja nível 2) */
  machine?: boolean;
}

const def = (d: Partial<ObjDef> & Pick<ObjDef, 'id' | 'name'>): ObjDef => ({
  solid: true,
  blocksEnemies: d.solid ?? true,
  opaque: false,
  tool: null,
  hardness: 0,
  hp: 1,
  drops: [],
  color: '#888',
  ...d,
});

export const OBJECTS: Record<number, ObjDef> = {
  [O.NONE]: def({ id: O.NONE, name: '', solid: false, blocksEnemies: false }),
  [O.TREE]: def({ id: O.TREE, name: 'Árvore', tool: 'axe', hardness: 1, hp: 6, tall: true, color: '#2f6b2a',
    drops: [{ item: 'madeira', min: 3, max: 5 }, { item: 'semente_trigo', min: 1, max: 1, chance: 0.08 }] }),
  [O.PINE]: def({ id: O.PINE, name: 'Pinheiro', tool: 'axe', hardness: 1, hp: 7, tall: true, color: '#1f4f2a',
    drops: [{ item: 'madeira', min: 4, max: 6 }] }),
  [O.BUSH]: def({ id: O.BUSH, name: 'Arbusto de baga', tool: 'any', hardness: 0, hp: 1, solid: false, blocksEnemies: false, color: '#3d7a3a',
    drops: [{ item: 'baga_lunar', min: 1, max: 2, chance: 0.6 }, { item: 'semente_baga', min: 1, max: 2, chance: 0.45 }, { item: 'fibra', min: 1, max: 1, chance: 0.4 }] }),
  [O.TALL_GRASS]: def({ id: O.TALL_GRASS, name: 'Capim alto', tool: 'any', hardness: 0, hp: 1, solid: false, blocksEnemies: false, color: '#6aa84a',
    drops: [{ item: 'fibra', min: 1, max: 1, chance: 0.5 }, { item: 'semente_trigo', min: 1, max: 1, chance: 0.25 }] }),
  [O.BOULDER]: def({ id: O.BOULDER, name: 'Rocha', tool: 'pickaxe', hardness: 1, hp: 5, color: '#8c8c8c', drops: [{ item: 'pedra', min: 3, max: 5 }] }),
  [O.COPPER_ROCK]: def({ id: O.COPPER_ROCK, name: 'Rocha com cobre', tool: 'pickaxe', hardness: 1, hp: 6, color: '#b87333',
    drops: [{ item: 'pedra', min: 1, max: 2 }, { item: 'minerio_cobre', min: 1, max: 2 }] }),
  [O.CAVE_ENTRANCE]: def({ id: O.CAVE_ENTRANCE, name: 'Entrada de caverna', solid: false, blocksEnemies: false, color: '#1a1410' }),
  [O.LADDER_UP]: def({ id: O.LADDER_UP, name: 'Escada para a superfície', solid: false, blocksEnemies: false, color: '#9a7a4a', light: 4 }),
  [O.CAVE_WALL]: def({ id: O.CAVE_WALL, name: 'Parede rochosa', tool: 'pickaxe', hardness: 1, hp: 3, opaque: true, color: '#55505c',
    drops: [{ item: 'pedra', min: 1, max: 1 }] }),
  [O.COAL_ORE]: def({ id: O.COAL_ORE, name: 'Veio de carvão', tool: 'pickaxe', hardness: 1, hp: 4, opaque: true, color: '#22222a',
    drops: [{ item: 'carvao', min: 1, max: 3 }] }),
  [O.COPPER_ORE]: def({ id: O.COPPER_ORE, name: 'Veio de cobre', tool: 'pickaxe', hardness: 2, hp: 6, opaque: true, color: '#c07a3a',
    drops: [{ item: 'minerio_cobre', min: 1, max: 3 }] }),
  [O.IRON_ORE]: def({ id: O.IRON_ORE, name: 'Veio de ferro', tool: 'pickaxe', hardness: 4, hp: 10, opaque: true, color: '#c8b8a8',
    drops: [{ item: 'minerio_ferro', min: 1, max: 2 }] }),
  [O.RUIN_WALL]: def({ id: O.RUIN_WALL, name: 'Muro em ruínas', tool: 'pickaxe', hardness: 2, hp: 8, opaque: true, color: '#7a7a6a',
    drops: [{ item: 'pedra', min: 1, max: 2 }] }),
  [O.CHEST]: def({ id: O.CHEST, name: 'Baú', tool: 'axe', hardness: 1, hp: 3, color: '#9a6a30', structure: true, drops: [{ item: 'bau', min: 1, max: 1 }] }),
  [O.RUIN_CHEST]: def({ id: O.RUIN_CHEST, name: 'Baú antigo', tool: null, hardness: 99, hp: 999, color: '#6a5a3a' }),
  [O.WOOD_WALL]: def({ id: O.WOOD_WALL, name: 'Parede de madeira', tool: 'axe', hardness: 1, hp: 4, opaque: true, structure: true, color: '#8a5a2a',
    drops: [{ item: 'parede_madeira', min: 1, max: 1 }] }),
  [O.STONE_WALL]: def({ id: O.STONE_WALL, name: 'Parede de pedra', tool: 'pickaxe', hardness: 1, hp: 8, opaque: true, structure: true, color: '#7a7a82',
    drops: [{ item: 'parede_pedra', min: 1, max: 1 }] }),
  [O.DOOR]: def({ id: O.DOOR, name: 'Porta', tool: 'axe', hardness: 1, hp: 4, solid: false, blocksEnemies: true, structure: true, color: '#b07a3a',
    drops: [{ item: 'porta', min: 1, max: 1 }] }),
  [O.FENCE]: def({ id: O.FENCE, name: 'Cerca', tool: 'axe', hardness: 1, hp: 3, structure: true, color: '#a0703a', drops: [{ item: 'cerca', min: 1, max: 1 }] }),
  [O.TORCH]: def({ id: O.TORCH, name: 'Tocha', tool: 'any', hardness: 0, hp: 1, solid: false, blocksEnemies: false, light: 6, color: '#ffb040',
    drops: [{ item: 'tocha', min: 1, max: 1 }] }),
  [O.WORKBENCH]: def({ id: O.WORKBENCH, name: 'Bancada', tool: 'axe', hardness: 1, hp: 4, structure: true, station: 'workbench', color: '#9a6a3a',
    drops: [{ item: 'bancada', min: 1, max: 1 }] }),
  [O.FURNACE]: def({ id: O.FURNACE, name: 'Fornalha', tool: 'pickaxe', hardness: 1, hp: 6, structure: true, station: 'furnace', light: 3, color: '#6a6a70',
    drops: [{ item: 'fornalha', min: 1, max: 1 }] }),
  [O.BARRICADE]: def({ id: O.BARRICADE, name: 'Barricada', tool: 'axe', hardness: 1, hp: 12, structure: true, color: '#7a5a2a',
    drops: [{ item: 'barricada', min: 1, max: 1 }] }),
  [O.STRUCT]: def({ id: O.STRUCT, name: 'Estrutura antiga', tool: null, hardness: 99, hp: 9999, color: '#6a6a7a' }),
  [O.ARROW_TOWER]: def({ id: O.ARROW_TOWER, name: 'Torre de flechas', tool: 'pickaxe', hardness: 1, hp: 20, structure: true, tall: true, color: '#8a7050',
    drops: [{ item: 'torre_flechas', min: 1, max: 1 }] }),
  [O.CROP]: def({ id: O.CROP, name: 'Plantação', tool: 'any', hardness: 0, hp: 1, solid: false, blocksEnemies: false, color: '#9ac040' }),
  [O.FLOWER]: def({ id: O.FLOWER, name: 'Flores', tool: 'any', hardness: 0, hp: 1, solid: false, blocksEnemies: false, color: '#e0a0d0',
    drops: [{ item: 'fibra', min: 1, max: 1, chance: 0.3 }] }),
  [O.IRRIGATOR]: def({ id: O.IRRIGATOR, name: 'Irrigador', tool: 'pickaxe', hardness: 1, hp: 6, structure: true, machine: true, color: '#5a8ab8',
    drops: [{ item: 'irrigador', min: 1, max: 1 }] }),
  [O.COLLECTOR]: def({ id: O.COLLECTOR, name: 'Coletor', tool: 'pickaxe', hardness: 1, hp: 6, structure: true, machine: true, color: '#c0a040',
    drops: [{ item: 'coletor', min: 1, max: 1 }] }),
  [O.FEEDER]: def({ id: O.FEEDER, name: 'Alimentador', tool: 'pickaxe', hardness: 1, hp: 6, structure: true, machine: true, color: '#a08050',
    drops: [{ item: 'alimentador', min: 1, max: 1 }] }),
  [O.AUTO_SMELTER]: def({ id: O.AUTO_SMELTER, name: 'Fundidor Rúnico', tool: 'pickaxe', hardness: 1, hp: 8, structure: true, machine: true, light: 2, color: '#7a6a8a',
    drops: [{ item: 'fundidor', min: 1, max: 1 }] }),
  [O.DESCENT]: def({ id: O.DESCENT, name: 'Fenda para as profundezas', solid: false, blocksEnemies: false, color: '#0a0610' }),
  [O.DEEP_WALL]: def({ id: O.DEEP_WALL, name: 'Rocha profunda', tool: 'pickaxe', hardness: 2, hp: 4, opaque: true, color: '#3a3448',
    drops: [{ item: 'pedra', min: 1, max: 1 }] }),
  [O.GEODE]: def({ id: O.GEODE, name: 'Geodo arcano', tool: 'pickaxe', hardness: 2, hp: 6, opaque: true, light: 2, color: '#b080ff',
    drops: [{ item: 'po_arcano', min: 1, max: 2 }, { item: 'pedra', min: 1, max: 1 }] }),
  [O.CONV_E]: def({ id: O.CONV_E, name: 'Transportador', tool: 'any', hardness: 0, hp: 1, solid: false, blocksEnemies: false, color: '#8a8070', drops: [{ item: 'transportador', min: 1, max: 1 }] }),
  [O.CONV_S]: def({ id: O.CONV_S, name: 'Transportador', tool: 'any', hardness: 0, hp: 1, solid: false, blocksEnemies: false, color: '#8a8070', drops: [{ item: 'transportador', min: 1, max: 1 }] }),
  [O.CONV_W]: def({ id: O.CONV_W, name: 'Transportador', tool: 'any', hardness: 0, hp: 1, solid: false, blocksEnemies: false, color: '#8a8070', drops: [{ item: 'transportador', min: 1, max: 1 }] }),
  [O.CONV_N]: def({ id: O.CONV_N, name: 'Transportador', tool: 'any', hardness: 0, hp: 1, solid: false, blocksEnemies: false, color: '#8a8070', drops: [{ item: 'transportador', min: 1, max: 1 }] }),
  [O.EXTRACTOR]: def({ id: O.EXTRACTOR, name: 'Extrator', tool: 'pickaxe', hardness: 1, hp: 8, structure: true, machine: true, color: '#9a7a5a',
    drops: [{ item: 'extrator', min: 1, max: 1 }] }),
  [O.INSCRIPTION]: def({ id: O.INSCRIPTION, name: 'Inscrição antiga', tool: null, hardness: 99, hp: 999, color: '#60d0e0', light: 2 }),
  [O.ANCIENT_WALL]: def({ id: O.ANCIENT_WALL, name: 'Muro ancestral', tool: 'pickaxe', hardness: 4, hp: 14, opaque: true, color: '#5a5a70',
    drops: [{ item: 'pedra', min: 1, max: 2 }] }),
  [O.PILLAR]: def({ id: O.PILLAR, name: 'Pilar ancestral', tool: null, hardness: 99, hp: 999, opaque: true, tall: true, color: '#6a6a80' }),
  [O.WEB]: def({ id: O.WEB, name: 'Teia', tool: 'any', hardness: 0, hp: 1, solid: false, blocksEnemies: false, color: '#e0e0f0',
    drops: [{ item: 'fio_seda', min: 1, max: 1, chance: 0.5 }] }),
  [O.SILVER_ORE]: def({ id: O.SILVER_ORE, name: 'Veio de prata', tool: 'pickaxe', hardness: 4, hp: 10, opaque: true, color: '#e0e8f4',
    drops: [{ item: 'minerio_prata', min: 1, max: 2 }] }),
  [O.GEM_ORE]: def({ id: O.GEM_ORE, name: 'Veio de gemas', tool: 'pickaxe', hardness: 4, hp: 12, opaque: true, light: 1.5, color: '#ff5a7a',
    drops: [{ item: 'gema', min: 1, max: 1 }, { item: 'pedra', min: 1, max: 1 }] }),
  [O.ABYSS_WALL]: def({ id: O.ABYSS_WALL, name: 'Rocha abissal', tool: 'pickaxe', hardness: 3, hp: 5, opaque: true, color: '#2e2838',
    drops: [{ item: 'pedra', min: 1, max: 1 }] }),
  [O.DEAD_TREE]: def({ id: O.DEAD_TREE, name: 'Árvore corrompida', tool: 'axe', hardness: 3, hp: 8, tall: true, color: '#3a2a40',
    drops: [{ item: 'madeira', min: 2, max: 3 }, { item: 'fragmento_corrompido', min: 1, max: 1, chance: 0.1 }] }),
  [O.CRYSTAL_TREE]: def({ id: O.CRYSTAL_TREE, name: 'Árvore de cristal', tool: 'axe', hardness: 3, hp: 8, tall: true, light: 2.5, color: '#80e8e0',
    drops: [{ item: 'madeira', min: 2, max: 4 }, { item: 'cristal_magico', min: 1, max: 1, chance: 0.35 }] }),
  [O.CRYSTAL_CLUSTER]: def({ id: O.CRYSTAL_CLUSTER, name: 'Aglomerado de cristal', tool: 'pickaxe', hardness: 5, hp: 10, light: 3, color: '#a0f0ff',
    drops: [{ item: 'cristal_magico', min: 1, max: 3 }] }),
  [O.MITHRIL_ORE]: def({ id: O.MITHRIL_ORE, name: 'Veio de mithril', tool: 'pickaxe', hardness: 5, hp: 14, opaque: true, light: 1.2, color: '#7af0d0',
    drops: [{ item: 'minerio_mithril', min: 1, max: 2 }] }),
  [O.FIRE_TOWER]: def({ id: O.FIRE_TOWER, name: 'Torre de Fogo', tool: 'pickaxe', hardness: 1, hp: 24, structure: true, tall: true, light: 3, color: '#e05020',
    drops: [{ item: 'torre_fogo', min: 1, max: 1 }] }),
  [O.ICE_TOWER]: def({ id: O.ICE_TOWER, name: 'Torre de Gelo', tool: 'pickaxe', hardness: 1, hp: 24, structure: true, tall: true, light: 2, color: '#80c8ff',
    drops: [{ item: 'torre_gelo', min: 1, max: 1 }] }),
  [O.STORM_TOWER]: def({ id: O.STORM_TOWER, name: 'Torre de Raios', tool: 'pickaxe', hardness: 1, hp: 24, structure: true, tall: true, light: 2, color: '#f0e060',
    drops: [{ item: 'torre_raio', min: 1, max: 1 }] }),
  [O.STORAGE]: def({ id: O.STORAGE, name: 'Armazém Rúnico', tool: 'pickaxe', hardness: 1, hp: 10, structure: true, machine: true, color: '#8a6ab0',
    drops: [{ item: 'armazem', min: 1, max: 1 }] }),
  [O.HARVESTER]: def({ id: O.HARVESTER, name: 'Colheitadeira', tool: 'pickaxe', hardness: 1, hp: 8, structure: true, machine: true, color: '#b0a040',
    drops: [{ item: 'colheitadeira', min: 1, max: 1 }] }),
  [O.CORRUPT_ROCK]: def({ id: O.CORRUPT_ROCK, name: 'Rocha corrompida', tool: 'pickaxe', hardness: 3, hp: 8, color: '#5a3a6a',
    drops: [{ item: 'pedra', min: 1, max: 3 }, { item: 'fragmento_corrompido', min: 1, max: 1, chance: 0.2 }] }),
  [O.ALTAR]: def({ id: O.ALTAR, name: 'Altar Ancestral', tool: null, hardness: 99, hp: 999, light: 3, color: '#ffd080' }),
  [O.ALTAR_DONE]: def({ id: O.ALTAR_DONE, name: 'Altar Ancestral (silencioso)', tool: null, hardness: 99, hp: 999, light: 1, color: '#8a8070' }),
  [O.WAYSTONE]: def({ id: O.WAYSTONE, name: 'Âncora do Nexus', tool: 'pickaxe', hardness: 1, hp: 6, light: 2.5, color: '#80e0ff',
    drops: [{ item: 'ancora_nexus', min: 1, max: 1 }] }),
  [O.SANCT_WALL]: def({ id: O.SANCT_WALL, name: 'Muralha do Santuário', tool: null, hardness: 99, hp: 9999, opaque: true, color: '#b8a878' }),
  [O.SANCT_GATE]: def({ id: O.SANCT_GATE, name: 'Portão selado do Santuário', tool: null, hardness: 99, hp: 9999, light: 2, color: '#f0d070' }),
  [O.PALISADE]: def({ id: O.PALISADE, name: 'Paliçada goblin', tool: 'axe', hardness: 2, hp: 10, color: '#7a5a34',
    drops: [{ item: 'madeira', min: 1, max: 2 }] }),
  [O.TENT]: def({ id: O.TENT, name: 'Tenda goblin', tool: 'axe', hardness: 1, hp: 6, color: '#8a6a4a',
    drops: [{ item: 'couro', min: 0, max: 1 }, { item: 'fibra', min: 1, max: 3 }] }),
  [O.CAMP_CHEST]: def({ id: O.CAMP_CHEST, name: 'Baú do acampamento', tool: null, hardness: 99, hp: 999, color: '#7a4a2a' }),
  [O.DART_WORKSHOP]: def({ id: O.DART_WORKSHOP, name: 'Oficina de Munição', tool: 'pickaxe', hardness: 1, hp: 8, structure: true, machine: true, color: '#8a7050',
    drops: [{ item: 'oficina_municao', min: 1, max: 1 }] }),
  [O.RUBBLE]: def({ id: O.RUBBLE, name: 'Escombros', tool: 'any', hardness: 0, hp: 1, solid: false, blocksEnemies: false, color: '#6a6060',
    drops: [{ item: 'pedra', min: 1, max: 1, chance: 0.5 }] }),
};

export const objDef = (id: number): ObjDef => OBJECTS[id] ?? OBJECTS[O.NONE];
export const groundDef = (id: number): GroundDef => GROUNDS[id] ?? GROUNDS[G.VOID];
