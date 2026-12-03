import { O, G } from './tiles';

export type MaterialId = 'madeira' | 'pedra' | 'cobre' | 'ferro' | 'prata' | 'mithril' | 'primordial';
export type Rarity = 'comum' | 'incomum' | 'raro';
export type WeaponCategory = 'sword' | 'bow' | 'spear' | 'rapier' | 'chakram' | 'flail';
export type ToolCategory = 'pickaxe' | 'axe';
export type GearCategory = WeaponCategory | ToolCategory;

export interface MaterialDef {
  id: MaterialId;
  name: string;
  /** adjetivo usado no nome do item */
  adj: string;
  dmgMul: number;
  durability: number;
  toolPower: number;
  speedMul: number;
  color: string;
  dark: string;
  /** item usado para reparo / devolvido na reciclagem */
  repairItem: string;
}

export const MATERIALS: Record<MaterialId, MaterialDef> = {
  madeira: { id: 'madeira', name: 'Madeira', adj: 'de Madeira', dmgMul: 1, durability: 60, toolPower: 1, speedMul: 1.05, color: '#b08850', dark: '#6a4a24', repairItem: 'madeira' },
  pedra: { id: 'pedra', name: 'Pedra', adj: 'de Pedra', dmgMul: 1.3, durability: 90, toolPower: 2, speedMul: 0.93, color: '#a0a0a8', dark: '#5a5a62', repairItem: 'pedra' },
  cobre: { id: 'cobre', name: 'Cobre', adj: 'de Cobre', dmgMul: 1.75, durability: 140, toolPower: 3, speedMul: 1, color: '#d88a48', dark: '#8a4a20', repairItem: 'lingote_cobre' },
  ferro: { id: 'ferro', name: 'Ferro', adj: 'de Ferro', dmgMul: 2.3, durability: 210, toolPower: 4, speedMul: 1, color: '#d0d4dc', dark: '#6a707a', repairItem: 'lingote_ferro' },
  /** afinidade mágica: essências mais potentes e +15% contra construtos e mortos-vivos */
  primordial: { id: 'primordial', name: 'Primordial', adj: 'Primordial', dmgMul: 4.3, durability: 520, toolPower: 7, speedMul: 1.15, color: '#ffe8a0', dark: '#b08830', repairItem: 'lingote_primordial' },
  mithril: { id: 'mithril', name: 'Mithril', adj: 'de Mithril', dmgMul: 3.2, durability: 340, toolPower: 6, speedMul: 1.12, color: '#7af0d0', dark: '#2a8a78', repairItem: 'lingote_mithril' },
  prata: { id: 'prata', name: 'Prata', adj: 'de Prata', dmgMul: 2.6, durability: 240, toolPower: 5, speedMul: 1.05, color: '#eef2fa', dark: '#8a96b0', repairItem: 'lingote_prata' },
};

export const RARITY_INFO: Record<Rarity, { name: string; color: string }> = {
  comum: { name: 'Comum', color: '#e8e8e8' },
  incomum: { name: 'Incomum', color: '#6ad06a' },
  raro: { name: 'Raro', color: '#6aa8ff' },
};

export interface CategoryDef {
  id: GearCategory;
  name: string;
  /** gênero do substantivo, para concordância */
  fem: boolean;
  weapon: boolean;
  baseDamage: number;
  /** segundos entre ataques (arco: tempo de carga) */
  cooldown: number;
  /** alcance em tiles */
  range: number;
  arc: number;
  knockback: number;
  durabilityMul: number;
  projectileSpeed?: number;
  implemented: boolean;
  desc: string;
}

