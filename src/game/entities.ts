import type { CreatureDef, StatusId } from '../content/creatures';
import type { GearCategory, MaterialId } from '../content/items';
import type { GearStats, ItemStack } from './gear';

export interface Status {
  id: StatusId;
  t: number;
  acc: number;
}

export interface Swing {
  kind: 'sword' | 'spear' | 'rapier' | 'tool';
  t: number;
  dur: number;
  angle: number;
  range: number;
  arc: number;
  hit: Set<number>;
  stats: GearStats | null;
  uid: number | null;
  essence: string | null;
  landed: boolean;
}

export interface Player {
  x: number;
  y: number;
  r: number;
  layer: number;
  hp: number;
  maxHp: number;
  aim: number;
  facing: 1 | -1;
  moving: boolean;
  walkT: number;
  rollT: number;
  rollCd: number;
  rollDx: number;
  rollDy: number;
  invuln: number;
  hurtT: number;
  attackCd: number;
  swing: Swing | null;
  charge: number;
  statuses: Status[];
  lastDamageT: number;
  selected: number;
  eatCd: number;
  dead: boolean;
  deathT: number;
  /** maça com corrente: tempo girando (0 = parada) */
  spin: number;
  spinAngle: number;
  spinHits: Map<number, number>;
  /** janela de contra-ataque (Essência do Cavaleiro) */
  ripT: number;
  /** inimigos já atropelados neste rolamento (Essência de Javaporco) */
  rollHits: Set<number>;
}

/** Arma arremessada que retorna (chakram) ou é puxada de volta (maça). */
export interface Thrown {
  kind: 'chakram' | 'flail';
  x: number;
  y: number;
  dirX: number;
  dirY: number;
  speed: number;
  phase: 'out' | 'back';
  dist: number;
  maxDist: number;
  layer: number;
  stats: GearStats;
  uid: number | null;
  essence: string | null;
  dmgMul: number;
  hits: Set<number>;
  landed: boolean;
  rot: number;
  storm?: boolean;
}

/** Animal domesticado (pecuária). */
export interface Tamed {
  homeX: number;
  homeY: number;
  /** segundos restantes de saciedade */
  fed: number;
  /** segundos até a próxima produção */
  prod: number;
  /** recarga de reprodução */
  love: number;
  /** > 0: filhote crescendo */
  grow: number;
}

/** Estado do chefe Guardião do Nexus. */
export interface BossState {
  phase: 1 | 2;
  shield: boolean;
  stun: number;
  cd: number;
  attack: 'none' | 'slam' | 'charge' | 'charging' | 'ring' | 'wave' | 'rockfall' | 'volley' | 'slash' | 'swordwave' | 'orbs' | 'beam' | 'blink' | 'summon';
  t: number;
  dirX: number;
  dirY: number;
  hitDone: boolean;
  thresholds: number[];
  ringT: number;
  /** Titã: placas minerais restantes e vida da placa atual */
  plates: number;
  plateHp: number;
  regrown: boolean;
  /** Matriarca: recarga de invocação de filhotes */
  summonT: number;
  /** Cavaleiro: golpes aparados na guarda e combo restante */
  guardHits: number;
  combo: number;
  /** centro da arena (Soberano e Ecos) */
  cx: number;
  cy: number;
  poolT: number;
  enraged: boolean;
  collapseT: number;
}

export type MobState = 'idle' | 'wander' | 'chase' | 'windup' | 'recover' | 'flee' | 'lunge' | 'circle';

export interface Mob {
  uid: number;
  def: CreatureDef;
  x: number;
  y: number;
  r: number;
  layer: number;
  hp: number;
  maxHp: number;
  kbx: number;
  kby: number;
  state: MobState;
  stateT: number;
  dirX: number;
  dirY: number;
  attackCd: number;
  statuses: Status[];
  flash: number;
  weapon: { category: GearCategory; material: MaterialId } | null;
  invasion: boolean;
  angleOffset: number;
  facing: 1 | -1;
  animT: number;
  hitDuringLunge: boolean;
  steerT: number;
  steerAngle: number;
  /** passivo: tempo restante de fuga */
  fear: number;
  tamed?: Tamed | null;
  boss?: BossState | null;
  /** Foco de Corrupção: chave da posição no mundo */
  focusKey?: string;
  /** guardião de uma Provação de altar */
  trial?: boolean;
  /** Eco fortalecido de um chefe (pós-jogo) */
  echo?: boolean;
  /** Cocatriz: momento em que a névoa volta a ficar disponível */
  cloudCd?: number;
  /** Javaporco: investida em curso, atordoamento e visita às plantações */
  charging?: boolean;
  stunT?: number;
  cropT?: { x: number; y: number; t: number } | null;
  cropCd?: number;
  /** guarda de acampamento goblin */
  campKey?: string;
  campHome?: { x: number; y: number };
  /** veterania 0..3: mais vida e dano, elmo visível */
  rank?: number;
  /** ângulo do escudo do hobgoblin */
  guardAng?: number;
}

export interface Projectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  layer: number;
  dmg: number;
  kb: number;
  crit: boolean;
  from: 'player' | 'mob' | 'tower';
  life: number;
  web: boolean;
  essence?: string | null;
  silver?: boolean;
  /** status aplicado ao jogador (projéteis inimigos) */
  status?: { id: import('../content/creatures').StatusId; duration: number } | null;
  /** flechas que atravessam: inimigos já atingidos */
  pierced?: number[];
  slow?: boolean;
  /** projétil teleguiado: velocidade de curva (rad/s) */
  homing?: number;
  /** projétil especial: raio encadeado ao acertar */
  storm?: boolean;
}

/** Onda de impacto em anel (Titã): role através dela. */
export interface Wave {
  x: number;
  y: number;
  r: number;
  speed: number;
  max: number;
  layer: number;
  dmg: number;
  hit: boolean;
}

/** Área marcada que recebe um golpe após um atraso (desmoronamento). */
export interface Hazard {
  x: number;
  y: number;
  r: number;
  t: number;
  total: number;
  dmg: number;
  layer: number;
}

export interface Drop {
  x: number;
  y: number;
  layer: number;
  stack: ItemStack;
  age: number;
  z: number;
  vz: number;
}

export interface Bag {
  uid: number;
  x: number;
  y: number;
  layer: number;
  items: ItemStack[];
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  color: string;
  size: number;
  layer: number;
}

export interface FloatText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  layer: number;
}
