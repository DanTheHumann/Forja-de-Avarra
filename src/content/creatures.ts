import type { Drop } from './tiles';
import type { GearCategory, MaterialId } from './items';

export type AiKind = 'passive' | 'melee' | 'archer' | 'charger' | 'pack' | 'armored' | 'slam' | 'boss' | 'static';
export type Biome = 'plains' | 'forest' | 'cave' | 'deep' | 'abyss' | 'crystal' | 'corrupted';
export type StatusId = 'poison' | 'bleed' | 'root' | 'slow' | 'regen' | 'forca' | 'burn' | 'corrupcao';

export interface CreatureDef {
  id: string;
  name: string;
  family: string;
  habitat: string;
  behavior: string;
  hostile: boolean;
  ai: AiKind;
  hp: number;
  def: number;
  speed: number;
  radius: number;
  damage: number;
  attackRange: number;
  aggroRange: number;
  windup: number;
  attackCooldown: number;
  drops: Drop[];
  essence?: { id: string; chance: number };
  /** inimigos armados podem deixar cair a arma que usavam */
  weapons?: { category: GearCategory; material: MaterialId; weight: number }[];
  weaponDropChance?: number;
  onHit?: { status: StatusId; duration: number; chance: number };
  resist: string;
  weakness: string;
  spawn: { biomes: Biome[]; time: 'day' | 'night' | 'any'; weight: number; group?: [number, number] };
  sprite: string;
  /** domesticação: comidas aceitas e produção periódica quando alimentado */
  tame?: { food: string[]; produce: Drop[] };
  boss?: boolean;
  /** escala do sprite */
  scale?: number;
}