export const CATEGORIES: Record<GearCategory, CategoryDef> = {
  sword: { id: 'sword', name: 'Espada', fem: true, weapon: true, baseDamage: 8, cooldown: 0.42, range: 1.75, arc: 2.1, knockback: 5, durabilityMul: 1, implemented: true,
    desc: 'Cortes em arco que atingem vários inimigos próximos.' },
  spear: { id: 'spear', name: 'Lança', fem: true, weapon: true, baseDamage: 11, cooldown: 0.7, range: 2.9, arc: 0.35, knockback: 7, durabilityMul: 1.1, implemented: true,
    desc: 'Estocadas de longo alcance, porém mais lentas.' },
  bow: { id: 'bow', name: 'Arco', fem: false, weapon: true, baseDamage: 8, cooldown: 0.75, range: 12, arc: 0, knockback: 3, durabilityMul: 0.9, projectileSpeed: 15, implemented: true,
    desc: 'Segure para carregar e solte para disparar. Consome flechas.' },
  rapier: { id: 'rapier', name: 'Rapieira', fem: true, weapon: true, baseDamage: 6, cooldown: 0.25, range: 1.9, arc: 0.3, knockback: 2, durabilityMul: 0.8, implemented: true,
    desc: 'Estocadas rápidas e precisas contra um único alvo. +6% de crítico.' },
  chakram: { id: 'chakram', name: 'Chakram', fem: false, weapon: true, baseDamage: 9, cooldown: 0.8, range: 6, arc: 0, knockback: 3, durabilityMul: 1, projectileSpeed: 13, implemented: true,
    desc: 'Disco laminado arremessado que atravessa inimigos e retorna à mão.' },
  flail: { id: 'flail', name: 'Maça com corrente', fem: true, weapon: true, baseDamage: 12, cooldown: 0.9, range: 4, arc: 6.28, knockback: 9, durabilityMul: 1.2, projectileSpeed: 14, implemented: true,
    desc: 'Segure para girar a bola (dano por contato); solte para lançá-la.' },
  pickaxe: { id: 'pickaxe', name: 'Picareta', fem: true, weapon: false, baseDamage: 3, cooldown: 0.38, range: 1.4, arc: 1.4, knockback: 2, durabilityMul: 1.3, implemented: true,
    desc: 'Quebra rochas, minérios e estruturas de pedra.' },
  axe: { id: 'axe', name: 'Machado', fem: false, weapon: false, baseDamage: 5, cooldown: 0.42, range: 1.4, arc: 1.4, knockback: 3, durabilityMul: 1.3, implemented: true,
    desc: 'Corta árvores e estruturas de madeira.' },
};

export type ItemKind = 'resource' | 'gear' | 'tool' | 'placeable' | 'food' | 'seed' | 'essence' | 'ammo' | 'special' | 'armor' | 'accessory';

/** Propriedades de armaduras e acessórios (GDD §12). */
export interface EquipDef {
  slot: 'armor' | 'accessory';
  weight?: 'leve' | 'intermediária' | 'pesada' | 'mágica';
  dmg?: number;
  crit?: number;
  rollCd?: number;
  def?: number;
  speed?: number;
  regen?: number;
  light?: number;
  magnet?: number;
  immune?: ('poison' | 'bleed' | 'slow' | 'root' | 'burn' | 'corrupcao')[];
}

export interface FoodDef {
  heal: number;
  buff?: { id: 'regen' | 'forca'; duration: number };
}

export interface ItemDef {
  id: string;
  name: string;
  kind: ItemKind;
  stack: number;
  desc: string;
  place?: number;
  placeGround?: number;
  food?: FoodDef;
  crop?: string;
  gear?: { category: GearCategory; material: MaterialId };
  tool?: 'hoe' | 'can';
  essence?: string;
  equip?: EquipDef;
  /** equipamento especial (comportamento único) */
  special?: 'shard' | 'triple' | 'storm';
  /** chave para o gerador de ícones */
  icon: string;
  color: string;
}

const ITEMS: Record<string, ItemDef> = {};
const add = (d: Omit<ItemDef, 'stack'> & { stack?: number }) => {
  ITEMS[d.id] = { stack: 99, ...d };
};

