import type { GearCategory } from './items';
import { registerItem } from './items';

export type EssenceEffect = 'herd' | 'web' | 'beetle' | 'boar' | 'mist' | 'impact' | 'burn' | 'pierce' | 'riposte' | 'phoenix' | 'dragon' | 'void';

export interface EssenceDef {
  id: string;
  name: string;
  creature: string;
  compatible: GearCategory[];
  effect: EssenceEffect;
  desc: string;
  color: string;
}

export const ESSENCES: Record<string, EssenceDef> = {
  ovelhaca: { id: 'ovelhaca', name: 'Essência de Ovelhaca', creature: 'ovelhaca', compatible: ['sword'], effect: 'herd', color: '#f0e8d8',
    desc: 'Toque do Pastor: substitui o dano por empurrões fortes — ideal para conduzir animais ao curral. Só nasce com filhotes de Ovelhaca.' },
  aranha: { id: 'aranha', name: 'Essência de Aranha', creature: 'aranha', compatible: ['bow'], effect: 'web', color: '#b080e0',
    desc: '35% de chance das flechas prenderem o alvo em teias por 1,5s.' },
  escaravelho: { id: 'escaravelho', name: 'Essência de Escaravelho', creature: 'escaravelho', compatible: ['pickaxe'], effect: 'beetle', color: '#e0a040',
    desc: '+1 de poder de mineração e +35% de velocidade contra minérios resistentes.' },
  javaporco: { id: 'javaporco', name: 'Essência de Javaporco', creature: 'javaporco', compatible: ['sword', 'spear', 'rapier', 'flail', 'axe', 'pickaxe'], effect: 'boar', color: '#4a7ad0',
    desc: 'Investida Selvagem: o rolamento atropela inimigos (60% do dano da arma). Em machados e picaretas, Aríete: +30% de força contra árvores e rochas.' },
  cocatriz: { id: 'cocatriz', name: 'Essência de Cocatriz', creature: 'cocatriz', compatible: ['sword', 'rapier', 'spear'], effect: 'mist', color: '#c8d8b8',
    desc: 'Sopro da Cocatriz: o golpe solta uma névoa (raio de 2 blocos) que deixa os inimigos lentos por 1,5s. Recarga de 12s. Só nasce com filhotes de Cocatriz.' },
  salamandra: { id: 'salamandra', name: 'Essência de Salamandra', creature: 'salamandra', compatible: ['sword', 'spear', 'rapier', 'flail', 'chakram', 'bow'], effect: 'burn', color: '#ff7030',
    desc: 'Rara. Golpes incendeiam o alvo (queimadura: 4 de dano/s por 3s).' },
  matriarca: { id: 'matriarca', name: 'Essência da Matriarca', creature: 'matriarca', compatible: ['bow'], effect: 'pierce', color: '#e0c0ff',
    desc: 'Rara. Flechas atravessam todos os inimigos e têm 35% de chance de enredá-los.' },
  cavaleiro: { id: 'cavaleiro', name: 'Essência do Cavaleiro', creature: 'cavaleiro', compatible: ['sword', 'rapier'], effect: 'riposte', color: '#c0c8e0',
    desc: 'Rara. Contra-ataque: o primeiro golpe até 1,5s após um rolamento é sempre crítico e causa dano dobrado.' },
  fenix: { id: 'fenix', name: 'Essência da Fênix', creature: 'altar_cristal', compatible: ['sword', 'spear', 'bow', 'rapier', 'chakram', 'flail'], effect: 'phoenix', color: '#ffb040',
    desc: 'Extraordinária. Cada golpe restaura 6% do dano causado como vida.' },
  dragao: { id: 'dragao', name: 'Essência do Dragão', creature: 'altar_abismo', compatible: ['sword', 'spear', 'bow', 'rapier', 'chakram', 'flail'], effect: 'dragon', color: '#ff5030',
    desc: 'Extraordinária. Golpes incendeiam e deixam lento; 20% de chance de descarregar um raio encadeado.' },
  vazio: { id: 'vazio', name: 'Essência do Vazio', creature: 'altar_corrupcao', compatible: ['sword', 'spear', 'bow', 'rapier', 'chakram', 'flail'], effect: 'void', color: '#9040ff',
    desc: 'Extraordinária. Ignora defesa; 30% do dano atravessa escudos e placas de chefes.' },
  golem: { id: 'golem', name: 'Essência de Golem', creature: 'golem', compatible: ['flail'], effect: 'impact', color: '#a09080',
    desc: 'Aumenta a capacidade de impacto da maça: +25% de dano e +50% de recuo.' },
};

export const essence = (id: string | null | undefined) => (id ? ESSENCES[id] ?? null : null);
export const essenceItemId = (id: string) => `ess_${id}`;

for (const e of Object.values(ESSENCES)) {
  registerItem({ id: essenceItemId(e.id), name: e.name, kind: 'essence', stack: 20, desc: e.desc, icon: 'essence', color: e.color, essence: e.id });
}