export const CREATURES: Record<string, CreatureDef> = {
  ovelhaca: {
    id: 'ovelhaca', name: 'Ovelhaca', family: 'Bestas', habitat: 'Planícies de Avarra',
    behavior: 'Pasta tranquilamente e foge quando atacada. Domesticável no futuro.',
    hostile: false, ai: 'passive', hp: 18, def: 0, speed: 1.6, radius: 0.38, damage: 0, attackRange: 0, aggroRange: 0, windup: 0, attackCooldown: 0,
    drops: [{ item: 'la', min: 1, max: 2 }, { item: 'carne_crua', min: 1, max: 1, chance: 0.7 }],
    essence: { id: 'ovelhaca', chance: 0.25 }, resist: 'Nenhuma', weakness: 'Nenhuma',
    spawn: { biomes: ['plains'], time: 'day', weight: 5, group: [1, 3] }, sprite: 'ovelhaca',
    tame: { food: ['trigo'], produce: [{ item: 'la', min: 1, max: 2 }, { item: 'leite', min: 1, max: 1, chance: 0.6 }] },
  },
  goblin: {
    id: 'goblin', name: 'Goblin', family: 'Goblinoides', habitat: 'Florestas e bordas das planícies',
    behavior: 'Persegue e tenta cercar o alvo junto com outros goblins. Prepara golpes curtos.',
    hostile: true, ai: 'melee', hp: 26, def: 1, speed: 2.6, radius: 0.34, damage: 9, attackRange: 1.0, aggroRange: 9, windup: 0.45, attackCooldown: 1.1,
    drops: [{ item: 'madeira', min: 0, max: 2 }, { item: 'pedra', min: 0, max: 2 }, { item: 'carvao', min: 1, max: 1, chance: 0.2 }],
    weapons: [{ category: 'sword', material: 'madeira', weight: 4 }, { category: 'spear', material: 'madeira', weight: 3 }, { category: 'sword', material: 'pedra', weight: 2 }, { category: 'spear', material: 'pedra', weight: 1 }],
    weaponDropChance: 0.25, resist: 'Nenhuma', weakness: 'Recuo (são leves)',
    spawn: { biomes: ['forest', 'plains'], time: 'any', weight: 3, group: [1, 3] }, sprite: 'goblin',
  },
  arqueiro_goblin: {
    id: 'arqueiro_goblin', name: 'Arqueiro Goblin', family: 'Goblinoides', habitat: 'Florestas',
    behavior: 'Mantém distância e dispara flechas após mirar. Recua quando o alvo se aproxima.',
    hostile: true, ai: 'archer', hp: 18, def: 0, speed: 2.3, radius: 0.32, damage: 7, attackRange: 7, aggroRange: 11, windup: 0.7, attackCooldown: 1.8,
    drops: [{ item: 'flecha', min: 2, max: 6 }, { item: 'fibra', min: 0, max: 2 }],
    weapons: [{ category: 'bow', material: 'madeira', weight: 1 }], weaponDropChance: 0.2,
    resist: 'Nenhuma', weakness: 'Combate corpo a corpo',
    spawn: { biomes: ['forest'], time: 'any', weight: 2, group: [1, 2] }, sprite: 'arqueiro',
  },
  lobo: {
    id: 'lobo', name: 'Lobo', family: 'Bestas', habitat: 'Florestas, à noite',
    behavior: 'Caça em matilha, circula a presa e dá botes rápidos.',
    hostile: true, ai: 'pack', hp: 30, def: 1, speed: 3.6, radius: 0.36, damage: 10, attackRange: 1.1, aggroRange: 12, windup: 0.35, attackCooldown: 1.4,
    drops: [{ item: 'couro', min: 1, max: 2 }, { item: 'carne_crua', min: 1, max: 2 }],
    essence: { id: 'lobo', chance: 0.14 }, onHit: { status: 'bleed', duration: 3, chance: 0.25 },
    resist: 'Sangramento', weakness: 'Lanças (mantêm distância)',
    spawn: { biomes: ['forest', 'plains', 'crystal'], time: 'night', weight: 4, group: [2, 3] }, sprite: 'lobo',
  },
  aranha: {
    id: 'aranha', name: 'Aranha Cavernícola', family: 'Aracnídeos', habitat: 'Cavernas superficiais',
    behavior: 'Aproxima-se devagar, prepara e salta sobre o alvo. A mordida envenena.',
    hostile: true, ai: 'charger', hp: 24, def: 0, speed: 2.2, radius: 0.38, damage: 8, attackRange: 3.2, aggroRange: 8, windup: 0.55, attackCooldown: 1.6,
    drops: [{ item: 'fio_seda', min: 1, max: 2 }],
    essence: { id: 'aranha', chance: 0.18 }, onHit: { status: 'poison', duration: 4, chance: 0.5 },
    resist: 'Veneno', weakness: 'Fogo (futuro)',
    spawn: { biomes: ['cave', 'deep'], time: 'any', weight: 4, group: [1, 2] }, sprite: 'aranha',
  },
  escaravelho: {
    id: 'escaravelho', name: 'Escaravelho de Cobre', family: 'Bestas', habitat: 'Cavernas, perto de veios de minério',
    behavior: 'Lento e encouraçado. Avança contra quem se aproxima demais.',
    hostile: true, ai: 'armored', hp: 40, def: 5, speed: 1.4, radius: 0.36, damage: 10, attackRange: 1.0, aggroRange: 4, windup: 0.6, attackCooldown: 1.5,
    drops: [{ item: 'minerio_cobre', min: 1, max: 3 }],
    essence: { id: 'escaravelho', chance: 0.22 },
    resist: 'Defesa alta contra golpes fracos', weakness: 'Armas de dano alto por golpe (lança)',
    spawn: { biomes: ['cave', 'deep'], time: 'any', weight: 2, group: [1, 1] }, sprite: 'escaravelho',
  },
  cocatriz: {
    id: 'cocatriz', name: 'Cocatriz', family: 'Bestas', habitat: 'Planícies e bordas de floresta',
    behavior: 'Ave arisca de crista pétrea. Domesticável com sementes; põe ovos quando bem alimentada.',
    hostile: false, ai: 'passive', hp: 16, def: 0, speed: 2, radius: 0.32, damage: 0, attackRange: 0, aggroRange: 0, windup: 0, attackCooldown: 0,
    drops: [{ item: 'carne_crua', min: 1, max: 1 }, { item: 'ovo', min: 0, max: 1 }],
    essence: { id: 'cocatriz', chance: 0.1 }, resist: 'Petrificação', weakness: 'Nenhuma',
    spawn: { biomes: ['plains', 'forest', 'crystal'], time: 'day', weight: 3, group: [1, 2] }, sprite: 'cocatriz',
    tame: { food: ['semente_trigo', 'semente_baga'], produce: [{ item: 'ovo', min: 1, max: 2 }] },
  },
  golem: {
    id: 'golem', name: 'Golem de Pedra', family: 'Construtos', habitat: 'Cavernas Intermediárias',
    behavior: 'Lento e implacável. Ergue os punhos e golpeia o chão, ferindo tudo ao redor — afaste-se do círculo.',
    hostile: true, ai: 'slam', hp: 80, def: 4, speed: 1.3, radius: 0.45, damage: 16, attackRange: 1.9, aggroRange: 7, windup: 0.9, attackCooldown: 2.2,
    drops: [{ item: 'pedra', min: 2, max: 4 }, { item: 'minerio_ferro', min: 0, max: 2 }],
    essence: { id: 'golem', chance: 0.16 }, resist: 'Recuo e golpes fracos', weakness: 'Atacar pelas costas após o golpe',
    spawn: { biomes: ['deep', 'abyss'], time: 'any', weight: 3, group: [1, 1] }, sprite: 'golem', scale: 1.3,
  },
  guardiao: {
    id: 'guardiao', name: 'Guardião do Nexus', family: 'Construtos', habitat: 'Desperta junto à Forja',
    behavior: 'Antigo construto que protege o conhecimento da Forja. Golpeia em área, investe e dispara anéis de energia. Ao perder vida, ergue um escudo sustentado por núcleos — destrua-os para atordoá-lo.',
    hostile: true, ai: 'boss', hp: 900, def: 4, speed: 1.9, radius: 0.85, damage: 18, attackRange: 2.6, aggroRange: 40, windup: 0.9, attackCooldown: 1.6,
    drops: [{ item: 'lingote_ferro', min: 4, max: 6 }, { item: 'po_arcano', min: 5, max: 8 }],
    resist: 'Escudo enquanto os núcleos existirem', weakness: 'Fica atordoado e vulnerável quando os núcleos caem',
    spawn: { biomes: [], time: 'any', weight: 0 }, sprite: 'guardiao', boss: true, scale: 2.2,
  },
  salamandra: {
    id: 'salamandra', name: 'Salamandra', family: 'Elementais', habitat: 'Cavernas Profundas, junto à lava',
    behavior: 'Mantém distância e cospe bolas de fogo que causam queimadura.',
    hostile: true, ai: 'archer', hp: 45, def: 2, speed: 2.4, radius: 0.36, damage: 12, attackRange: 6.5, aggroRange: 10, windup: 0.6, attackCooldown: 1.9,
    drops: [{ item: 'carvao', min: 1, max: 3 }, { item: 'couro', min: 0, max: 1 }],
    essence: { id: 'salamandra', chance: 0.14 }, onHit: { status: 'burn', duration: 3, chance: 1 },
    resist: 'Fogo', weakness: 'Combate corpo a corpo',
    spawn: { biomes: ['abyss'], time: 'any', weight: 3, group: [1, 2] }, sprite: 'salamandra',
  },
  esqueleto: {
    id: 'esqueleto', name: 'Esqueleto', family: 'Mortos-vivos', habitat: 'Ruínas Enterradas e Cavernas Profundas',
    behavior: 'Antigo guarda que ainda empunha suas armas. Avança em grupo e cerca o alvo.',
    hostile: true, ai: 'melee', hp: 55, def: 3, speed: 2.5, radius: 0.34, damage: 15, attackRange: 1.1, aggroRange: 9, windup: 0.45, attackCooldown: 1.2,
    drops: [{ item: 'osso', min: 1, max: 3 }],
    weapons: [{ category: 'sword', material: 'ferro', weight: 3 }, { category: 'spear', material: 'ferro', weight: 2 }, { category: 'sword', material: 'prata', weight: 1 }],
    weaponDropChance: 0.15, resist: 'Veneno e sangramento', weakness: 'Prata (+15% de dano)',
    spawn: { biomes: ['abyss'], time: 'any', weight: 4, group: [1, 3] }, sprite: 'esqueleto',
  },
  matriarca: {
    id: 'matriarca', name: 'Matriarca das Teias', family: 'Aracnídeos', habitat: 'Ninho nas Cavernas Intermediárias',
    behavior: 'Chefe regional. Dispara rajadas de teia que prendem, salta sobre a presa e chama filhotes. Fica mais rápida quando ferida.',
    hostile: true, ai: 'boss', hp: 650, def: 2, speed: 2.6, radius: 0.7, damage: 16, attackRange: 2, aggroRange: 40, windup: 0.7, attackCooldown: 1.5,
    drops: [{ item: 'seda_real', min: 3, max: 5 }, { item: 'fio_seda', min: 4, max: 8 }],
    essence: { id: 'matriarca', chance: 1 }, resist: 'Veneno', weakness: 'Fogo; cortar as teias do chão',
    spawn: { biomes: [], time: 'any', weight: 0 }, sprite: 'matriarca', boss: true, scale: 1.9,
  },
  tita: {
    id: 'tita', name: 'Titã das Profundezas', family: 'Construtos', habitat: 'Arena ancestral nas Cavernas Profundas',
    behavior: 'Criatura mineral colossal. Protegido por placas minerais que precisam ser quebradas; dispara ondas de impacto (role através delas) e derruba o teto da arena.',
    hostile: true, ai: 'boss', hp: 1700, def: 6, speed: 1.2, radius: 1.1, damage: 24, attackRange: 3, aggroRange: 40, windup: 1, attackCooldown: 1.8,
    drops: [{ item: 'lingote_prata', min: 6, max: 10 }, { item: 'gema', min: 3, max: 5 }],
    resist: 'Placas minerais absorvem o dano', weakness: 'Exposto quando as placas quebram',
    spawn: { biomes: [], time: 'any', weight: 0 }, sprite: 'tita', boss: true, scale: 2.4,
  },
  lobo_corrompido: {
    id: 'lobo_corrompido', name: 'Lobo Corrompido', family: 'Corrompidos', habitat: 'Terras Corrompidas',
    behavior: 'Variante alterada pela energia instável. Mais rápido e agressivo; a mordida corrompe.',
    hostile: true, ai: 'pack', hp: 70, def: 3, speed: 4.2, radius: 0.38, damage: 18, attackRange: 1.1, aggroRange: 13, windup: 0.3, attackCooldown: 1.2,
    drops: [{ item: 'couro', min: 1, max: 2 }, { item: 'fragmento_corrompido', min: 0, max: 1 }],
    onHit: { status: 'corrupcao', duration: 3, chance: 0.4 }, resist: 'Corrupção', weakness: 'Prata e mithril',
    spawn: { biomes: ['corrupted'], time: 'any', weight: 4, group: [2, 3] }, sprite: 'lobo_corrompido',
  },
  espectro: {
    id: 'espectro', name: 'Espectro', family: 'Mortos-vivos', habitat: 'Terras Corrompidas, à noite',
    behavior: 'Atravessa paredes e árvores, flutuando direto até o alvo. Frágil, mas difícil de evitar.',
    hostile: true, ai: 'melee', hp: 45, def: 0, speed: 2.6, radius: 0.34, damage: 16, attackRange: 1, aggroRange: 14, windup: 0.4, attackCooldown: 1.3,
    drops: [{ item: 'po_arcano', min: 1, max: 2 }, { item: 'fragmento_corrompido', min: 0, max: 1 }],
    onHit: { status: 'slow', duration: 2, chance: 0.5 }, resist: 'Recuo', weakness: 'Prata',
    spawn: { biomes: ['corrupted'], time: 'any', weight: 3, group: [1, 2] }, sprite: 'espectro',
  },
  foco: {
    id: 'foco', name: 'Foco de Corrupção', family: 'Corrompidos', habitat: 'Terras Corrompidas',
    behavior: 'Cristal pulsante que espalha a corrupção e convoca criaturas quando alguém se aproxima. Destrua-o para purificar a região.',
    hostile: true, ai: 'static', hp: 320, def: 6, speed: 0, radius: 0.6, damage: 0, attackRange: 0, aggroRange: 0, windup: 0, attackCooldown: 0,
    drops: [{ item: 'fragmento_corrompido', min: 3, max: 5 }, { item: 'cristal_magico', min: 1, max: 2 }],
    resist: 'Defesa alta', weakness: 'Armas de mithril',
    spawn: { biomes: [], time: 'any', weight: 0 }, sprite: 'foco', scale: 1.6,
  },
  cavaleiro: {
    id: 'cavaleiro', name: 'Cavaleiro Esquecido', family: 'Mortos-vivos', habitat: 'Fortaleza em ruínas nas Terras Corrompidas',
    behavior: 'Chefe opcional. Duelista que bloqueia ataques frontais com a guarda: golpeie depois dos ataques dele ou role para as costas. Revida quando sua guarda é testada demais.',
    hostile: true, ai: 'boss', hp: 1300, def: 5, speed: 2.8, radius: 0.5, damage: 22, attackRange: 2.2, aggroRange: 40, windup: 0.6, attackCooldown: 1.2,
    drops: [{ item: 'fragmento_corrompido', min: 5, max: 8 }, { item: 'lingote_mithril', min: 3, max: 5 }],
    essence: { id: 'cavaleiro', chance: 1 }, resist: 'Golpes frontais (guarda)', weakness: 'Costas e janelas após o ataque',
    spawn: { biomes: [], time: 'any', weight: 0 }, sprite: 'cavaleiro', boss: true, scale: 1.6,
  },
  pilar_corrupcao: {
    id: 'pilar_corrupcao', name: 'Pilar de Corrupção', family: 'Corrompidos', habitat: 'Santuário de Avarra',
    behavior: 'Obelisco que sustenta o escudo do Soberano. Destrua os quatro para atordoá-lo.',
    hostile: true, ai: 'static', hp: 140, def: 2, speed: 0, radius: 0.45, damage: 0, attackRange: 0, aggroRange: 0, windup: 0, attackCooldown: 0,
    drops: [], resist: 'Nenhuma', weakness: 'Qualquer arma',
    spawn: { biomes: [], time: 'any', weight: 0 }, sprite: 'foco', scale: 1.3,
  },
  soberano: {
    id: 'soberano', name: 'Soberano da Corrupção', family: 'Corrompidos', habitat: 'Santuário de Avarra',
    behavior: 'A força por trás do Colapso. Dispara orbes teleguiados e feixes giratórios, convoca criaturas, corrompe o chão da arena e, ferido, se esconde atrás de um escudo sustentado por pilares. No fim, desencadeia o Colapso.',
    hostile: true, ai: 'boss', hp: 3400, def: 6, speed: 2.2, radius: 0.9, damage: 24, attackRange: 3, aggroRange: 60, windup: 0.8, attackCooldown: 1.4,
    drops: [{ item: 'lingote_primordial', min: 6, max: 10 }, { item: 'po_arcano', min: 20, max: 30 }],
    resist: 'Escudo de pilares na segunda fase', weakness: 'Atordoado quando os pilares caem; Essência do Vazio',
    spawn: { biomes: [], time: 'any', weight: 0 }, sprite: 'soberano', boss: true, scale: 2.4,
  },
  nucleo_guardiao: {
    id: 'nucleo_guardiao', name: 'Núcleo do Guardião', family: 'Construtos', habitat: 'Ao redor do Guardião',
    behavior: 'Cristal flutuante que sustenta o escudo do Guardião.',
    hostile: true, ai: 'static', hp: 45, def: 0, speed: 0, radius: 0.35, damage: 0, attackRange: 0, aggroRange: 0, windup: 0, attackCooldown: 0,
    drops: [], resist: 'Nenhuma', weakness: 'Qualquer arma',
    spawn: { biomes: [], time: 'any', weight: 0 }, sprite: 'nucleo',
  },
};

export const creature = (id: string) => CREATURES[id];