// Recursos
add({ id: 'madeira', name: 'Madeira', kind: 'resource', desc: 'Material básico de construção e fabricação.', icon: 'log', color: '#a87040' });
add({ id: 'pedra', name: 'Pedra', kind: 'resource', desc: 'Resistente e abundante.', icon: 'stone', color: '#9a9aa2' });
add({ id: 'carvao', name: 'Carvão', kind: 'resource', desc: 'Combustível para fornalhas e tochas.', icon: 'ore', color: '#2a2a30' });
add({ id: 'minerio_cobre', name: 'Minério de Cobre', kind: 'resource', desc: 'Funda na fornalha para obter lingotes.', icon: 'ore', color: '#d0803a' });
add({ id: 'minerio_ferro', name: 'Minério de Ferro', kind: 'resource', desc: 'Minério resistente das profundezas.', icon: 'ore', color: '#d8c8b8' });
add({ id: 'lingote_cobre', name: 'Lingote de Cobre', kind: 'resource', desc: 'Metal refinado para a Forja.', icon: 'ingot', color: '#e08a40' });
add({ id: 'lingote_ferro', name: 'Lingote de Ferro', kind: 'resource', desc: 'Metal confiável e versátil.', icon: 'ingot', color: '#c8ccd4' });
add({ id: 'fibra', name: 'Fibra', kind: 'resource', desc: 'Usada em cordas e cordas de arco.', icon: 'fiber', color: '#d8d0a0' });
add({ id: 'fio_seda', name: 'Fio de Seda', kind: 'resource', desc: 'Seda resistente de aranhas.', icon: 'fiber', color: '#e8e8f8' });
add({ id: 'couro', name: 'Couro', kind: 'resource', desc: 'Couro animal (Javaporcos e outras bestas).', icon: 'hide', color: '#8a5a3a' });
add({ id: 'la', name: 'Lã de Ovelhaca', kind: 'resource', desc: 'Lã macia com manchas escuras.', icon: 'fiber', color: '#f4f0e8' });
add({ id: 'carne_crua', name: 'Carne Crua', kind: 'resource', desc: 'Asse na fornalha.', icon: 'meat', color: '#c85050' });
add({ id: 'trigo', name: 'Trigo', kind: 'resource', desc: 'Grão para pães.', icon: 'wheat', color: '#e0c050' });
add({ id: 'nucleo_runico', name: 'Núcleo Rúnico', kind: 'special', stack: 9, desc: 'Fragmento da antiga civilização. Ressoa perto do Nexus.', icon: 'gem', color: '#60e0ff' });
add({ id: 'po_arcano', name: 'Pó Arcano', kind: 'resource', desc: 'Resíduo mágico da reciclagem. Usado para reforjar.', icon: 'dust', color: '#c080ff' });
add({ id: 'flecha', name: 'Flecha', kind: 'ammo', stack: 250, desc: 'Munição para arcos.', icon: 'arrow', color: '#c0a070' });

// Pecuária e máquinas (Ato II)
add({ id: 'leite', name: 'Leite de Ovelhaca', kind: 'food', desc: 'Restaura 15 de vida e concede Regeneração por 20s.', icon: 'milk', color: '#f4f0e8',
  food: { heal: 15, buff: { id: 'regen', duration: 20 } } });
add({ id: 'presa_javaporco', name: 'Presa de Javaporco', kind: 'resource', desc: 'Marfim curvo e resistente. Rara (9%).', icon: 'fang', color: '#f0e4c8' });
add({ id: 'pena_cocatriz', name: 'Pena de Cocatriz', kind: 'resource', desc: 'Pena castanha de muda. Empluma flechas.', icon: 'feather', color: '#b07a48' });
add({ id: 'glandula_cocatriz', name: 'Glândula de Névoa', kind: 'resource', desc: 'Órgão que produz a névoa da Cocatriz. Raríssima (4,5%).', icon: 'gem', color: '#a8c8a0' });
add({ id: 'ovo', name: 'Ovo de Cocatriz', kind: 'resource', desc: 'Cozinhe na fornalha.', icon: 'egg', color: '#e8d8b0' });
add({ id: 'ovo_cozido', name: 'Ovo Cozido', kind: 'food', desc: 'Restaura 22 de vida.', icon: 'egg', color: '#f8f0c0', food: { heal: 22 } });
add({ id: 'engrenagem', name: 'Engrenagem Rúnica', kind: 'resource', desc: 'Componente mágico das máquinas.', icon: 'gear', color: '#d0a050' });
add({ id: 'minerio_prata', name: 'Minério de Prata', kind: 'resource', desc: 'Metal de afinidade mágica. Exige picareta de ferro.', icon: 'ore', color: '#eef2fa' });
add({ id: 'lingote_prata', name: 'Lingote de Prata', kind: 'resource', desc: 'Prata refinada para equipamentos com afinidade mágica.', icon: 'ingot', color: '#eef2fa' });
add({ id: 'gema', name: 'Gema', kind: 'resource', desc: 'Pedra preciosa das profundezas. Base de joias mágicas.', icon: 'gem', color: '#ff5a7a' });
add({ id: 'osso', name: 'Osso', kind: 'resource', desc: 'Moa em farinha de osso.', icon: 'bone', color: '#e8e0d0' });
add({ id: 'farinha_osso', name: 'Farinha de Osso', kind: 'special', desc: 'Use numa plantação para avançar um estágio de crescimento.', icon: 'dust', color: '#f0ece0' });
add({ id: 'seda_real', name: 'Seda Real', kind: 'resource', desc: 'Fio iridescente da Matriarca das Teias.', icon: 'fiber', color: '#e0c0ff' });
add({ id: 'nucleo_tita', name: 'Núcleo do Titã', kind: 'special', stack: 1, desc: 'Coração mineral do Titã. Permite à Forja manipular materiais mágicos avançados.', icon: 'gem', color: '#ffb040' });
add({ id: 'oficina_municao', name: 'Oficina de Munição', kind: 'placeable', desc: 'Pega madeira + pedra (ou só pedra) de um baú vizinho e fabrica flechas; penas de cocatriz rendem mais. Entrega numa torre vizinha, numa esteira ou no próprio baú. Requer o Nexus.', icon: 'tile', color: '#a88a62', place: O.DART_WORKSHOP });
add({ id: 'extrator', name: 'Extrator', kind: 'placeable', desc: 'Junto a uma rocha ou rocha com cobre, extrai recursos sem quebrá-la e os entrega a um transportador ou baú vizinho. Requer o Nexus.', icon: 'tile', color: '#9a7a5a', place: O.EXTRACTOR });
add({ id: 'transportador', name: 'Transportador', kind: 'placeable', desc: 'Esteira que move itens na direção da mira ao posicionar. Clique numa esteira com outra na mão para girá-la. Entrega itens em baús.', icon: 'tile', color: '#8a8070', place: O.CONV_E });
add({ id: 'cristal_magico', name: 'Cristal Mágico', kind: 'resource', desc: 'Energia cristalizada da Floresta de Cristal. Base de torres elementais e equipamentos especiais.', icon: 'gem', color: '#a0f0ff' });
add({ id: 'minerio_mithril', name: 'Minério de Mithril', kind: 'resource', desc: 'O metal mais leve e resistente de Avarra. Exige picareta de prata.', icon: 'ore', color: '#7af0d0' });
add({ id: 'lingote_mithril', name: 'Lingote de Mithril', kind: 'resource', desc: 'Mithril refinado.', icon: 'ingot', color: '#7af0d0' });
add({ id: 'fragmento_corrompido', name: 'Fragmento Corrompido', kind: 'resource', desc: 'Resto de energia instável. Poderoso — e perigoso — nas mãos de um ferreiro.', icon: 'dust', color: '#b040d0' });
add({ id: 'torre_fogo', name: 'Torre de Fogo', kind: 'placeable', desc: 'Lança bolas de fogo que incendeiam. Gasta carvão (1 = 3 disparos) ou flechas. Funciona na influência do Nexus.', icon: 'tile', color: '#e05020', place: O.FIRE_TOWER });
add({ id: 'torre_gelo', name: 'Torre de Gelo', kind: 'placeable', desc: 'Dispara estilhaços de gelo que deixam inimigos lentos. Gasta flechas. Funciona na influência do Nexus.', icon: 'tile', color: '#80c8ff', place: O.ICE_TOWER });
add({ id: 'torre_raio', name: 'Torre de Raios', kind: 'placeable', desc: 'Descarga elétrica que salta entre até 3 inimigos. Gasta pó arcano (1 = 4 disparos) ou cristal mágico (1 = 12). Funciona na influência do Nexus.', icon: 'tile', color: '#f0e060', place: O.STORM_TOWER });
add({ id: 'armazem', name: 'Armazém Rúnico', kind: 'placeable', desc: 'Conecta os baús na influência do Nexus: ao fabricar perto da Forja, os ingredientes saem também desses baús.', icon: 'tile', color: '#8a6ab0', place: O.STORAGE });
add({ id: 'colheitadeira', name: 'Colheitadeira', kind: 'placeable', desc: 'Colhe plantações maduras num raio de 2, replanta e entrega a colheita (esteira, baú ou chão). Requer o Nexus.', icon: 'tile', color: '#b0a040', place: O.HARVESTER });
add({ id: 'lamina_cristalina', name: 'Lâmina Cristalina', kind: 'gear', stack: 1, icon: 'sword', color: '#a0f0ff', special: 'shard', gear: { category: 'sword', material: 'mithril' },
  desc: 'Especial: cada golpe dispara três estilhaços de cristal à frente.' });
add({ id: 'arco_prismatico', name: 'Arco Prismático', kind: 'gear', stack: 1, icon: 'bow', color: '#e0a0ff', special: 'triple', gear: { category: 'bow', material: 'mithril' },
  desc: 'Especial: dispara três flechas em leque gastando apenas uma.' });
add({ id: 'chakram_tempestade', name: 'Chakram da Tempestade', kind: 'gear', stack: 1, icon: 'chakram', color: '#f0e060', special: 'storm', gear: { category: 'chakram', material: 'mithril' },
  desc: 'Especial: cada acerto descarrega um raio em até dois inimigos próximos.' });
add({ id: 'artefato_cristal', name: 'Artefato do Céu Cristalino', kind: 'special', stack: 1, desc: 'Artefato antigo da Provação de Cristal. Um dos três necessários à Forja Primordial.', icon: 'gem', color: '#a0f0ff' });
add({ id: 'artefato_abismo', name: 'Artefato da Terra Profunda', kind: 'special', stack: 1, desc: 'Artefato antigo da Provação Abissal. Um dos três necessários à Forja Primordial.', icon: 'gem', color: '#ff9040' });
add({ id: 'artefato_corrupcao', name: 'Artefato do Vazio', kind: 'special', stack: 1, desc: 'Artefato antigo da Provação Corrompida. Um dos três necessários à Forja Primordial.', icon: 'gem', color: '#c050e0' });
add({ id: 'lingote_primordial', name: 'Lingote Primordial', kind: 'resource', desc: 'Liga de mithril, cristal e energia domada. O material final de Avarra.', icon: 'ingot', color: '#ffe8a0' });
add({ id: 'chave_santuario', name: 'Chave do Santuário', kind: 'special', stack: 1, desc: 'Abre o portão selado do Santuário de Avarra, no extremo sul.', icon: 'seal', color: '#ffd070' });
add({ id: 'ancora_nexus', name: 'Âncora do Nexus', kind: 'placeable', desc: 'Viagem rápida: interaja com a âncora para voltar à Forja; na Forja, use o Nexus para ir à âncora. Só uma âncora fica ativa.', icon: 'tile', color: '#80e0ff', place: O.WAYSTONE });
add({ id: 'selo_guardiao', name: 'Selo do Guardião', kind: 'special', stack: 1, desc: 'Ofereça-o à Forja para despertar o Guardião do Nexus.', icon: 'seal', color: '#80d0ff' });
add({ id: 'coracao_guardiao', name: 'Coração do Guardião', kind: 'special', stack: 1, desc: 'Pulsa com a energia da antiga civilização. Evolui a Forja.', icon: 'gem', color: '#ff80c0' });
add({ id: 'irrigador', name: 'Irrigador', kind: 'placeable', desc: 'Mantém irrigado o solo arado num raio de 2. Requer a influência do Nexus.', icon: 'tile', color: '#5a8ab8', place: O.IRRIGATOR });
add({ id: 'coletor', name: 'Coletor', kind: 'placeable', desc: 'Recolhe itens soltos num raio de 4 para um baú adjacente. Requer o Nexus.', icon: 'tile', color: '#c0a040', place: O.COLLECTOR });
add({ id: 'alimentador', name: 'Alimentador', kind: 'placeable', desc: 'Alimenta animais domesticados (raio 5) com trigo ou sementes de um baú adjacente. Requer o Nexus.', icon: 'tile', color: '#a08050', place: O.FEEDER });
add({ id: 'fundidor', name: 'Fundidor Rúnico', kind: 'placeable', desc: 'Funde minério + carvão do baú à esquerda e entrega lingotes no baú à direita. Requer o Nexus.', icon: 'tile', color: '#7a6a8a', place: O.AUTO_SMELTER });

// Comida
add({ id: 'baga_lunar', name: 'Baga-lunar', kind: 'food', desc: 'Fruto azul que brilha à noite. Restaura 8 de vida.', icon: 'berry', color: '#6a8aff', food: { heal: 8 } });
add({ id: 'pao', name: 'Pão', kind: 'food', desc: 'Restaura 25 de vida.', icon: 'bread', color: '#d8a050', food: { heal: 25 } });
add({ id: 'carne_assada', name: 'Carne Assada', kind: 'food', desc: 'Restaura 30 de vida e concede Força (+15% dano) por 60s.', icon: 'meat', color: '#a05a30',
  food: { heal: 30, buff: { id: 'forca', duration: 60 } } });
add({ id: 'torta_baga', name: 'Torta de Baga', kind: 'food', desc: 'Restaura 35 de vida e concede Regeneração por 45s.', icon: 'pie', color: '#7a6ad0',
  food: { heal: 35, buff: { id: 'regen', duration: 45 } } });

// Sementes
add({ id: 'semente_trigo', name: 'Semente de Trigo', kind: 'seed', desc: 'Plante em solo arado e irrigue.', icon: 'seed', color: '#c8b060', crop: 'trigo' });
add({ id: 'semente_baga', name: 'Semente de Baga-lunar', kind: 'seed', desc: 'Cresce mais rápido à noite.', icon: 'seed', color: '#6a7ad0', crop: 'baga' });

// Ferramentas sem durabilidade
add({ id: 'enxada', name: 'Enxada', kind: 'tool', stack: 1, desc: 'Prepara o solo para plantio.', icon: 'hoe', color: '#a08050', tool: 'hoe' });
add({ id: 'regador', name: 'Regador', kind: 'tool', stack: 1, desc: 'Irriga o solo arado.', icon: 'can', color: '#5a8ab8', tool: 'can' });

// Construção
add({ id: 'bancada', name: 'Bancada', kind: 'placeable', desc: 'Estação de fabricação básica.', icon: 'tile', color: '#9a6a3a', place: O.WORKBENCH });
add({ id: 'fornalha', name: 'Fornalha', kind: 'placeable', desc: 'Funde minérios e cozinha alimentos.', icon: 'tile', color: '#6a6a70', place: O.FURNACE });
add({ id: 'bau', name: 'Baú', kind: 'placeable', desc: 'Armazena 18 pilhas de itens.', icon: 'tile', color: '#9a6a30', place: O.CHEST });
add({ id: 'tocha', name: 'Tocha', kind: 'placeable', desc: 'Ilumina os arredores. Segure-a para iluminar o caminho.', icon: 'tile', color: '#ffb040', place: O.TORCH });
add({ id: 'parede_madeira', name: 'Parede de Madeira', kind: 'placeable', desc: 'Parede simples.', icon: 'tile', color: '#8a5a2a', place: O.WOOD_WALL });
add({ id: 'parede_pedra', name: 'Parede de Pedra', kind: 'placeable', desc: 'Parede resistente.', icon: 'tile', color: '#7a7a82', place: O.STONE_WALL });
add({ id: 'porta', name: 'Porta', kind: 'placeable', desc: 'O jogador atravessa; criaturas não.', icon: 'tile', color: '#b07a3a', place: O.DOOR });
add({ id: 'cerca', name: 'Cerca', kind: 'placeable', desc: 'Delimita áreas e contém criaturas.', icon: 'tile', color: '#a0703a', place: O.FENCE });
add({ id: 'barricada', name: 'Barricada', kind: 'placeable', desc: 'Defesa robusta contra invasores.', icon: 'tile', color: '#7a5a2a', place: O.BARRICADE });
add({ id: 'piso_madeira', name: 'Piso de Madeira', kind: 'placeable', desc: 'Piso decorativo.', icon: 'tile', color: '#a87844', placeGround: G.WOOD_FLOOR });
add({ id: 'piso_pedra', name: 'Piso de Pedra', kind: 'placeable', desc: 'Piso decorativo.', icon: 'tile', color: '#8a8a90', placeGround: G.STONE_FLOOR });
add({ id: 'torre_flechas', name: 'Torre de Flechas', kind: 'placeable', desc: 'Dispara flechas contra inimigos próximos dentro da influência do Nexus. Gasta 1 flecha por disparo: abasteça com [E], com um baú vizinho, com a Oficina de Munição ou pelo Armazém Rúnico.', icon: 'tile', color: '#8a7050', place: O.ARROW_TOWER });

// Armaduras (um espaço)
add({ id: 'armadura_couro', name: 'Armadura de Couro', kind: 'armor', stack: 1, icon: 'armor', color: '#9a6a40',
  desc: 'Leve: +3 de defesa e +5% de velocidade.', equip: { slot: 'armor', weight: 'leve', def: 3, speed: 0.05 } });
add({ id: 'armadura_cobre', name: 'Armadura de Cobre', kind: 'armor', stack: 1, icon: 'armor', color: '#d88a48',
  desc: 'Intermediária: +7 de defesa.', equip: { slot: 'armor', weight: 'intermediária', def: 7 } });
add({ id: 'armadura_ferro', name: 'Armadura de Ferro', kind: 'armor', stack: 1, icon: 'armor', color: '#c8ccd4',
  desc: 'Pesada: +12 de defesa e -8% de velocidade.', equip: { slot: 'armor', weight: 'pesada', def: 12, speed: -0.08 } });
add({ id: 'armadura_prata', name: 'Armadura de Prata', kind: 'armor', stack: 1, icon: 'armor', color: '#eef2fa',
  desc: 'Mágica: +9 de defesa, +0,5 de regeneração e imunidade a teias.', equip: { slot: 'armor', weight: 'mágica', def: 9, regen: 0.5, immune: ['root'] } });
add({ id: 'armadura_mithril', name: 'Armadura de Mithril', kind: 'armor', stack: 1, icon: 'armor', color: '#7af0d0',
  desc: 'Leve e resistente: +14 de defesa, +6% de velocidade.', equip: { slot: 'armor', weight: 'leve', def: 14, speed: 0.06 } });
add({ id: 'amuleto_purificador', name: 'Amuleto Purificador', kind: 'accessory', stack: 1, icon: 'amulet', color: '#f0f0ff',
  desc: 'Imunidade à corrupção e +1 de regeneração. Essencial nas Terras Corrompidas.', equip: { slot: 'accessory', regen: 1, immune: ['corrupcao'] } });
add({ id: 'armadura_primordial', name: 'Armadura Primordial', kind: 'armor', stack: 1, icon: 'armor', color: '#ffe8a0',
  desc: 'Final: +20 de defesa, +1 de regeneração, imune à corrupção e a queimaduras.', equip: { slot: 'armor', weight: 'mágica', def: 20, regen: 1, immune: ['corrupcao', 'burn'] } });
add({ id: 'coroa_soberano', name: 'Coroa do Soberano', kind: 'accessory', stack: 1, icon: 'ring', color: '#ffd040',
  desc: 'Troféu do fim da campanha: +15% de dano, +5% de crítico e +1 de regeneração.', equip: { slot: 'accessory', dmg: 0.15, crit: 0.05, regen: 1 } });
// Acessórios especializados (Forja nível 3)
add({ id: 'anel_rubi', name: 'Anel de Rubi', kind: 'accessory', stack: 1, icon: 'ring', color: '#ff4a6a',
  desc: '+12% de dano.', equip: { slot: 'accessory', dmg: 0.12 } });
add({ id: 'anel_safira', name: 'Anel de Safira', kind: 'accessory', stack: 1, icon: 'ring', color: '#4a8aff',
  desc: '+8% de chance de crítico.', equip: { slot: 'accessory', crit: 0.08 } });
add({ id: 'amuleto_ancestral', name: 'Amuleto Ancestral', kind: 'accessory', stack: 1, icon: 'amulet', color: '#60e0d0',
  desc: 'Rolamento recarrega 40% mais rápido e imunidade a queimadura.', equip: { slot: 'accessory', rollCd: 0.4, immune: ['burn'] } });
// Acessórios (dois espaços)
add({ id: 'colar_presas', name: 'Colar de Presas', kind: 'accessory', stack: 1, icon: 'amulet', color: '#f0e4c8',
  desc: '+8% de dano. Feito com presas de Javaporco Azul.', equip: { slot: 'accessory', dmg: 0.08 } });
add({ id: 'amuleto_nevoa', name: 'Amuleto da Névoa', kind: 'accessory', stack: 1, icon: 'amulet', color: '#a8c8a0',
  desc: 'Imunidade a lentidão (névoas, teias leves e gelo).', equip: { slot: 'accessory', immune: ['slow'] } });
add({ id: 'botas_ligeiras', name: 'Botas Ligeiras', kind: 'accessory', stack: 1, icon: 'boots', color: '#8a5a3a',
  desc: '+12% de velocidade de movimento.', equip: { slot: 'accessory', speed: 0.12 } });
add({ id: 'amuleto_verdejante', name: 'Amuleto Verdejante', kind: 'accessory', stack: 1, icon: 'amulet', color: '#60d070',
  desc: 'Regeneração constante de +1,5 de vida/s.', equip: { slot: 'accessory', regen: 1.5 } });
add({ id: 'lanterna_cristal', name: 'Lanterna de Cristal', kind: 'accessory', stack: 1, icon: 'lantern', color: '#80e0ff',
  desc: 'Ilumina os arredores (+3 de raio de luz), ideal para cavernas.', equip: { slot: 'accessory', light: 3 } });
add({ id: 'anel_ima', name: 'Anel Magnético', kind: 'accessory', stack: 1, icon: 'ring', color: '#e0a040',
  desc: 'Atrai itens de mais longe (coleta automática ampliada).', equip: { slot: 'accessory', magnet: 2.5 } });
add({ id: 'amuleto_antidoto', name: 'Amuleto Antídoto', kind: 'accessory', stack: 1, icon: 'amulet', color: '#b080e0',
  desc: 'Imunidade a veneno e sangramento.', equip: { slot: 'accessory', immune: ['poison', 'bleed'] } });

// Equipamentos gerados: categoria × material
const GEAR_MATERIALS: Record<GearCategory, MaterialId[]> = {
  sword: ['madeira', 'pedra', 'cobre', 'ferro', 'prata', 'mithril', 'primordial'],
  spear: ['madeira', 'pedra', 'cobre', 'ferro', 'prata', 'mithril', 'primordial'],
  bow: ['madeira', 'cobre', 'ferro', 'prata', 'mithril', 'primordial'],
  pickaxe: ['madeira', 'pedra', 'cobre', 'ferro', 'prata', 'mithril', 'primordial'],
  axe: ['madeira', 'pedra', 'cobre', 'ferro', 'prata', 'mithril', 'primordial'],
  rapier: ['cobre', 'ferro', 'prata', 'mithril', 'primordial'],
  chakram: ['pedra', 'cobre', 'ferro', 'prata', 'mithril', 'primordial'],
  flail: ['pedra', 'cobre', 'ferro', 'prata', 'mithril', 'primordial'],
};

for (const cat of Object.keys(GEAR_MATERIALS) as GearCategory[]) {
  for (const mat of GEAR_MATERIALS[cat]) {
    const c = CATEGORIES[cat];
    const m = MATERIALS[mat];
    add({ id: `${cat}_${mat}`, name: `${c.name} ${m.adj}`, kind: 'gear', stack: 1, desc: c.desc, icon: cat, color: m.color, gear: { category: cat, material: mat } });
  }
}

export const gearItemId = (cat: GearCategory, mat: MaterialId) => `${cat}_${mat}`;
export const gearMaterials = (cat: GearCategory) => GEAR_MATERIALS[cat];

export function registerItem(d: ItemDef) {
  ITEMS[d.id] = d;
}

export function item(id: string): ItemDef {
  const d = ITEMS[id];
  if (!d) throw new Error(`Item desconhecido: ${id}`);
  return d;
}
export const hasItem = (id: string) => id in ITEMS;
export const allItems = () => Object.values(ITEMS);
