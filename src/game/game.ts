import { World, tileKey } from '../world/world';
import { SURFACE, CAVE, DEEP, ABYSS, SPAWN, FORGE_ORIGIN, NEXUS_POS, CHUNK, GUARANTEED_DESCENT, NEST, TITAN_ARENA, ARENA_R, GUARANTEED_KEEP, KEEP_R, ALTAR_CRYSTAL, ALTAR_ABYSS, ALTAR_CORRUPT, SANCTUARY, SANCT_R } from '../world/worldgen';
import { LORE } from '../content/lore';
import { Rng, hash2 } from '../engine/rng';
import { moveBody, overlapsSolid, angleDiff, pointSegment } from '../engine/collision';
import type { Input } from '../engine/input';
import { G, O, objDef, groundDef, type Drop as TileDrop } from '../content/tiles';
import { item, CATEGORIES, type Rarity, gearItemId, gearMaterials, type GearCategory, type MaterialId } from '../content/items';
import { CREATURES, type CreatureDef, type StatusId, type Biome } from '../content/creatures';
import { essence, essenceItemId, ESSENCES } from '../content/essences';
import { LOOT } from '../content/loot';
import { RECIPES, type Recipe, type Station } from '../content/recipes';
import { modifier, rollModifier } from '../content/modifiers';
import { Inventory } from './inventory';
import {
  createGear, gearStats, displayName, repairCost, applyRepair, recycleResult, reforgeCost, applyReforge,
  insertEssence, removeEssence, canInsertEssence, type ItemStack, type Cost,
} from './gear';
import { craft, maxCraftable, recipeAvailable, type ItemSource } from './crafting';
import type { Player, Mob, Projectile, Drop, Bag, Particle, FloatText, Status, Swing, Thrown, Tamed, Wave, Hazard, BossState } from './entities';
import { updateMob } from './ai';
import type { SfxName, MusicMood } from '../engine/audio';

export const TILE = 16;
export const DAY_LENGTH = 420; // segundos reais por dia
export const NEXUS_RADIUS = 8;
export const NEXUS_RADIUS_2 = 13;
export const NEXUS_RADIUS_3 = 16;
export const NEXUS_RADIUS_4 = 20;
export const NEXUS_RADIUS_5 = 26;
export const FORGE5_COST: Cost[] = [
  { id: 'artefato_cristal', count: 1 },
  { id: 'artefato_abismo', count: 1 },
  { id: 'artefato_corrupcao', count: 1 },
  { id: 'po_arcano', count: 20 },
];

export const ACT5_OBJECTIVES: Objective[] = [
  { id: 'altar_cristal', text: 'Supere a Provação do Altar de Cristal (Floresta de Cristal)' },
  { id: 'altar_abismo', text: 'Supere a Provação do Altar Abissal (arena do Titã)' },
  { id: 'altar_corrupcao', text: 'Supere a Provação do Altar Corrompido (oeste das Terras Corrompidas)' },
  { id: 'ancora', text: 'Posicione uma Âncora do Nexus para viajar rápido' },
  { id: 'forja5', text: 'Desperte a Forja Primordial com os três artefatos' },
  { id: 'equip_final', text: 'Forje um equipamento primordial' },
  { id: 'santuario', text: 'Abra o portão do Santuário de Avarra (extremo sul) com a Chave' },
  { id: 'soberano', text: 'Derrote o Soberano da Corrupção' },
];

export const POSTGAME_OBJECTIVES: Objective[] = [
  { id: 'eco', text: 'Derrote um Eco fortalecido (painel da Forja)' },
  { id: 'bestiario', text: 'Descubra todas as criaturas do bestiário' },
  { id: 'registros', text: 'Encontre todos os registros da antiga civilização' },
  { id: 'focos10', text: 'Purifique 10 Focos de Corrupção' },
];
export const FORGE4_COST: Cost[] = [
  { id: 'cristal_magico', count: 12 },
  { id: 'lingote_mithril', count: 6 },
  { id: 'po_arcano', count: 10 },
];

export const ACT4_OBJECTIVES: Objective[] = [
  { id: 'cristal', text: 'Colete um cristal mágico na Floresta de Cristal (a leste)' },
  { id: 'mithril', text: 'Minere mithril nas Cavernas Profundas (picareta de prata)' },
  { id: 'forja4', text: 'Desperte a Forja Etérea (12 cristais, 6 lingotes de mithril, 10 pó arcano)' },
  { id: 'equip_mithril', text: 'Forje um equipamento de mithril' },
  { id: 'torre_elemental', text: 'Construa uma torre elemental (fogo, gelo ou raios)' },
  { id: 'armazem', text: 'Conecte a Forja aos baús com um Armazém Rúnico' },
  { id: 'colheitadeira', text: 'Automatize uma colheita com a Colheitadeira' },
  { id: 'corrupcao', text: 'Entre nas Terras Corrompidas, ao sul (Amuleto Purificador recomendado)' },
  { id: 'focos', text: 'Destrua 3 Focos de Corrupção' },
  { id: 'especial', text: 'Forje um equipamento especial' },
  { id: 'cavaleiro', text: '(Opcional) Derrote o Cavaleiro Esquecido na fortaleza das Terras Corrompidas' },
];
const TOWER_IDS = new Set<number>([O.ARROW_TOWER, O.FIRE_TOWER, O.ICE_TOWER, O.STORM_TOWER]);
const CONV_DIR: Record<number, [number, number]> = { [O.CONV_E]: [1, 0], [O.CONV_S]: [0, 1], [O.CONV_W]: [-1, 0], [O.CONV_N]: [0, -1] };

export const ACT3_OBJECTIVES: Objective[] = [
  { id: 'abismo', text: 'Desça às Cavernas Profundas (fenda ao fim da passagem nas Intermediárias)' },
  { id: 'prata', text: 'Minere prata (exige picareta de ferro)' },
  { id: 'lingote_prata', text: 'Funda um lingote de prata' },
  { id: 'equip_prata', text: 'Forje um equipamento de prata (afinidade mágica)' },
  { id: 'inscricao', text: 'Leia uma inscrição nas Ruínas Enterradas' },
  { id: 'essencia_rara', text: 'Obtenha uma essência rara (Salamandra ou Matriarca)' },
  { id: 'transporte', text: 'Leve um item até um baú por transportadores (extrator → esteira → baú)' },
  { id: 'tita', text: 'Derrote o Titã das Profundezas na arena ancestral' },
  { id: 'forja3', text: 'Entregue o Núcleo do Titã à Forja (nível 3)' },
  { id: 'matriarca', text: '(Opcional) Derrote a Matriarca das Teias em seu ninho' },
];
export const REACTIVATION_COST: Cost[] = [
  { id: 'lingote_cobre', count: 8 },
  { id: 'pedra', count: 20 },
  { id: 'nucleo_runico', count: 1 },
];
const HOTBAR = 9;
const INV_SIZE = 36;
const CHEST_SIZE = 18;
const REACH = 2.6;
const PLACE_REACH = 4.5;

export type Panel = 'none' | 'inventory' | 'chest' | 'forge' | 'bestiary' | 'map' | 'lore' | 'ending';

export interface Objective {
  id: string;
  text: string;
}

export const ACT2_OBJECTIVES: Objective[] = [
  { id: 'domesticar', text: 'Domestique uma Ovelhaca (trigo) ou Cocatriz (sementes)' },
  { id: 'cria', text: 'Alimente dois animais domesticados para que se reproduzam' },
  { id: 'profundezas', text: 'Desça às Cavernas Intermediárias (passagem antiga na 1ª caverna)' },
  { id: 'ferro', text: 'Funda um lingote de ferro' },
  { id: 'equip_ferro', text: 'Forje um equipamento ou armadura de ferro' },
  { id: 'selo', text: 'Forje o Selo do Guardião na Forja' },
  { id: 'guardiao', text: 'Derrote o Guardião do Nexus' },
  { id: 'evoluir', text: 'Evolua a Forja com o Coração do Guardião' },
  { id: 'maquina', text: 'Construa uma máquina dentro da influência do Nexus' },
];

export const OBJECTIVES: Objective[] = [
  { id: 'madeira', text: 'Colete 10 de madeira' },
  { id: 'bancada', text: 'Fabrique e posicione uma bancada' },
  { id: 'caverna', text: 'Encontre uma caverna e desça' },
  { id: 'cobre', text: 'Obtenha minério de cobre' },
  { id: 'lingote', text: 'Funda um lingote de cobre na fornalha' },
  { id: 'nucleo', text: 'Encontre um Núcleo Rúnico em ruínas antigas' },
  { id: 'forja', text: 'Reative a Forja (8 lingotes de cobre, 20 pedras, Núcleo Rúnico)' },
  { id: 'essencia', text: 'Insira uma essência em um equipamento' },
  { id: 'colheita', text: 'Plante, irrigue e colha uma plantação' },
  { id: 'armadura', text: 'Fabrique e equipe uma armadura' },
  { id: 'invasao', text: 'Limpe um acampamento goblin (ou repila uma invasão à Forja)' },
];

export interface BestiaryEntry {
  seen: boolean;
  kills: number;
  essence: boolean;
}

export interface Toast {
  id: number;
  text: string;
  color: string;
  t: number;
}

export class Game {
  world: World;
  rng: Rng;
  input: Input | null = null;
  player: Player;
  inventory = new Inventory(INV_SIZE);
  /** 0 = armadura, 1 e 2 = acessórios */
  equipment: (ItemStack | null)[] = [null, null, null];
  mobs: Mob[] = [];
  projectiles: Projectile[] = [];
  thrown: Thrown[] = [];
  drops: Drop[] = [];
  bags: Bag[] = [];
  particles: Particle[] = [];
  texts: FloatText[] = [];
  time = { day: 1, hour: 7 };
  forge = { active: false, nexusHp: 300, nexusMax: 300, weakened: false, activatedDay: 0, level: 1 };
  act = 1;
  bossDefeated = false;
  titanDefeated = false;
  matriarchDay = 0;
  lore = new Set<number>();
  destroyedFoci = new Set<string>();
  altarsDone = new Set<string>();
  sanctuaryOpen = false;
  sovereignDefeated = false;
  campaignComplete = false;
  anchor: { layer: number; x: number; y: number } | null = null;
  trial: { key: string; artifact: string; essence: string; pool: string[]; x: number; y: number; layer: number; wave: number; pause: number } | null = null;
  beams: { x: number; y: number; a: number; len: number; t: number; tele: number; dur: number; rot: number; dmg: number; layer: number; hitCd: number; owner: number }[] = [];
  pools: { x: number; y: number; r: number; t: number; layer: number }[] = [];
  knightDefeated = false;
  bolts: { x1: number; y1: number; x2: number; y2: number; t: number; layer: number }[] = [];
  private bossTimer = 0;
  waves: Wave[] = [];
  hazards: Hazard[] = [];
  private machines = new Map<string, { x: number; y: number; id: number; cd: number; status: 'on' | 'idle' | 'off' }>();
  defense = { wave: 0, nextDay: 0, warned: false, active: false, enabled: false };
  /** munição carregada em cada torre (disparos), chave "x,y" */
  towerAmmo = new Map<string, number>();
  /** celular: menos partículas */
  lowFx = false;
  bestiary: Record<string, BestiaryEntry> = {};
  objectives = new Set<string>();
  ui = {
    panel: 'none' as Panel,
    held: null as ItemStack | null,
    chestKey: null as string | null,
    forgeUid: null as number | null,
    toasts: [] as Toast[],
    craftFilter: '' as string,
    loreId: 0,
  };
  dev = { hitboxes: false, noLight: false, god: false, perf: false, fullMap: false };
  cam = { x: 0, y: 0, w: 960, h: 540, scale: 3 };
  stats = { fps: 0, frameMs: 0 };
  elapsed = 0;
  private nextMobUid = 1;
  private toastId = 1;
  private spawnTimer = 0;
  private towerTimer = 0;
  private towers: { x: number; y: number; cd: number; id: number }[] = [];
  private exploreTimer = 0;
  private warnCd = 0;
  private listeners = new Set<() => void>();
  mouseOverUi = false;
  /** saída de áudio (injetada pela UI; nula nos testes) */
  audio: { play(name: SfxName, vol?: number): void } | null = null;

  sfx(name: SfxName, x?: number, y?: number) {
    if (!this.audio) return;
    const p = this.player;
    const vol = x === undefined || y === undefined ? 1 : 1 - Math.hypot(x - p.x, y - p.y) / 18;
    this.audio.play(name, vol);
  }

  musicMood(): MusicMood {
    const p = this.player;
    if (this.defense.active) return 'battle';
    if (this.mobs.some((m) => m.def.hostile && m.layer === p.layer && Math.hypot(m.x - p.x, m.y - p.y) < 7 && m.state !== 'idle' && m.state !== 'wander')) return 'battle';
    if (this.mobs.some((m) => m.def.boss)) return 'battle';
    if (p.layer !== SURFACE) return 'cave';
    return this.isNight() ? 'night' : 'day';
  }

  constructor(seed: number) {
    this.world = new World(seed);
    this.rng = new Rng(hash2(seed, 99, 7));
    this.player = this.makePlayer();
    for (const id of Object.keys(CREATURES)) this.bestiary[id] = { seen: false, kills: 0, essence: false };
  }

  get seed() {
    return this.world.seed;
  }

  private makePlayer(): Player {
    return {
      x: SPAWN.x, y: SPAWN.y, r: 0.3, layer: SURFACE, hp: 100, maxHp: 100, aim: 0, facing: 1, moving: false, walkT: 0,
      rollT: 0, rollCd: 0, rollDx: 0, rollDy: 0, invuln: 0, hurtT: 0, attackCd: 0, swing: null, charge: 0, statuses: [],
      lastDamageT: -99, selected: 0, eatCd: 0, dead: false, deathT: 0, spin: 0, spinAngle: 0, spinHits: new Map(), ripT: 0, rollHits: new Set(),
    };
  }

  /** Inventário inicial: equipamento rudimentar. */
  newGameKit(touch = false) {
    const kit = [
      createGear('sword_madeira', this.rng, { rarity: 'comum', modifier: null }),
      createGear('pickaxe_madeira', this.rng, { rarity: 'comum', modifier: null }),
      createGear('axe_madeira', this.rng, { rarity: 'comum', modifier: null }),
      { id: 'baga_lunar', count: 5 },
      { id: 'tocha', count: 4 },
    ];
    for (const s of kit) this.inventory.add(s);
    this.toast('Daniel desperta diante de uma Forja esquecida...', '#ffd080');
    if (touch) this.toast('Joystick move · ⚔ ataca (mira automática) · ↻ rola · E interage · 🎒 inventário', '#cfe8ff');
    else this.toast('WASD move · Clique ataca/usa · Espaço rola · E interage · I inventário', '#cfe8ff');
  }

  // ---------- UI bridge ----------
  subscribe(fn: () => void) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }
  changed() {
    for (const f of this.listeners) f();
  }

  toast(text: string, color = '#ffffff') {
    this.ui.toasts.push({ id: this.toastId++, text, color, t: 5 });
    if (this.ui.toasts.length > 6) this.ui.toasts.shift();
    this.changed();
  }

  floatText(x: number, y: number, text: string, color: string, layer = this.player.layer) {
    this.texts.push({ x, y, text, color, life: 1, layer });
  }

  burst(x: number, y: number, color: string, n = 8, speed = 3, layer = this.player.layer) {
    for (let i = 0; i < n; i++) {
      if (this.particles.length > (this.lowFx ? 220 : 600)) this.particles.shift();
      const a = this.rng.float() * Math.PI * 2;
      const s = speed * (0.3 + this.rng.float());
      this.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.5, max: 0.5, color, size: 1 + this.rng.int(0, 1), layer });
    }
  }

  setPanel(p: Panel) {
    if (this.ui.panel === p) p = 'none';
    if (p === 'none' || p === 'bestiary' || p === 'map') this.returnHeld();
    if (p !== 'chest') this.ui.chestKey = null;
    this.ui.panel = p;
    this.changed();
  }

  // ---------- Consultas ----------
  get selectedStack(): ItemStack | null {
    return this.inventory.slots[this.player.selected];
  }

  private lastMoveDir = { x: 1, y: 0 };

  /** Mira automática no modo toque: inimigo hostil mais próximo à vista, senão a direção do movimento. */
  private touchAim(): { x: number; y: number } {
    const p = this.player;
    let best: Mob | null = null;
    let bd = 7;
    for (const m of this.mobs) {
      if (m.layer !== p.layer || !m.def.hostile) continue;
      const d = Math.hypot(m.x - p.x, m.y - p.y);
      if (d < bd && this.lineOfSight(p.layer, p.x, p.y, m.x, m.y)) {
        bd = d;
        best = m;
      }
    }
    if (best) return { x: best.x, y: best.y };
    return { x: p.x + this.lastMoveDir.x * 1.3, y: p.y + this.lastMoveDir.y * 1.3 };
  }

  mouseWorld() {
    const inp = this.input;
    const px = TILE * this.cam.scale;
    if (!inp) return { x: this.player.x, y: this.player.y };
    if (inp.touchMode) return this.touchAim();
    return { x: this.cam.x + (inp.mouseX - this.cam.w / 2) / px, y: this.cam.y + (inp.mouseY - this.cam.h / 2) / px };
  }

  nexusCenter() {
    return { x: NEXUS_POS.x + 0.5, y: NEXUS_POS.y + 0.5 };
  }
  forgeCenter() {
    return { x: FORGE_ORIGIN.x + 1.5, y: FORGE_ORIGIN.y + 1 };
  }

  inNexusRadius(x: number, y: number, layer = SURFACE) {
    const n = this.nexusCenter();
    return layer === SURFACE && Math.hypot(x - n.x, y - n.y) <= this.nexusRadius();
  }

  nexusRadius() {
    return this.forge.level >= 5 ? NEXUS_RADIUS_5 : this.forge.level >= 4 ? NEXUS_RADIUS_4 : this.forge.level >= 3 ? NEXUS_RADIUS_3 : this.forge.level >= 2 ? NEXUS_RADIUS_2 : NEXUS_RADIUS;
  }

  playerSolid = (tx: number, ty: number) => this.world.solid(this.player.layer, tx, ty);
  mobSolid(layer: number) {
    return (tx: number, ty: number) => this.world.blocksEnemies(layer, tx, ty);
  }

  isNight() {
    return this.time.hour < 6 || this.time.hour >= 19.5;
  }

  /** luz ambiente 0..1 */
  ambient(): number {
    if (this.player.layer !== SURFACE) return 0;
    const h = this.time.hour;
    if (h >= 7 && h < 18) return 1;
    if (h >= 18 && h < 20) return 1 - ((h - 18) / 2) * 0.78;
    if (h >= 5 && h < 7) return 0.22 + ((h - 5) / 2) * 0.78;
    return 0.22;
  }

  regionName(): string {
    const p = this.player;
    if (p.layer === SURFACE) {
      if (Math.hypot(p.x - SANCTUARY.x, p.y - SANCTUARY.y) <= SANCT_R + 2) return 'Santuário de Avarra';
      if (Math.abs(p.x - GUARANTEED_KEEP.x) <= KEEP_R && Math.abs(p.y - GUARANTEED_KEEP.y) <= KEEP_R) return 'Fortaleza Esquecida';
      const bio = this.world.gen.biomeAt(Math.floor(p.x), Math.floor(p.y));
      if (bio === 'corrupted') return 'Terras Corrompidas';
      if (bio === 'crystal') return 'Floresta de Cristal';
    }
    if (p.layer === ABYSS) return Math.hypot(p.x - TITAN_ARENA.x, p.y - TITAN_ARENA.y) <= ARENA_R ? 'Arena do Titã' : 'Cavernas Profundas';
    if (p.layer === DEEP) return Math.hypot(p.x - NEST.x, p.y - NEST.y) < 8 ? 'Ninho da Matriarca' : 'Cavernas Intermediárias';
    if (p.layer === CAVE) return 'Cavernas Superficiais';
    const f = this.forgeCenter();
    if (Math.hypot(p.x - f.x, p.y - f.y) < 12) return 'Forja Esquecida';
    return this.world.gen.biomeAt(Math.floor(p.x), Math.floor(p.y)) === 'forest' ? 'Floresta Esmeralda' : 'Planícies de Avarra';
  }

  stations(): Set<Station> {
    const p = this.player;
    const s = new Set<Station>(['hand']);
    for (const st of this.world.stationsNear(p.layer, p.x, p.y, 4)) s.add(st);
    const f = this.forgeCenter();
    if (p.layer === SURFACE && this.forge.active && Math.hypot(p.x - f.x, p.y - f.y) < 5) {
      s.add('forge');
      if (this.forge.level >= 2) s.add('forge2');
      if (this.forge.level >= 3) s.add('forge3');
      if (this.forge.level >= 4) s.add('forge4');
      if (this.forge.level >= 5) s.add('forge5');
    }
    return s;
  }

  nearForge() {
    const f = this.forgeCenter();
    return this.player.layer === SURFACE && Math.hypot(this.player.x - f.x, this.player.y - f.y) < 4;
  }

  lineOfSight(layer: number, x0: number, y0: number, x1: number, y1: number) {
    const d = Math.hypot(x1 - x0, y1 - y0);
    const n = Math.ceil(d / 0.4);
    for (let i = 1; i < n; i++) {
      const x = x0 + ((x1 - x0) * i) / n;
      const y = y0 + ((y1 - y0) * i) / n;
      if (this.world.opaque(layer, Math.floor(x), Math.floor(y)) || objDef(this.world.obj(layer, Math.floor(x), Math.floor(y))).solid && objDef(this.world.obj(layer, Math.floor(x), Math.floor(y))).structure)
        return false;
    }
    return true;
  }

  // ---------- Loop ----------
  /** painéis que pausam a simulação */
  paused() {
    return this.ui.panel !== 'none' && this.ui.panel !== 'ending' && !this.player.dead;
  }

  update(dt: number) {
    dt = Math.min(dt, 0.05);
    const inp = this.input;
    if (inp) this.handleKeys(inp);
    if (this.paused()) {
      for (const t of this.ui.toasts) t.t -= dt;
      if (this.ui.toasts.some((t) => t.t <= 0)) {
        this.ui.toasts = this.ui.toasts.filter((t) => t.t > 0);
        this.changed();
      }
      inp?.endFrame();
      return;
    }
    this.elapsed += dt;

    this.time.hour += (dt * 24) / DAY_LENGTH;
    if (this.time.hour >= 24) {
      this.time.hour -= 24;
      this.time.day++;
    }

    this.world.manage(this.player.layer, this.player.x, this.player.y, 2);
    this.updatePlayer(dt);
    for (const m of this.mobs) if (m.layer === this.player.layer || m.invasion) updateMob(this, m, dt), this.tickStatuses(m, dt);
    this.updateProjectiles(dt);
    this.updateThrown(dt);
    this.updateClouds(dt);
    this.updateDrops(dt);
    this.updateCrops(dt);
    this.updateTowers(dt);
    this.updateMachines(dt);
    this.updateAnimals(dt);
    this.updateConveyors(dt);
    this.updateWavesAndHazards(dt);
    this.updateBeamsAndPools(dt);
    this.updateTrial(dt);
    this.bossTimer -= dt;
    if (this.bossTimer <= 0) {
      this.bossTimer = 0.5;
      this.updateBossTriggers();
    }
    this.updateDefense();
    this.spawnLogic(dt);
    this.updateCamps(dt);
    this.updateFx(dt);
    this.updateObjectives();

    this.exploreTimer -= dt;
    if (this.exploreTimer <= 0) {
      this.exploreTimer = 0.15;
      this.explore();
    }
    for (const t of this.ui.toasts) t.t -= dt;
    if (this.ui.toasts.some((t) => t.t <= 0)) {
      this.ui.toasts = this.ui.toasts.filter((t) => t.t > 0);
      this.changed();
    }
    this.cam.x += (this.player.x - this.cam.x) * Math.min(1, dt * 10);
    this.cam.y += (this.player.y - this.cam.y) * Math.min(1, dt * 10);
    inp?.endFrame();
  }

  private handleKeys(inp: Input) {
    if (inp.pressed('escape')) {
      if (this.ui.panel !== 'none') this.setPanel('none');
    }
    if (inp.pressed('inventory') || inp.pressed('craft')) this.setPanel(this.ui.panel === 'chest' || this.ui.panel === 'forge' ? 'none' : 'inventory');
    if (inp.pressed('map')) this.setPanel('map');
    if (inp.pressed('bestiary')) this.setPanel('bestiary');
    for (let i = 1; i <= 9; i++)
      if (inp.pressed(`hot${i}` as 'hot1')) {
        this.player.selected = i - 1;
        this.player.charge = 0;
        this.changed();
      }
    if (inp.wheel !== 0 && !this.mouseOverUi) {
      this.player.selected = (this.player.selected + inp.wheel + HOTBAR) % HOTBAR;
      this.player.charge = 0;
      this.changed();
    }
  }

  // ---------- Jogador ----------
  private updatePlayer(dt: number) {
    const p = this.player;
    const inp = this.input;
    p.invuln -= dt;
    p.ripT = Math.max(0, p.ripT - dt);
    p.hurtT -= dt;
    p.rollCd -= dt;
    p.attackCd -= dt;
    p.eatCd -= dt;
    this.warnCd -= dt;
    if (p.dead) {
      p.deathT -= dt;
      if (p.deathT <= 0) this.respawn();
      return;
    }
    this.tickStatuses(p, dt);

    // regeneração
    const sinceHit = this.elapsed - p.lastDamageT;
    const corrupted = p.statuses.some((s) => s.id === 'corrupcao');
    let regen = sinceHit > 6 && !corrupted ? 1 : 0;
    if (this.forge.active && !this.forge.weakened && this.inNexusRadius(p.x, p.y, p.layer)) regen += 3;
    if (p.statuses.some((s) => s.id === 'regen')) regen += 2;
    regen += this.equipStats().regen;
    p.maxHp = this.maxHpFor();
    p.hp = Math.min(p.maxHp, p.hp + regen * dt);

    if (!inp) return;
    const mw = this.mouseWorld();
    p.aim = Math.atan2(mw.y - p.y, mw.x - p.x);
    p.facing = Math.cos(p.aim) >= 0 ? 1 : -1;

    let mx = (inp.isDown('right') ? 1 : 0) - (inp.isDown('left') ? 1 : 0);
    let my = (inp.isDown('down') ? 1 : 0) - (inp.isDown('up') ? 1 : 0);
    if (Math.hypot(inp.joyX, inp.joyY) > 0.15) {
      mx = inp.joyX;
      my = inp.joyY;
    }
    let ml = Math.hypot(mx, my);
    if (ml > 1) {
      mx /= ml;
      my /= ml;
      ml = 1;
    }
    if (ml > 0.15) this.lastMoveDir = { x: mx / ml, y: my / ml };
    const rooted = p.statuses.some((s) => s.id === 'root');
    if (inp.pressed('roll') && p.rollCd <= 0 && !rooted) {
      p.rollT = 0.32;
      p.rollCd = 0.75 * (1 - this.equipStats().rollCd);
      if (this.selectedStack?.gear?.essence === 'cavaleiro') p.ripT = 1.8;
      p.invuln = Math.max(p.invuln, 0.26);
      p.rollDx = ml > 0 ? mx : Math.cos(p.aim);
      p.rollDy = ml > 0 ? my : Math.sin(p.aim);
      p.charge = 0;
      p.rollHits.clear();
      this.burst(p.x, p.y + 0.3, '#c8b890', 6, 2);
      this.sfx('roll');
    }
    let vx: number;
    let vy: number;
    if (p.rollT > 0) {
      p.rollT -= dt;
      vx = p.rollDx * 10.5;
      vy = p.rollDy * 10.5;
      this.rollTrample();
    } else {
      let speed = 4.4 * (1 + this.equipStats().speed);
      if (p.charge > 0) speed *= 0.55;
      if (p.spin > 0) speed *= 0.7;
      if (p.statuses.some((s) => s.id === 'slow')) speed *= 0.5;
      if (rooted) speed = 0;
      vx = mx * speed;
      vy = my * speed;
    }
    p.moving = Math.abs(vx) + Math.abs(vy) > 0.1;
    if (p.moving) p.walkT += dt;
    moveBody(p, vx * dt, vy * dt, this.playerSolid);

    // swing ativo
    if (p.swing) this.updateSwing(dt);

    // interação
    if (inp.pressed('interact') || (inp.rightPressed && !this.mouseOverUi)) this.interact();

    // uso do item
    const stack = this.selectedStack;
    const d = stack ? item(stack.id) : null;
    if (d?.gear?.category !== 'flail') p.spin = 0;
    if (d?.gear?.category === 'flail') {
      p.charge = 0;
      const st = gearStats(stack!)!;
      const out = this.thrown.some((t) => t.kind === 'flail');
      if (inp.left && !this.mouseOverUi && p.rollT <= 0 && !out && !(this.ui.held && this.ui.panel !== 'none')) {
        if (st.broken) {
          if (inp.leftPressed) this.warn('Equipamento quebrado! Repare na Forja.');
        } else this.spinFlail(stack!, st, dt);
      }
      if (!inp.left && p.spin > 0) {
        this.throwWeapon('flail', stack!, st, p.aim);
        p.spin = 0;
        p.spinHits.clear();
      }
    } else if (d?.gear?.category === 'bow') {
      if (inp.left && !this.mouseOverUi && p.rollT <= 0) {
        const st = gearStats(stack!)!;
        if (p.charge === 0 && st.broken) {
          if (inp.leftPressed) this.warn('Equipamento quebrado! Repare na Forja.');
        } else p.charge = Math.min(1, p.charge + dt / st.cooldown + (p.charge === 0 ? 0.001 : 0));
      }
      if (inp.leftReleased && p.charge > 0) {
        this.fireBow(stack!, p.charge);
        p.charge = 0;
      }
      if (!inp.left && p.charge > 0 && !inp.leftReleased) p.charge = 0;
    } else {
      p.charge = 0;
      if (inp.left && !this.mouseOverUi && p.attackCd <= 0 && p.rollT <= 0) {
        if (this.ui.held && this.ui.panel !== 'none') {
          if (inp.leftPressed) this.dropHeldToWorld();
        } else this.useItem(stack, inp.leftPressed);
      }
    }

    // Itens próximos: ímã
    // (tratado em updateDrops)
  }

  /** Essência de Javaporco: o rolamento atropela inimigos. */
  private rollTrample() {
    const p = this.player;
    const stack = this.selectedStack;
    if (stack?.gear?.essence !== 'javaporco') return;
    const st = gearStats(stack);
    if (!st || st.category === 'axe' || st.category === 'pickaxe') return;
    for (const m of this.mobs) {
      if (m.layer !== p.layer || m.tamed || p.rollHits.has(m.uid) || !m.def.hostile) continue;
      if (Math.hypot(m.x - p.x, m.y - p.y) > m.r + p.r + 0.25) continue;
      p.rollHits.add(m.uid);
      this.damageMob(m, st.damage * 0.6, p.rollDx * st.knockback * 1.5, p.rollDy * st.knockback * 1.5, {});
      this.floatText(m.x, m.y - 1.1, 'atropelado!', '#7aa0e0', m.layer);
    }
  }

  // ---------- Javaporco e plantações ----------
  findCropNear(layer: number, x: number, y: number, r: number): { x: number; y: number } | null {
    let best: { x: number; y: number } | null = null;
    let bd = r;
    for (const [key, c] of this.world.crops) {
      if (c.stage < 2) continue;
      const [l, xs, ys] = key.split(':');
      if (+l !== layer) continue;
      const d = Math.hypot(+xs + 0.5 - x, +ys + 0.5 - y);
      if (d < bd) {
        bd = d;
        best = { x: +xs, y: +ys };
      }
    }
    return best;
  }

  boarEatCrop(m: Mob, x: number, y: number) {
    const key = tileKey(m.layer, x, y);
    if (!this.world.crops.has(key)) return;
    this.world.crops.delete(key);
    this.world.setObj(m.layer, x, y, O.NONE);
    this.burst(x + 0.5, y + 0.5, '#8ac050', 12, 2.5, m.layer);
    this.floatText(x + 0.5, y, 'arrancada!', '#ff9070', m.layer);
    this.sfx('chop', x, y);
    const p = this.player;
    if (p.layer === m.layer && Math.hypot(p.x - x, p.y - y) < 20) this.toast('Um Javaporco Azul arrancou uma plantação! Cercas protegem a horta.', '#ffb070');
  }

  // ---------- Névoa da Cocatriz ----------
  clouds: { x: number; y: number; r: number; t: number; tele: number; layer: number; from: 'player' | 'wild' }[] = [];
  private mistReadyAt = 0;

  spawnCloud(x: number, y: number, layer: number, r: number, from: 'player' | 'wild', tele = 0) {
    this.clouds.push({ x, y, r, t: 0.95 + tele, tele, layer, from });
    if (tele <= 0) this.burst(x, y, '#d8e8d0', 18, 2.5, layer);
  }

  /** Cocatriz ferida ou diante de um Javaporco prepara a nuvem defensiva (0,65s). */
  cocatrizAlarm(m: Mob) {
    if ((m.cloudCd ?? 0) > this.elapsed) return;
    m.cloudCd = this.elapsed + 25;
    this.spawnCloud(m.x, m.y, m.layer, 2, 'wild', 0.65);
    this.floatText(m.x, m.y - 1, 'névoa!', '#d8e8d0', m.layer);
  }

  private updateClouds(dt: number) {
    const p = this.player;
    for (const c of this.clouds) {
      const wasTele = c.tele > 0;
      c.tele -= dt;
      c.t -= dt;
      if (wasTele && c.tele <= 0) this.burst(c.x, c.y, '#d8e8d0', 18, 2.5, c.layer);
      if (c.tele > 0) continue;
      const blocked = (x: number, y: number) => !this.lineOfSight(c.layer, c.x, c.y, x, y);
      if (c.from === 'wild' && c.layer === p.layer && !p.dead && Math.hypot(p.x - c.x, p.y - c.y) < c.r + p.r && !blocked(p.x, p.y) && !p.statuses.some((s) => s.id === 'slow')) {
        this.addStatus(p, 'slow', 1.5);
      }
      for (const m of this.mobs) {
        if (m.layer !== c.layer || m.tamed || m.def.boss || m.def.id === 'cocatriz') continue;
        if (c.from === 'player' && !m.def.hostile) continue;
        if (Math.hypot(m.x - c.x, m.y - c.y) < c.r + m.r && !blocked(m.x, m.y)) this.addStatus(m, 'slow', 1.5);
      }
    }
    this.clouds = this.clouds.filter((c) => c.t > 0);
  }

  /** Vida máxima cresce com o nível da Forja e com a armadura. */
  maxHpFor() {
    const lvl = this.forge.active ? this.forge.level : 0;
    return 100 + lvl * 15 + this.equipStats().maxHp;
  }

  private warn(text: string) {
    if (this.warnCd > 0) return;
    this.warnCd = 1.2;
    this.floatText(this.player.x, this.player.y - 1, text, '#ffb0a0');
  }

  /** No toque, a ferramenta escolhe sozinha o bloco útil mais próximo (à frente tem prioridade). */
  private touchTile(reach: number): { x: number; y: number } | null {
    const p = this.player;
    const stack = this.selectedStack;
    const d = stack ? item(stack.id) : null;
    const L = p.layer;
    const dir = this.lastMoveDir;
    if (d?.kind === 'placeable') {
      const fx = Math.floor(p.x + dir.x * 1.1);
      const fy = Math.floor(p.y + dir.y * 1.1);
      return { x: fx, y: fy };
    }
    const cat = d?.gear?.category;
    const ok = (x: number, y: number): boolean => {
      const o = this.world.obj(L, x, y);
      const g = this.world.ground(L, x, y);
      if (d?.tool === 'hoe') return groundDef(g).tillable && (o === O.NONE || o === O.TALL_GRASS || o === O.FLOWER);
      if (d?.tool === 'can') return g === G.TILLED;
      if (d?.kind === 'seed') return o === O.NONE && (g === G.TILLED || g === G.TILLED_WET);
      if (o === O.CROP) {
        const c = this.world.crops.get(tileKey(L, x, y));
        if (stack?.id === 'farinha_osso') return !!c && c.stage < 3;
        return !!c && c.stage >= 3;
      }
      const od = objDef(o);
      if (cat === 'pickaxe' || cat === 'axe') return o !== O.NONE && !!od.tool && (od.tool === cat || od.tool === 'any') && o !== O.CHEST;
      return od.tool === 'any' && cat === 'sword';
    };
    let best: { x: number; y: number } | null = null;
    let bs = Infinity;
    const R = Math.ceil(reach);
    for (let ty = Math.floor(p.y) - R; ty <= Math.floor(p.y) + R; ty++)
      for (let tx = Math.floor(p.x) - R; tx <= Math.floor(p.x) + R; tx++) {
        const dx = tx + 0.5 - p.x;
        const dy = ty + 0.5 - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist > reach || !ok(tx, ty)) continue;
        const score = dist - ((dx * dir.x + dy * dir.y) / (dist || 1)) * 0.9;
        if (score < bs) {
          bs = score;
          best = { x: tx, y: ty };
        }
      }
    return best;
  }

  private targetTile(reach: number): { x: number; y: number } | null {
    const p = this.player;
    if (this.input?.touchMode) return this.touchTile(reach);
    const mw = this.mouseWorld();
    const tx = Math.floor(mw.x);
    const ty = Math.floor(mw.y);
    if (Math.hypot(tx + 0.5 - p.x, ty + 0.5 - p.y) <= reach) return { x: tx, y: ty };
    return null;
  }

  private useItem(stack: ItemStack | null, fresh: boolean) {
    const p = this.player;
    const d = stack ? item(stack.id) : null;
    const t = this.targetTile(REACH);
    const L = p.layer;

    if (d?.kind === 'placeable') {
      if (!fresh && p.attackCd > -0.12) return;
      this.tryPlace(stack!);
      p.attackCd = 0.15;
      return;
    }
    if (stack && fresh && this.tryFeedAnimal(stack)) {
      p.attackCd = 0.3;
      return;
    }
    if (d?.kind === 'seed') {
      if (t && this.world.obj(L, t.x, t.y) === O.NONE && [G.TILLED, G.TILLED_WET].includes(this.world.ground(L, t.x, t.y) as 5 | 6)) {
        this.world.setObj(L, t.x, t.y, O.CROP);
        this.world.crops.set(tileKey(L, t.x, t.y), { type: d.crop as 'trigo' | 'baga', stage: 0, growth: 0 });
        this.inventory.remove(stack!.id, 1);
        this.burst(t.x + 0.5, t.y + 0.5, '#8ac050', 5, 1.5);
        this.changed();
      }
      p.attackCd = 0.2;
      return;
    }
    if (d?.tool === 'hoe') {
      if (t) {
        const g = this.world.ground(L, t.x, t.y);
        const o = this.world.obj(L, t.x, t.y);
        if (groundDef(g).tillable && (o === O.NONE || o === O.TALL_GRASS || o === O.FLOWER)) {
          this.world.set(L, t.x, t.y, G.TILLED, O.NONE);
          this.burst(t.x + 0.5, t.y + 0.5, '#7a5030', 6, 2);
        }
      }
      p.attackCd = 0.3;
      this.startSwing('tool', null, 0.18);
      return;
    }
    if (d?.tool === 'can') {
      if (t && this.world.ground(L, t.x, t.y) === G.TILLED) {
        this.world.setGround(L, t.x, t.y, G.TILLED_WET);
        this.burst(t.x + 0.5, t.y + 0.5, '#70a8ff', 8, 1.5);
      }
      p.attackCd = 0.25;
      return;
    }
    if (d?.kind === 'armor' || d?.kind === 'accessory') {
      if (fresh) this.tryEquip(this.player.selected);
      return;
    }
    if (d?.kind === 'food') {
      if (!fresh || p.eatCd > 0) return;
      const f = d.food!;
      if (p.hp >= p.maxHp && !f.buff) return this.warn('Vida cheia');
      p.hp = Math.min(p.maxHp, p.hp + f.heal);
      if (f.buff) this.addStatus(p, f.buff.id, f.buff.duration);
      this.floatText(p.x, p.y - 1, `+${f.heal}`, '#70ff90');
      this.sfx('eat');
      this.inventory.remove(stack!.id, 1);
      p.eatCd = 0.6;
      this.changed();
      return;
    }

    if (stack?.id === 'farinha_osso') {
      if (fresh && t && this.world.obj(L, t.x, t.y) === O.CROP) {
        const c = this.world.crops.get(tileKey(L, t.x, t.y));
        if (c && c.stage < 3) {
          c.stage++;
          c.growth = 0;
          this.inventory.remove('farinha_osso', 1);
          this.burst(t.x + 0.5, t.y + 0.5, '#a0ff80', 10, 2);
          this.sfx('harvest');
          this.changed();
        }
      }
      p.attackCd = 0.25;
      return;
    }
    // colheita manual com a mão/qualquer item
    if (t && this.world.obj(L, t.x, t.y) === O.CROP) {
      const c = this.world.crops.get(tileKey(L, t.x, t.y));
      if (c && c.stage >= 3) {
        this.harvest(L, t.x, t.y);
        p.attackCd = 0.25;
        return;
      }
    }

    const st = stack ? gearStats(stack) : null;
    if (st?.broken) {
      if (fresh) this.warn('Equipamento quebrado! Repare na Forja.');
      return;
    }
    const cat = d?.gear?.category;
    if (cat === 'pickaxe' || cat === 'axe') {
      if (t && this.hitTile(t.x, t.y, stack!, cat)) {
        p.attackCd = st!.cooldown;
        this.startSwing('tool', stack, st!.cooldown * 0.6, Math.atan2(t.y + 0.5 - p.y, t.x + 0.5 - p.x), true);
        return;
      }
      p.attackCd = st!.cooldown;
      this.startSwing('tool', stack, st!.cooldown * 0.6);
      return;
    }
    if (cat === 'chakram') {
      if (this.thrown.some((t) => t.kind === 'chakram')) return;
      p.attackCd = st!.cooldown;
      this.throwWeapon('chakram', stack!, st!, p.aim);
      return;
    }
    if (cat === 'sword' || cat === 'spear' || cat === 'rapier') {
      p.attackCd = st!.cooldown;
      this.startSwing(cat, stack, cat === 'sword' ? 0.2 : cat === 'spear' ? 0.22 : 0.12);
      // espadas cortam vegetação
      if (cat === 'sword' && t && objDef(this.world.obj(L, t.x, t.y)).tool === 'any') this.breakTile(L, t.x, t.y, true);
      return;
    }
    // mão vazia / outros: arranca vegetação
    if (t && objDef(this.world.obj(L, t.x, t.y)).tool === 'any' && this.world.obj(L, t.x, t.y) !== O.CROP) {
      this.breakTile(L, t.x, t.y, true);
      p.attackCd = 0.3;
      this.startSwing('tool', null, 0.15);
    } else if (fresh) {
      p.attackCd = 0.35;
      this.startSwing('tool', null, 0.15);
    }
  }

  private startSwing(kind: Swing['kind'], stack: ItemStack | null, dur: number, angle = this.player.aim, landed = false) {
    this.sfx(kind === 'spear' || kind === 'rapier' ? 'thrust' : 'swing');
    const st = stack ? gearStats(stack) : null;
    const c = st ? CATEGORIES[st.category] : null;
    this.player.swing = {
      kind, t: 0, dur, angle,
      range: kind === 'tool' ? 1.3 : c!.range,
      arc: kind === 'tool' ? 1.4 : c!.arc,
      hit: new Set(), stats: st, uid: stack?.gear?.uid ?? null, essence: stack?.gear?.essence ?? null, landed,
    };
    if (stack && st && item(stack.id).special === 'shard' && kind === 'sword') {
      const p = this.player;
      for (const off of [-0.22, 0, 0.22]) {
        const a = angle + off;
        this.spawnProjectile({ x: p.x + Math.cos(a) * 0.6, y: p.y + Math.sin(a) * 0.6, vx: Math.cos(a) * 12, vy: Math.sin(a) * 12, layer: p.layer, dmg: st.damage * 0.4, kb: 1, crit: false, from: 'player', life: 0.45, web: false, essence: stack.gear?.essence ?? null });
      }
    }
  }

  private updateSwing(dt: number) {
    const p = this.player;
    const s = p.swing!;
    s.t += dt;
    const dmgBase = s.stats ? s.stats.damage : 2;
    const kb = s.stats ? s.stats.knockback : 2;
    for (const m of this.mobs) {
      if (m.layer !== p.layer || s.hit.has(m.uid)) continue;
      let hit = false;
      if (s.kind === 'rapier' && s.hit.size > 0) break;
      if (s.kind === 'spear' || s.kind === 'rapier') {
        const ext = Math.min(1, (s.t / s.dur) * 1.6);
        const ex = p.x + Math.cos(s.angle) * s.range * ext;
        const ey = p.y + Math.sin(s.angle) * s.range * ext;
        hit = pointSegment(m.x, m.y, p.x, p.y, ex, ey).d < m.r + 0.22;
      } else {
        const d = Math.hypot(m.x - p.x, m.y - p.y);
        const a = Math.atan2(m.y - p.y, m.x - p.x);
        hit = d < s.range + m.r && Math.abs(angleDiff(a, s.angle)) < s.arc / 2 + 0.25;
      }
      if (hit && (s.kind !== 'sword' || this.lineOfSight(p.layer, p.x, p.y, m.x, m.y))) {
        s.hit.add(m.uid);
        const crit = this.rng.chance(s.stats?.critChance ?? 0.02);
        this.damageMob(m, dmgBase * (crit ? s.stats?.critMult ?? 1.5 : 1), Math.cos(s.angle) * kb, Math.sin(s.angle) * kb, { crit, essence: s.essence, silver: s.stats?.material === 'prata' });
        if (!s.landed) {
          s.landed = true;
          this.wearGear(s.uid);
        }
      }
    }
    if (s.t >= s.dur) p.swing = null;
  }

  /** Maça girando: dano por contato ao redor do jogador. */
  private spinFlail(stack: ItemStack, st: NonNullable<ReturnType<typeof gearStats>>, dt: number) {
    const p = this.player;
    p.spin += dt;
    p.spinAngle += dt * 11;
    for (const [uid, t] of p.spinHits) if (this.elapsed - t > 0.35) p.spinHits.delete(uid);
    const R = 1.7;
    const bx = p.x + Math.cos(p.spinAngle) * R;
    const by = p.y + Math.sin(p.spinAngle) * R;
    for (const m of this.mobs) {
      if (m.layer !== p.layer || p.spinHits.has(m.uid)) continue;
      if (Math.hypot(m.x - bx, m.y - by) > m.r + 0.45) continue;
      p.spinHits.set(m.uid, this.elapsed);
      const crit = this.rng.chance(st.critChance);
      const a = Math.atan2(m.y - p.y, m.x - p.x);
      this.damageMob(m, st.damage * 0.7 * (crit ? st.critMult : 1), Math.cos(a) * st.knockback * 0.6, Math.sin(a) * st.knockback * 0.6, { crit, essence: stack.gear?.essence, silver: stack.gear?.material === 'prata' });
      this.wearGear(stack.gear?.uid ?? null);
    }
  }

  private throwWeapon(kind: 'chakram' | 'flail', stack: ItemStack, st: NonNullable<ReturnType<typeof gearStats>>, angle: number) {
    const p = this.player;
    this.sfx('throw');
    this.thrown.push({
      kind, x: p.x, y: p.y, dirX: Math.cos(angle), dirY: Math.sin(angle), speed: st.projectileSpeed, phase: 'out', dist: 0, maxDist: st.range,
      layer: p.layer, stats: st, uid: stack.gear?.uid ?? null, essence: stack.gear?.essence ?? null, dmgMul: kind === 'flail' ? 1.5 : 1,
      hits: new Set(), landed: false, rot: 0, storm: item(stack.id).special === 'storm',
    });
  }

  private updateThrown(dt: number) {
    const p = this.player;
    for (const t of this.thrown) {
      t.rot += dt * 18;
      if (t.layer !== p.layer || p.dead) {
        t.dist = -1;
        continue;
      }
      if (t.phase === 'out') {
        const step = t.speed * dt;
        t.x += t.dirX * step;
        t.y += t.dirY * step;
        t.dist += step;
        const tx = Math.floor(t.x);
        const ty = Math.floor(t.y);
        const wall = this.world.solid(t.layer, tx, ty) && this.world.obj(t.layer, tx, ty) !== O.FENCE;
        if (wall || t.dist >= t.maxDist) {
          if (wall) this.burst(t.x, t.y, '#d0d0d8', 4, 2, t.layer);
          t.phase = 'back';
          if (t.kind === 'chakram') t.hits.clear();
        }
      } else {
        const dx = p.x - t.x;
        const dy = p.y - t.y;
        const d = Math.hypot(dx, dy);
        const step = t.speed * 1.25 * dt;
        if (d <= Math.max(0.5, step)) {
          t.dist = -1;
          continue;
        }
        t.x += (dx / d) * step;
        t.y += (dy / d) * step;
      }
      // a maça só fere na ida; o chakram fere na ida e na volta
      if (t.kind === 'flail' && t.phase === 'back') continue;
      for (const m of this.mobs) {
        if (m.layer !== t.layer || t.hits.has(m.uid)) continue;
        if (Math.hypot(m.x - t.x, m.y - t.y) > m.r + 0.35) continue;
        t.hits.add(m.uid);
        const crit = this.rng.chance(t.stats.critChance);
        const dir = t.phase === 'out' ? [t.dirX, t.dirY] : [(m.x - t.x) || 0.01, (m.y - t.y) || 0.01];
        const dl = Math.hypot(dir[0], dir[1]) || 1;
        this.damageMob(m, t.stats.damage * t.dmgMul * (crit ? t.stats.critMult : 1), (dir[0] / dl) * t.stats.knockback, (dir[1] / dl) * t.stats.knockback, { crit, essence: t.essence, silver: t.stats.material === 'prata' });
        if (!t.landed) {
          t.landed = true;
          this.wearGear(t.uid);
        }
        if (t.storm) this.chainLightning(m.x, m.y, m.layer, t.stats.damage * 0.5, 2, m.uid);
        if (t.kind === 'flail') t.phase = 'back';
      }
    }
    this.thrown = this.thrown.filter((t) => t.dist >= 0);
  }

  private fireBow(stack: ItemStack, charge: number) {
    const p = this.player;
    const st = gearStats(stack)!;
    if (charge < 0.15) return;
    if (this.inventory.count('flecha') <= 0) return this.warn('Sem flechas!');
    this.inventory.remove('flecha', 1);
    this.sfx('bow');
    const crit = this.rng.chance(st.critChance + (charge >= 1 ? 0.05 : 0));
    const sp = st.projectileSpeed * (0.5 + 0.5 * charge);
    this.spawnProjectile({
      x: p.x + Math.cos(p.aim) * 0.4, y: p.y + Math.sin(p.aim) * 0.4, vx: Math.cos(p.aim) * sp, vy: Math.sin(p.aim) * sp, layer: p.layer,
      dmg: st.damage * (0.35 + 0.65 * charge) * (crit ? st.critMult : 1), kb: st.knockback, crit, from: 'player', life: 1.3,
      web: stack.gear?.essence === 'aranha' || stack.gear?.essence === 'matriarca',
      essence: stack.gear?.essence ?? null,
      silver: stack.gear?.material === 'prata',
      pierced: stack.gear?.essence === 'matriarca' ? [] : undefined,
    });
    if (item(stack.id).special === 'triple') {
      for (const off of [-0.16, 0.16]) {
        const a = p.aim + off;
        this.spawnProjectile({
          x: p.x + Math.cos(a) * 0.4, y: p.y + Math.sin(a) * 0.4, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, layer: p.layer,
          dmg: st.damage * (0.35 + 0.65 * charge) * 0.7, kb: st.knockback, crit: false, from: 'player', life: 1.3,
          web: false, essence: stack.gear?.essence ?? null, silver: false,
        });
      }
    }
    this.wearGear(stack.gear!.uid);
    this.changed();
  }

  /** Desgaste: -1 de durabilidade. */
  private wearGear(uid: number | null) {
    if (uid == null) return;
    const i = this.inventory.indexOfUid(uid);
    const s = i >= 0 ? this.inventory.slots[i] : null;
    if (!s?.gear) return;
    s.gear.durability = Math.max(0, s.gear.durability - 1);
    if (s.gear.durability === 0) {
      // decisão do autor: o equipamento e a essência se perdem ao quebrar
      const ess = s.gear.essence ? essence(s.gear.essence) : null;
      this.inventory.slots[i] = null;
      this.toast(`${displayName(s)} se partiu${ess ? ` — a ${ess.name} se perdeu com ele` : ''}!`, '#ff9070');
      this.burst(this.player.x, this.player.y, '#c0c0c0', 12, 3);
      this.sfx('break');
      if (this.player.swing?.uid === uid) this.player.swing = null;
    } else if (s.gear.durability === Math.floor(s.gear.maxDurability * 0.25)) this.toast(`${displayName(s)} está desgastado (25%). Repare na Forja.`, '#ffd070');
    else if (s.gear.durability === Math.floor(s.gear.maxDurability * 0.1)) this.toast(`⚠ ${displayName(s)} vai quebrar em breve (10%)!`, '#ff9070');
    this.changed();
  }

  private hitTile(x: number, y: number, stack: ItemStack, cat: 'pickaxe' | 'axe'): boolean {
    const L = this.player.layer;
    const oid = this.world.obj(L, x, y);
    const od = objDef(oid);
    if (oid === O.NONE || !od.tool) return false;
    if (od.tool !== 'any' && od.tool !== cat) return false;
    if (oid === O.CHEST) {
      const c = this.world.chests.get(tileKey(L, x, y));
      if (c && c.some((s) => s)) {
        this.warn('Esvazie o baú primeiro');
        return true;
      }
    }
    const st = gearStats(stack)!;
    if (od.hardness > st.toolPower) {
      this.warn(od.id === O.IRON_ORE ? 'Muito resistente! (picareta de cobre + Essência de Escaravelho)' : 'Ferramenta fraca demais');
      this.burst(x + 0.5, y + 0.5, '#ffffff', 3, 2);
      this.sfx('clink');
      return true;
    }
    const key = tileKey(L, x, y);
    const cur = this.world.damage.get(key) ?? { dmg: 0, t: 0 };
    let power = st.toolPower;
    if (stack.gear?.essence === 'escaravelho' && od.hardness >= 2) power *= 1.35;
    if (stack.gear?.essence === 'javaporco') power *= 1.3;
    cur.dmg += power;
    cur.t = this.elapsed;
    this.world.damage.set(key, cur);
    this.burst(x + 0.5, y + 0.5, od.color, 4, 2);
    this.sfx(od.tool === 'axe' ? 'chop' : 'mine', x, y);
    if (od.tool !== 'any') this.wearGear(stack.gear?.uid ?? null);
    if (cur.dmg >= od.hp) this.breakTile(L, x, y, true);
    return true;
  }

  breakTile(layer: number, x: number, y: number, byPlayer: boolean) {
    const oid = this.world.obj(layer, x, y);
    const od = objDef(oid);
    if (oid === O.CROP) {
      const c = this.world.crops.get(tileKey(layer, x, y));
      if (c?.stage === 3) return this.harvest(layer, x, y);
      this.world.crops.delete(tileKey(layer, x, y));
    }
    this.world.setObj(layer, x, y, O.NONE);
    if (oid === O.CHEST) this.world.chests.delete(tileKey(layer, x, y));
    this.burst(x + 0.5, y + 0.5, od.color, 10, 3, layer);
    if (byPlayer) {
      this.dropLoot(od.drops, x + 0.5, y + 0.5, layer);
      if (od.tool !== 'any') this.sfx('break', x, y);
    }
    if (od.structure) this.towers = this.towers.filter((t) => t.x !== x || t.y !== y);
    if (TOWER_IDS.has(oid) && layer === SURFACE) {
      const left = this.towerAmmo.get(`${x},${y}`) ?? 0;
      this.towerAmmo.delete(`${x},${y}`);
      const [it, per] = this.towerAmmoTypes(oid)[0];
      const back = Math.floor(left / per);
      if (back > 0) this.spawnDrop(x + 0.5, y + 0.5, SURFACE, { id: it, count: back });
    }
  }

  dropLoot(drops: TileDrop[], x: number, y: number, layer: number) {
    for (const d of drops) {
      if (d.chance !== undefined && !this.rng.chance(d.chance)) continue;
      const n = this.rng.int(d.min, d.max);
      if (n > 0) this.spawnDrop(x, y, layer, { id: d.item, count: n });
    }
  }

  spawnDrop(x: number, y: number, layer: number, stack: ItemStack) {
    this.drops.push({ x: x + (this.rng.float() - 0.5) * 0.4, y: y + (this.rng.float() - 0.5) * 0.4, layer, stack, age: 0, z: 0, vz: 4 });
  }

  private tryPlace(stack: ItemStack) {
    const p = this.player;
    const L = p.layer;
    const t = this.targetTile(PLACE_REACH);
    if (!t) return;
    const d = item(stack.id);
    const g = this.world.ground(L, t.x, t.y);
    const o = this.world.obj(L, t.x, t.y);
    if (!groundDef(g).walkable) return;
    if (d.placeGround !== undefined) {
      if (o !== O.NONE && objDef(o).solid) return;
      if (g === d.placeGround) return;
      this.world.setGround(L, t.x, t.y, d.placeGround);
    } else {
      if (d.place === O.CONV_E && CONV_DIR[o]) {
        // girar uma esteira existente
        const order = [O.CONV_E, O.CONV_S, O.CONV_W, O.CONV_N];
        this.world.setObj(L, t.x, t.y, order[(order.indexOf(o as 36) + 1) % 4]);
        this.sfx('place');
        return;
      }
      if (o !== O.NONE && o !== O.TALL_GRASS && o !== O.FLOWER) return;
      let place = d.place!;
      if (place === O.CONV_E) {
        const a = ((p.aim % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        place = [O.CONV_E, O.CONV_S, O.CONV_W, O.CONV_N][Math.round(a / (Math.PI / 2)) % 4];
      }
      const od = objDef(place);
      if (od.solid) {
        if (overlapsSolid(p.x, p.y, p.r, (tx, ty) => tx === t.x && ty === t.y)) return;
        if (this.mobs.some((m) => m.layer === L && overlapsSolid(m.x, m.y, m.r, (tx, ty) => tx === t.x && ty === t.y))) return;
      }
      this.world.setObj(L, t.x, t.y, place);
      if (d.place === O.CHEST) this.world.chests.set(tileKey(L, t.x, t.y), new Array(CHEST_SIZE).fill(null));
      if (d.place === O.WORKBENCH) this.complete('bancada');
      if (place === O.WAYSTONE) this.placeAnchor(L, t.x, t.y);
      if (objDef(d.place!).machine) {
        if (this.machineCanRun(t.x, t.y, L)) this.complete('maquina');
        else this.toast('Máquinas exigem a Forja Desperta (nível 2) e ficam ativas só dentro da influência do Nexus.', '#ffd070');
        this.towerTimer = 0;
      }
      if (d.place === O.FIRE_TOWER || d.place === O.ICE_TOWER || d.place === O.STORM_TOWER) {
        this.complete('torre_elemental');
        this.towers.push({ x: t.x, y: t.y, cd: 0, id: d.place });
      }
      if (d.place === O.STORAGE) this.towerTimer = 0;
      if (d.place === O.ARROW_TOWER) {
        this.towers.push({ x: t.x, y: t.y, cd: 0, id: d.place });
        if (!this.inNexusRadius(t.x + 0.5, t.y + 0.5, L)) this.toast('A torre só funciona dentro da influência do Nexus.', '#ffd070');
      }
    }
    this.inventory.remove(stack.id, 1);
    this.sfx('place');
    this.burst(t.x + 0.5, t.y + 0.5, '#d8c8a0', 5, 1.5);
    this.changed();
  }

  // ---------- Interação ----------
  interact() {
    const p = this.player;
    const L = p.layer;
    // sacos de morte
    const bag = this.bags.find((b) => b.layer === L && Math.hypot(b.x - p.x, b.y - p.y) < 1.5);
    if (bag) {
      const left: ItemStack[] = [];
      for (const s of bag.items) {
        const rem = this.inventory.add(s);
        if (rem > 0) left.push({ ...s, count: rem });
      }
      bag.items = left;
      if (!left.length) this.bags = this.bags.filter((b) => b !== bag);
      this.toast('Você recuperou seus pertences.', '#a0ffa0');
      return;
    }
    // Forja / Nexus
    if (L === SURFACE) {
      const f = this.forgeCenter();
      const n = this.nexusCenter();
      if (Math.hypot(p.x - f.x, p.y - f.y) < 2.6 || Math.hypot(p.x - n.x, p.y - n.y) < 1.8) {
        this.setPanel('forge');
        return;
      }
    }
    // tile apontado ou adjacente
    const cand: { x: number; y: number }[] = [];
    const t = this.targetTile(REACH);
    if (t) cand.push(t);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) cand.push({ x: Math.floor(p.x) + dx, y: Math.floor(p.y) + dy });
    for (const c of cand) {
      const o = this.world.obj(L, c.x, c.y);
      if (o === O.CHEST || o === O.RUIN_CHEST) return this.openChest(L, c.x, c.y, o === O.RUIN_CHEST);
      if (TOWER_IDS.has(o)) return this.feedTower(c.x, c.y, o);
      if (o === O.CAMP_CHEST) {
        const ck = this.campOfChest(c.x, c.y);
        if (ck && !this.campsCleared.has(ck)) {
          this.toast('Trancado — derrote os guardas do acampamento.', '#ff9060');
          return;
        }
        return this.openChest(L, c.x, c.y, true);
      }
      if (o === O.CAVE_ENTRANCE) return this.changeLayer(CAVE, c.x, c.y);
      if (o === O.DESCENT) return this.changeLayer(L + 1, c.x, c.y);
      if (o === O.INSCRIPTION) return this.readInscription(L, c.x, c.y);
      if (o === O.ALTAR || o === O.ALTAR_DONE) return this.startTrial(L, c.x, c.y);
      if (o === O.WAYSTONE) return this.travelTo(SURFACE, SPAWN.x, SPAWN.y + 1);
      if (o === O.SANCT_GATE) return this.openSanctuary();
      if (o === O.LADDER_UP) return this.changeLayer(L - 1, c.x, c.y);
      if (o === O.WORKBENCH || o === O.FURNACE) {
        this.setPanel('inventory');
        return;
      }
      if (o === O.CROP) {
        const cr = this.world.crops.get(tileKey(L, c.x, c.y));
        if (cr && cr.stage >= 3) return this.harvest(L, c.x, c.y);
      }
    }
  }

  /** Dica de interação para o HUD */
  interactHint(): string | null {
    const p = this.player;
    const L = p.layer;
    if (p.dead) return null;
    if (this.bags.some((b) => b.layer === L && Math.hypot(b.x - p.x, b.y - p.y) < 1.5)) return '[E] Recuperar pertences';
    if (L === SURFACE) {
      const f = this.forgeCenter();
      const n = this.nexusCenter();
      if (Math.hypot(p.x - f.x, p.y - f.y) < 2.6 || Math.hypot(p.x - n.x, p.y - n.y) < 1.8)
        return this.forge.active ? '[E] Usar a Forja' : '[E] Examinar a Forja adormecida';
    }
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const o = this.world.obj(L, Math.floor(p.x) + dx, Math.floor(p.y) + dy);
        if (o === O.CHEST || o === O.RUIN_CHEST) return '[E] Abrir baú';
        if (TOWER_IDS.has(o)) return `[E] Abastecer torre (${this.towerAmmoAt(Math.floor(p.x) + dx, Math.floor(p.y) + dy)}/${Game.TOWER_CAP})`;
        if (o === O.CAMP_CHEST) {
          const ck = this.campOfChest(Math.floor(p.x) + dx, Math.floor(p.y) + dy);
          return ck && !this.campsCleared.has(ck) ? 'Baú trancado — derrote os guardas' : '[E] Abrir o baú do acampamento';
        }
        if (o === O.CAVE_ENTRANCE) return '[E] Descer à caverna';
        if (o === O.LADDER_UP) return L === ABYSS ? '[E] Subir às Cavernas Intermediárias' : L === DEEP ? '[E] Subir às Cavernas Superficiais' : '[E] Subir à superfície';
        if (o === O.DESCENT) return L === DEEP ? '[E] Descer às Cavernas Profundas' : '[E] Descer às Cavernas Intermediárias';
        if (o === O.INSCRIPTION) return '[E] Ler a inscrição';
        if (o === O.ALTAR) return this.trial ? 'Provação em andamento!' : '[E] Iniciar a Provação do altar';
        if (o === O.WAYSTONE) return '[E] Viajar até a Forja';
        if (o === O.SANCT_GATE) return this.inventory.count('chave_santuario') ? '[E] Abrir o portão com a Chave' : 'Portão selado — exige a Chave do Santuário';
        if (o === O.WORKBENCH || o === O.FURNACE) return '[E] Fabricar';
        if (o === O.CROP) {
          const cr = this.world.crops.get(tileKey(L, Math.floor(p.x) + dx, Math.floor(p.y) + dy));
          if (cr && cr.stage >= 3) return '[E] Colher';
        }
      }
    return null;
  }

  private changeLayer(layer: number, x: number, y: number) {
    const p = this.player;
    this.dismissBoss(false);
    this.failTrial('Você se afastou do altar. A Provação foi interrompida.');
    // remove criaturas comuns da camada anterior
    this.mobs = this.mobs.filter((m) => this.persistent(m));
    this.projectiles = [];
    this.thrown = [];
    p.layer = layer;
    p.x = x + 0.5;
    p.y = y + 1.5;
    if (this.world.solid(layer, Math.floor(p.x), Math.floor(p.y))) {
      p.y = y + 0.5;
      p.x = x + 1.5;
    }
    this.cam.x = p.x;
    this.cam.y = p.y;
    if (layer === CAVE) {
      this.complete('caverna');
      this.toast('Cavernas Superficiais — leve tochas!', '#c0b0ff');
    } else if (layer === ABYSS) {
      this.complete('abismo');
      this.toast('Cavernas Profundas — prata, gemas, lava e ruínas da antiga civilização.', '#ffb080');
    } else if (layer === DEEP) {
      this.complete('profundezas');
      this.toast('Cavernas Intermediárias — ferro em abundância, e golens à espreita.', '#b0a0ff');
    } else this.toast('De volta à superfície.', '#c0ffc0');
    this.changed();
  }

  private openChest(layer: number, x: number, y: number, ancient: boolean) {
    const key = tileKey(layer, x, y);
    if (!this.world.chests.has(key)) {
      const slots: (ItemStack | null)[] = new Array(CHEST_SIZE).fill(null);
      if (ancient) {
        // a qualidade do saque acompanha a profundidade e o avanço da campanha
        const campK = layer === SURFACE ? this.campOfChest(x, y) : null;
        const campTier = campK ? this.campRank(x, y) : 0;
        const tier = Math.max(layer === DEEP ? 1 : layer === ABYSS ? 2 : 0, Math.min(3, this.act - 1), campTier);
        const items = this.rollLoot(layer === SURFACE ? 'ruin' : 'cave', hash2(this.seed, x * 7 + layer, y), tier);
        // primeira ruína garante um Núcleo Rúnico
        if (layer === SURFACE && x === -32 && y === -24 && !items.some((s) => s.id === 'nucleo_runico')) items.push({ id: 'nucleo_runico', count: 1 });
        if (campK) items.push({ id: 'flecha', count: 8 + campTier * 4 }, { id: 'carvao', count: 3 });
        items.forEach((s, i) => (slots[i] = s));
      }
      this.world.chests.set(key, slots);
    }
    this.ui.chestKey = key;
    this.ui.panel = 'chest';
    this.changed();
  }

  rollLoot(table: 'ruin' | 'cave', seed: number, tier = 0): ItemStack[] {
    const rng = new Rng(seed);
    const t = LOOT[table];
    const ladder: MaterialId[] = ['madeira', 'pedra', 'cobre', 'ferro', 'prata', 'mithril'];
    const up = (m: MaterialId) => ladder[Math.min(ladder.length - 1, ladder.indexOf(m) + tier)] ?? m;
    const out: ItemStack[] = [];
    const n = rng.int(t.gearRolls[0], t.gearRolls[1]);
    for (let i = 0; i < n; i++) {
      const cat = rng.weighted(t.gearCategories);
      let mat = up(rng.weighted(t.materials));
      const id = gearItemId(cat, mat);
      const rarity = tier >= 2 && rng.chance(0.25) ? 'raro' : rng.weighted(t.rarities);
      try {
        out.push(createGear(id, rng, { rarity, worn: rng.chance(0.4) }));
      } catch {
        const valid = gearMaterials(cat);
        mat = valid.includes('cobre') ? 'cobre' : valid[0];
        out.push(createGear(gearItemId(cat, mat), rng, { rarity }));
      }
    }
    for (const e of t.extras) if (rng.chance(e.chance)) out.push({ id: e.item, count: rng.int(e.min, e.max) });
    return out;
  }

  // ---------- Agricultura ----------
  private updateCrops(dt: number) {
    for (const [key, c] of this.world.crops) {
      if (c.stage >= 3) continue;
      const [l, xs, ys] = key.split(':');
      const L = +l;
      const x = +xs;
      const y = +ys;
      if (this.world.ground(L, x, y) !== G.TILLED_WET) continue;
      c.growth += dt * (c.type === 'baga' && this.isNight() ? 2 : 1);
      if (c.growth >= 30) {
        c.growth = 0;
        c.stage++;
        this.world.setGround(L, x, y, G.TILLED);
      }
    }
  }

  harvest(layer: number, x: number, y: number) {
    const key = tileKey(layer, x, y);
    const c = this.world.crops.get(key);
    if (!c) return;
    this.world.crops.delete(key);
    this.world.setObj(layer, x, y, O.NONE);
    if (c.type === 'trigo') {
      this.spawnDrop(x + 0.5, y + 0.5, layer, { id: 'trigo', count: this.rng.int(2, 3) });
      this.spawnDrop(x + 0.5, y + 0.5, layer, { id: 'semente_trigo', count: this.rng.int(1, 2) });
    } else {
      this.spawnDrop(x + 0.5, y + 0.5, layer, { id: 'baga_lunar', count: this.rng.int(2, 4) });
      this.spawnDrop(x + 0.5, y + 0.5, layer, { id: 'semente_baga', count: 1 });
    }
    this.burst(x + 0.5, y + 0.5, '#e0d060', 10, 2.5);
    this.sfx('harvest');
    this.complete('colheita');
  }

  // ---------- Combate ----------
  addStatus(e: { statuses: Status[] }, id: StatusId, t: number) {
    if (e === this.player && this.equipStats().immune.has(id)) return;
    const s = e.statuses.find((s) => s.id === id);
    if (s) s.t = Math.max(s.t, t);
    else e.statuses.push({ id, t, acc: 0 });
  }

  private tickStatuses(e: Player | Mob, dt: number) {
    for (const s of e.statuses) {
      s.t -= dt;
      s.acc += dt;
      if (s.acc >= 1) {
        s.acc -= 1;
        const dmg = s.id === 'poison' ? 2 : s.id === 'bleed' ? 3 : s.id === 'burn' ? 4 : s.id === 'corrupcao' ? 2 : 0;
        if (dmg > 0) {
          if ('def' in e) this.damageMob(e as Mob, dmg, 0, 0, { dot: true });
          else if (!this.dev.god) {
            this.player.hp -= dmg;
            this.floatText(e.x, e.y - 0.8, `-${dmg}`, s.id === 'poison' ? '#90ff60' : s.id === 'burn' ? '#ff9040' : '#ff5050');
            if (this.player.hp <= 0) this.die();
          }
        }
      }
    }
    e.statuses = e.statuses.filter((s) => s.t > 0);
  }

  damageMob(m: Mob, dmg: number, kbx: number, kby: number, opts: { crit?: boolean; essence?: string | null; dot?: boolean; web?: boolean; silver?: boolean; tower?: boolean; slow?: boolean } = {}) {
    if (m.hp <= 0) return;
    const ess = essence(opts.essence ?? null);
    // animais domesticados não são feridos por golpes (só empurrados pela Essência de Ovelhaca)
    if (m.tamed && !opts.dot) {
      if (ess?.effect === 'herd') {
        m.kbx += kbx * 3;
        m.kby += kby * 3;
      }
      return;
    }
    let final = dmg;
    const potency = opts.silver ? 1.5 : 1;
    if (!opts.dot && !opts.tower) {
      const eq = this.equipStats();
      final *= 1 + eq.dmg;
      if (!opts.crit && eq.crit > 0 && this.rng.chance(eq.crit)) {
        opts.crit = true;
        final *= 1.75;
      }
      if (opts.silver && ['Construtos', 'Mortos-vivos', 'Corrompidos'].includes(m.def.family)) final *= 1.15;
    }
    if (!opts.dot) {
      if (this.player.statuses.some((s) => s.id === 'forca')) final *= 1.15;
      final = Math.max(1, final - (ess?.effect === 'void' ? 0 : m.def.def));
    }
    if (ess?.effect === 'impact' && !opts.dot) {
      final *= 1.25;
      kbx *= 1.5;
      kby *= 1.5;
    }
    if (!opts.dot && ess?.effect === 'riposte' && this.player.ripT > 0) {
      this.player.ripT = 0;
      opts.crit = true;
      final *= 2;
      this.floatText(m.x, m.y - 1.4, 'contra-ataque!', '#c0c8e0', m.layer);
    }
    if (!opts.dot && this.hobBlocks(m, kbx, kby)) {
      final *= ess?.effect === 'impact' ? 0.5 : 0;
      kbx *= 0.2;
      kby *= 0.2;
      this.floatText(m.x, m.y - 1.4, final > 0 ? 'escudo partido!' : 'bloqueado!', '#d0b080', m.layer);
      this.sfx('clink', m.x, m.y);
      this.burst(m.x + Math.cos(m.guardAng!) * 0.4, m.y + Math.sin(m.guardAng!) * 0.4, '#c09060', 4, 2, m.layer);
      if (final <= 0) return;
    }
    if (!opts.dot && this.knightBlocks(m, kbx, kby)) {
      final = 0;
      kbx = 0;
      kby = 0;
      m.boss!.guardHits++;
      this.floatText(m.x, m.y - 1.4, 'bloqueado!', '#c0c8e0', m.layer);
      this.sfx('clink', m.x, m.y);
    }
    if (m.boss && m.boss.plates > 0 && !opts.dot && final > 0) {
      // placas minerais absorvem o golpe
      m.boss.plateHp -= final;
      this.burst(m.x, m.y - 0.6, '#b0a080', 4, 2.5, m.layer);
      this.floatText(m.x, m.y - 1.6, `placa ${Math.max(0, Math.ceil(m.boss.plateHp))}`, '#d0c090', m.layer);
      final *= ess?.effect === 'void' ? 0.5 : 0.2;
      if (m.boss.plateHp <= 0) {
        m.boss.plates--;
        m.boss.plateHp = 70;
        m.boss.stun = 1.2;
        m.boss.attack = 'none';
        this.burst(m.x, m.y - 0.6, '#d0c090', 24, 5, m.layer);
        this.sfx('break', m.x, m.y);
        this.toast(m.boss.plates > 0 ? `Uma placa mineral se partiu! Restam ${m.boss.plates}.` : 'O Titã está exposto!', '#ffd080');
      }
    }
    if (m.boss?.shield && ess?.effect === 'void' && !opts.dot) {
      final *= 0.3;
      this.floatText(m.x, m.y - 1.6, 'vazio', '#9040ff', m.layer);
    } else if (m.boss?.shield) {
      final = 0;
      kbx = 0;
      kby = 0;
      if (!opts.dot) this.floatText(m.x, m.y - 1.4, 'escudo', '#80e0ff', m.layer);
    } else if (m.boss && m.boss.stun > 0) final *= 1.5;
    if (ess?.effect === 'herd') {
      final = 0;
      kbx *= 3;
      kby *= 3;
    }
    final = Math.round(final);
    if (ess?.effect === 'phoenix' && final > 0 && !opts.dot && !this.player.dead) {
      const heal = Math.max(1, final * 0.06);
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + heal);
    }
    const heavy = m.def.ai === 'armored' || m.def.ai === 'slam' ? 0.35 : m.def.boss ? 0.08 : m.def.ai === 'static' ? 0 : 1;
    m.kbx += kbx * heavy;
    m.kby += kby * heavy;
    if (final > 0) {
      m.hp -= final;
      m.flash = 0.12;
      this.floatText(m.x, m.y - 0.7, opts.crit ? `${final}!` : `${final}`, opts.crit ? '#ffdd40' : opts.dot ? '#d0a0a0' : '#ffffff', m.layer);
      if (!opts.dot) {
        this.burst(m.x, m.y, '#ff6060', 5, 2.5, m.layer);
        this.sfx(opts.crit ? 'crit' : 'hit', m.x, m.y);
      }
    } else if (!opts.dot && !m.boss?.shield) this.floatText(m.x, m.y - 0.7, 'empurrão', '#f0e8d8', m.layer);
    if (ess?.effect === 'mist' && !opts.dot && this.elapsed >= this.mistReadyAt) {
      // Sopro da Cocatriz: névoa que deixa os inimigos lentos
      this.mistReadyAt = this.elapsed + 12 / potency;
      this.spawnCloud(m.x, m.y, m.layer, 2, 'player');
    }
    if (ess?.effect === 'burn' && !opts.dot && m.def.id !== 'salamandra') this.addStatus(m, 'burn', 3 * potency);
    if (opts.slow && !m.def.boss) this.addStatus(m, 'slow', 2);
    if (!opts.dot && ess?.effect === 'dragon') {
      if (m.def.id !== 'salamandra') this.addStatus(m, 'burn', 3 * potency);
      if (!m.def.boss) this.addStatus(m, 'slow', 1.5);
      if (this.rng.chance(0.2)) this.chainLightning(m.x, m.y, m.layer, Math.max(4, final * 0.4), 2, m.uid);
    }
    if (opts.web && !m.def.boss && this.rng.chance(0.35 * potency)) {
      this.addStatus(m, 'root', 1.5);
      this.floatText(m.x, m.y - 1.1, 'preso!', '#d0c0ff', m.layer);
    }
    if (m.def.ai === 'passive' && !opts.dot) m.fear = 3;
    if (m.def.id === 'cocatriz' && !opts.dot && final > 0) this.cocatrizAlarm(m);
    if (m.state === 'windup' && final >= m.maxHp * 0.25 && m.def.ai !== 'armored' && m.def.ai !== 'slam') m.state = 'recover';
    if (m.hp <= 0) this.killMob(m);
  }

  /** escudo frontal do hobgoblin: bloqueia golpes num cone de ~120° à frente, exceto na janela após o golpe */
  hobBlocks(m: Mob, kbx: number, kby: number): boolean {
    if (m.def.id !== 'hobgoblin' || m.guardAng === undefined) return false;
    if (m.state === 'recover' || m.statuses.some((s) => s.id === 'root')) return false;
    const len = Math.hypot(kbx, kby);
    if (len < 0.001) return false;
    // kb aponta do atacante para o alvo; vindo de frente, é oposto à direção do escudo
    const dot = (kbx / len) * Math.cos(m.guardAng) + (kby / len) * Math.sin(m.guardAng);
    return dot < -0.5;
  }

  private killMob(m: Mob) {
    this.mobs = this.mobs.filter((x) => x !== m);
    if (m.campKey) this.campGuardDown(m);
    this.burst(m.x, m.y, '#e0e0e0', 14, 3.5, m.layer);
    const b = this.bestiary[m.def.id];
    b.kills++;
    b.seen = true;
    this.dropLoot(m.def.drops, m.x, m.y, m.layer);
    if (m.def.boss) this.onBossDefeated(m);
    if (m.focusKey) this.onFocusDestroyed(m);
    if (m.def.essence && !m.def.essenceOnBirth && this.rng.chance(m.def.essence.chance)) {
      this.spawnDrop(m.x, m.y, m.layer, { id: essenceItemId(m.def.essence.id), count: 1 });
      this.toast(`${m.def.name} deixou uma essência!`, ESSENCES[m.def.essence.id].color);
      this.sfx('essence');
      b.essence = true;
    }
    if (m.weapon && this.rng.chance(m.def.weaponDropChance ?? 0)) {
      const id = gearItemId(m.weapon.category, m.weapon.material);
      this.spawnDrop(m.x, m.y, m.layer, createGear(id, this.rng, { rarity: this.rng.weighted<Rarity>([['comum', 75], ['incomum', 22], ['raro', 3]]), worn: true }));
    }
    this.changed();
  }

  damagePlayer(dmg: number, sx: number, sy: number, onHit?: { status: StatusId; duration: number; chance: number }) {
    const p = this.player;
    if (p.dead || p.invuln > 0 || this.dev.god) return;
    const def = this.equipStats().def;
    if (this.mobs.some((m) => m.echo)) dmg *= 1.4;
    dmg = Math.max(1, Math.round((dmg * 15) / (15 + def)));
    p.hp -= dmg;
    p.invuln = 0.6;
    p.hurtT = 0.25;
    p.lastDamageT = this.elapsed;
    const d = Math.hypot(p.x - sx, p.y - sy) || 1;
    moveBody(p, ((p.x - sx) / d) * 0.35, ((p.y - sy) / d) * 0.35, this.playerSolid);
    this.floatText(p.x, p.y - 0.9, `-${dmg}`, '#ff5050');
    this.sfx('hurt');
    this.burst(p.x, p.y, '#ff4040', 6, 2.5);
    if (onHit && this.rng.chance(onHit.chance)) this.addStatus(p, onHit.status, onHit.duration);
    if (p.hp <= 0) this.die();
  }

  damageNexus(dmg: number) {
    if (!this.forge.active || this.forge.weakened) return;
    this.forge.nexusHp -= dmg;
    const n = this.nexusCenter();
    this.burst(n.x, n.y, '#80e0ff', 6, 3, SURFACE);
    if (this.forge.nexusHp <= 0) {
      this.forge.nexusHp = 0;
      this.forge.weakened = true;
      this.toast('O Nexus foi enfraquecido! A Forja ficará inativa até o amanhecer.', '#ff8080');
    }
    this.changed();
  }

  damageStructure(layer: number, x: number, y: number, dmg: number) {
    const od = objDef(this.world.obj(layer, x, y));
    if (!od.structure) return;
    const key = tileKey(layer, x, y);
    const cur = this.world.damage.get(key) ?? { dmg: 0, t: 0 };
    cur.dmg += dmg;
    cur.t = this.elapsed;
    this.world.damage.set(key, cur);
    this.burst(x + 0.5, y + 0.5, od.color, 4, 2, layer);
    if (cur.dmg >= od.hp * 5) {
      this.world.setObj(layer, x, y, O.RUBBLE);
      this.burst(x + 0.5, y + 0.5, od.color, 14, 3, layer);
    }
  }

  swingFx(m: Mob) {
    this.burst(m.x + m.facing * 0.5, m.y, '#ffffff', 3, 1.5, m.layer);
  }

  private die() {
    const p = this.player;
    p.dead = true;
    p.deathT = 3;
    this.sfx('death');
    p.hp = 0;
    p.statuses = [];
    p.swing = null;
    p.charge = 0;
    p.spin = 0;
    this.thrown = [];
    // perde metade dos recursos carregados (recuperáveis no local)
    const lost: ItemStack[] = [];
    this.inventory.slots.forEach((s) => {
      if (!s || s.fav || s.gear) return;
      const k = item(s.id).kind;
      if (k !== 'resource' && k !== 'ammo' && k !== 'seed') return;
      const n = Math.floor(s.count / 2);
      if (n > 0) {
        s.count -= n;
        lost.push({ id: s.id, count: n });
      }
    });
    if (this.ui.held) {
      lost.push(this.ui.held);
      this.ui.held = null;
    }
    this.dismissBoss(true);
    this.failTrial('Você caiu. A Provação foi interrompida — tente novamente.');
    if (lost.length) this.bags.push({ uid: this.nextMobUid++, x: p.x, y: p.y, layer: p.layer, items: lost });
    this.toast('Você foi derrotado... Metade dos recursos ficou no local da queda.', '#ff8080');
    this.changed();
  }

  private respawn() {
    const p = this.player;
    p.dead = false;
    p.maxHp = this.maxHpFor();
    p.hp = p.maxHp;
    p.layer = SURFACE;
    p.x = SPAWN.x;
    p.y = SPAWN.y + 1;
    p.invuln = 2;
    this.mobs = this.mobs.filter((m) => this.persistent(m));
    this.cam.x = p.x;
    this.cam.y = p.y;
    this.changed();
  }

  spawnProjectile(pr: Projectile) {
    if (this.projectiles.length > 300) this.projectiles.shift();
    this.projectiles.push(pr);
  }

  private updateProjectiles(dt: number) {
    const p = this.player;
    for (const pr of this.projectiles) {
      pr.life -= dt;
      if (pr.homing && pr.from === 'mob' && pr.layer === p.layer && !p.dead) {
        const sp = Math.hypot(pr.vx, pr.vy);
        const cur = Math.atan2(pr.vy, pr.vx);
        const want = Math.atan2(p.y - pr.y, p.x - pr.x);
        const na = cur + Math.max(-pr.homing * dt, Math.min(pr.homing * dt, angleDiff(want, cur)));
        pr.vx = Math.cos(na) * sp;
        pr.vy = Math.sin(na) * sp;
      }
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      if (this.world.solid(pr.layer, Math.floor(pr.x), Math.floor(pr.y)) && this.world.obj(pr.layer, Math.floor(pr.x), Math.floor(pr.y)) !== O.FENCE) {
        pr.life = 0;
        this.burst(pr.x, pr.y, '#c0a070', 3, 1.5, pr.layer);
        continue;
      }
      if (pr.from === 'mob') {
        if (pr.layer === p.layer && Math.hypot(p.x - pr.x, p.y - pr.y) < p.r + 0.15) {
          if (p.invuln <= 0 && !this.dev.god) {
            pr.life = 0;
            this.damagePlayer(pr.dmg, pr.x - pr.vx, pr.y - pr.vy, pr.status ? { status: pr.status.id, duration: pr.status.duration, chance: 1 } : undefined);
          }
        }
        continue;
      }
      for (const m of this.mobs) {
        if (m.layer !== pr.layer || Math.hypot(m.x - pr.x, m.y - pr.y) > m.r + 0.15) continue;
        if (pr.pierced?.includes(m.uid)) continue;
        const sp = Math.hypot(pr.vx, pr.vy) || 1;
        this.damageMob(m, pr.dmg * (pr.from === 'tower' && m.def.boss ? 0.3 : 1), (pr.vx / sp) * pr.kb, (pr.vy / sp) * pr.kb, {
          crit: pr.crit, web: pr.web, essence: pr.essence, silver: pr.silver, tower: pr.from === 'tower', slow: pr.slow,
        });
        if (pr.storm) this.chainLightning(m.x, m.y, m.layer, pr.dmg * 0.5, 2, m.uid);
        if (pr.pierced) {
          pr.pierced.push(m.uid);
          continue;
        }
        pr.life = 0;
        break;
      }
    }
    this.projectiles = this.projectiles.filter((x) => x.life > 0);
  }

  private updateDrops(dt: number) {
    const p = this.player;
    for (const d of this.drops) {
      d.age += dt;
      d.vz -= 18 * dt;
      d.z = Math.max(0, d.z + d.vz * dt);
      if (d.z === 0) d.vz = 0;
      if (d.layer !== p.layer || p.dead || d.age < 0.4 || this.beltDir(d)) continue;
      const dist = Math.hypot(p.x - d.x, p.y - d.y);
      if (dist < 2.2 * this.equipStats().magnet && this.inventory.canFit(d.stack)) {
        d.x += ((p.x - d.x) / dist) * dt * 9;
        d.y += ((p.y - d.y) / dist) * dt * 9;
      }
      if (dist < 0.45) {
        const name = displayName(d.stack);
        const left = this.inventory.add(d.stack);
        const got = d.stack.count - left;
        if (got > 0) {
          this.floatText(p.x, p.y - 1, `+${got} ${name}`, d.stack.gear ? '#a0d0ff' : '#e8e8c0');
          this.sfx('pickup');
          d.stack.count = left;
          this.changed();
        }
      }
    }
    this.drops = this.drops.filter((d) => d.stack.count > 0 && (d.age < 600 || !!d.stack.gear || item(d.stack.id).kind === 'essence' || !!this.beltDir(d)));
  }

  private updateFx(dt: number) {
    for (const pa of this.particles) {
      pa.life -= dt;
      pa.x += pa.vx * dt;
      pa.y += pa.vy * dt;
      pa.vx *= 0.9;
      pa.vy *= 0.9;
    }
    this.particles = this.particles.filter((x) => x.life > 0);
    for (const t of this.texts) {
      t.life -= dt;
      t.y -= dt * 0.8;
    }
    this.texts = this.texts.filter((x) => x.life > 0);
    for (const b of this.bolts) b.t -= dt;
    this.bolts = this.bolts.filter((b) => b.t > 0);
    // dano em tiles regenera
    for (const [k, v] of this.world.damage) if (this.elapsed - v.t > 6) this.world.damage.delete(k);
  }

  // ---------- Torres ----------
  private updateTowers(dt: number) {
    this.towerTimer -= dt;
    if (this.towerTimer <= 0) {
      this.towerTimer = 3;
      // reconstrói lista de torres próximas ao Nexus
      const n = this.nexusCenter();
      const found: { x: number; y: number; cd: number; id: number }[] = [];
      const R = this.nexusRadius() + 1;
      for (let y = Math.floor(n.y - R); y <= n.y + R; y++)
        for (let x = Math.floor(n.x - R); x <= n.x + R; x++)
          if (TOWER_IDS.has(this.world.obj(SURFACE, x, y))) found.push(this.towers.find((t) => t.x === x && t.y === y) ?? { x, y, cd: 0, id: this.world.obj(SURFACE, x, y) });
      this.towers = found;
    }
    if (this.towerTimer >= 2.9) for (const t of this.towers) this.restockTower(t);
    if (!this.forge.active || this.forge.weakened) return;
    for (const t of this.towers) {
      t.cd -= dt;
      if (t.cd > 0 || !this.inNexusRadius(t.x + 0.5, t.y + 0.5)) continue;
      this.fireTower(t);
    }
  }

  // ---------- Defesa da Forja ----------
  private updateDefense() {
    const f = this.forge;
    const d = this.defense;
    if (!f.active) return;
    const h = this.time.hour;
    if (h >= 6 && h < 7 && (f.weakened || f.nexusHp < f.nexusMax)) {
      if (f.weakened) this.toast('O Nexus recuperou suas forças.', '#80e0ff');
      f.weakened = false;
      f.nexusHp = f.nexusMax;
    }
    if (d.active) {
      const left = this.mobs.filter((m) => m.invasion).length;
      if (left === 0) {
        d.active = false;
        d.wave++;
        d.nextDay = this.time.day + 2;
        d.warned = false;
        this.complete('invasao');
        this.toast('A invasão foi repelida! O Nexus pulsa com gratidão.', '#a0ffa0');
        this.sfx('victory');
        this.inventory.add({ id: 'po_arcano', count: 2 + d.wave });
        this.inventory.add({ id: 'lingote_cobre', count: 2 });
        this.changed();
      } else if (h >= 6 && h < 12) {
        // invasores fogem ao amanhecer
        this.mobs = this.mobs.filter((m) => !m.invasion);
        d.active = false;
        d.nextDay = this.time.day + 1;
        d.warned = false;
        this.toast('Os invasores recuaram com a luz do dia.', '#ffd080');
      }
      return;
    }
    if (!d.enabled) return;
    if (this.time.day >= d.nextDay && h >= 17 && h < 20 && !d.warned) {
      d.warned = true;
      this.toast('⚠ Criaturas sentem a energia do Nexus. Uma horda chegará às 20h — prepare as torres (ou inicie agora).', '#ff9060');
      this.sfx('horn');
    }
    if (d.warned && h >= 20) this.startInvasion();
  }

  /** liga/desliga as invasões noturnas (a defesa é opcional) */
  setInvasions(on: boolean) {
    const d = this.defense;
    d.enabled = on;
    if (!on && !d.active) d.warned = false;
    if (on) d.nextDay = Math.max(d.nextDay, this.time.day);
    this.toast(on ? 'Invasões ativadas: hordas virão a cada poucas noites.' : 'Invasões desativadas.', on ? '#ffb060' : '#c0c0c0');
    this.changed();
  }

  canStartInvasion(): string | null {
    if (!this.forge.active) return 'A Forja precisa estar ativa.';
    if (this.forge.weakened) return 'O Nexus está enfraquecido.';
    if (this.defense.active) return 'Já há uma invasão em curso.';
    if (this.guardian()) return 'Há um chefe desperto.';
    return null;
  }

  startInvasion() {
    const d = this.defense;
    d.warned = true;
    d.active = true;
    const n = this.nexusCenter();
    const count = Math.min(14, 4 + d.wave * 2);
    const base = this.rng.float() * Math.PI * 2;
    let spawned = 0;
    for (let i = 0; i < count * 6 && spawned < count; i++) {
      const a = base + (this.rng.float() - 0.5) * 1.2;
      const r = 22 + this.rng.float() * 6;
      const x = n.x + Math.cos(a) * r;
      const y = n.y + Math.sin(a) * r;
      if (overlapsSolid(x, y, 0.35, this.mobSolid(SURFACE))) continue;
      // hobgoblins entram a partir da 2ª horda; arqueiros a cada quatro
      const def = d.wave >= 1 && spawned % 5 === 4 ? CREATURES.hobgoblin : spawned % 4 === 3 ? CREATURES.arqueiro_goblin : CREATURES.goblin;
      const m = this.spawnMob(def, x, y, SURFACE, Math.min(3, Math.floor(d.wave / 3)));
      m.invasion = true;
      spawned++;
    }
    this.toast(`A horda chegou! (${spawned} invasores)`, '#ff6040');
    this.sfx('horn');
    this.changed();
  }

  // ---------- Spawning ----------
  spawnMob(def: CreatureDef, x: number, y: number, layer: number, rank = 0): Mob {
    const weapon = def.weapons ? this.rng.weighted(def.weapons.map((w) => [{ category: w.category, material: w.material }, w.weight] as const)) : null;
    const hpMul = def.boss ? 1 : layer === CAVE ? 1 + this.world.gen.depthAt(x, y) : layer === DEEP ? 1.5 + this.world.gen.depthAt(x, y) : layer === ABYSS ? 2.2 + this.world.gen.depthAt(x, y) : 1;
    const m: Mob = {
      uid: this.nextMobUid++, def, x, y, r: def.radius, layer, hp: Math.round(def.hp * hpMul * (1 + 0.28 * rank)), maxHp: Math.round(def.hp * hpMul * (1 + 0.28 * rank)), kbx: 0, kby: 0, rank,
      state: 'idle', stateT: this.rng.float(), dirX: 0, dirY: 0, attackCd: 1, statuses: [], flash: 0, weapon, invasion: false,
      angleOffset: this.rng.float() * Math.PI * 2, facing: 1, animT: this.rng.float() * 5, hitDuringLunge: false, steerT: 0, steerAngle: 0, fear: 0,
    };
    this.mobs.push(m);
    return m;
  }

  private spawnLogic(dt: number) {
    this.spawnTimer -= dt;
    const p = this.player;
    // despawn distante
    this.mobs = this.mobs.filter((m) => this.persistent(m) || (m.layer === p.layer && Math.hypot(m.x - p.x, m.y - p.y) < (m.campKey ? 34 : 48)));
    if (this.spawnTimer > 0 || p.dead) return;
    this.spawnTimer = 1.2;
    const L = p.layer;
    const night = this.isNight();
    const cap = L !== SURFACE ? 10 : night ? 12 : 8;
    const local = this.mobs.filter((m) => !this.persistent(m) && m.layer === L).length;
    if (local >= cap) return;
    const a = this.rng.float() * Math.PI * 2;
    const r = 19 + this.rng.float() * 9;
    const x = p.x + Math.cos(a) * r;
    const y = p.y + Math.sin(a) * r;
    if (overlapsSolid(x, y, 0.4, this.mobSolid(L))) return;
    const biome: Biome = L === CAVE ? 'cave' : L === DEEP ? 'deep' : L === ABYSS ? 'abyss' : this.world.gen.biomeAt(Math.floor(x), Math.floor(y));
    const f = this.forgeCenter();
    const nearBase = L === SURFACE && Math.hypot(x - f.x, y - f.y) < 24;
    const pool = Object.values(CREATURES).filter((c) => {
      if (!c.spawn.biomes.includes(biome) || c.spawn.weight <= 0) return false;
      if (c.spawn.time === 'day' && night) return false;
      if (c.spawn.time === 'night' && !night) return false;
      if (c.hostile && nearBase && !night) return false;
      if (c.id === 'goblin' && biome === 'plains' && !night && this.rng.chance(0.6)) return false;
      return true;
    });
    if (!pool.length) return;
    const def = this.rng.weighted(pool.map((c) => [c, c.spawn.weight] as const));
    const g = def.spawn.group ?? [1, 1];
    const n = this.rng.int(g[0], g[1]);
    for (let i = 0; i < n; i++) {
      const ox = x + (this.rng.float() - 0.5) * 2;
      const oy = y + (this.rng.float() - 0.5) * 2;
      if (!overlapsSolid(ox, oy, def.radius, this.mobSolid(L))) this.spawnMob(def, ox, oy, L);
    }
  }

  // ---------- Exploração / bestiário ----------
  private explore() {
    const p = this.player;
    const L = p.layer;
    const px = Math.floor(p.x);
    const py = Math.floor(p.y);
    if (L === SURFACE) {
      const R = 16;
      for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) if (dx * dx + dy * dy <= R * R) this.world.markExplored(L, px + dx, py + dy);
    } else {
      // raycast: não se vê através das paredes
      const R = 9;
      this.world.markExplored(L, px, py);
      for (let i = 0; i < 160; i++) {
        const a = (i / 160) * Math.PI * 2;
        const cx = Math.cos(a);
        const cy = Math.sin(a);
        for (let s = 0.3; s < R; s += 0.35) {
          const tx = Math.floor(p.x + cx * s);
          const ty = Math.floor(p.y + cy * s);
          this.world.markExplored(L, tx, ty);
          if (this.world.opaque(L, tx, ty)) break;
        }
      }
    }
    for (const m of this.mobs) {
      if (m.layer !== L) continue;
      const b = this.bestiary[m.def.id];
      if (!b.seen && Math.hypot(m.x - p.x, m.y - p.y) < 11 && this.world.isExplored(L, Math.floor(m.x), Math.floor(m.y))) {
        b.seen = true;
        this.toast(`Nova criatura no bestiário: ${m.def.name}`, '#e0c0ff');
      }
    }
  }

  // ---------- Objetivos ----------
  complete(id: string) {
    if (this.objectives.has(id)) return;
    this.objectives.add(id);
    const o = [...OBJECTIVES, ...ACT2_OBJECTIVES, ...ACT3_OBJECTIVES, ...ACT4_OBJECTIVES, ...ACT5_OBJECTIVES, ...POSTGAME_OBJECTIVES].find((x) => x.id === id);
    if (o) this.toast(`✔ Objetivo concluído: ${o.text}`, '#ffe080');
  }

  private updateObjectives() {
    if (this.act === 1 && this.objectives.has('forja') && this.objectives.has('invasao')) {
      this.act = 2;
      this.toast('— Ato II: Além das planícies —', '#ffe080');
      this.toast('Domestique animais, desça às profundezas e enfrente o Guardião do Nexus.', '#e0d0b0');
      this.sfx('victory');
    }
    if (this.act === 2 && this.objectives.has('guardiao') && this.objectives.has('evoluir')) {
      this.act = 3;
      this.toast('— Ato III: As profundezas de Avarra —', '#ffe080');
      this.toast('Siga a passagem antiga nas Cavernas Intermediárias até as Cavernas Profundas.', '#e0d0b0');
      this.sfx('victory');
    }
    if (this.act === 3 && this.objectives.has('tita') && this.objectives.has('forja3')) {
      this.act = 4;
      this.toast('— Ato IV: A era da magia —', '#ffe080');
      this.toast('Busque cristais a leste e mithril nas profundezas. A corrupção se espalha ao sul.', '#e0d0b0');
      this.sfx('victory');
    }
    if (this.act === 4 && this.objectives.has('focos') && this.objectives.has('forja4')) {
      this.act = 5;
      this.toast('— Ato V: O destino de Avarra —', '#ffe080');
      this.toast('Três altares guardam os artefatos que despertarão a Forja por inteiro.', '#e0d0b0');
      this.sfx('victory');
    }
    if (this.act >= 6) {
      if (Object.values(this.bestiary).every((b) => b.seen)) this.complete('bestiario');
      if (this.lore.size >= LORE.length) this.complete('registros');
      if (this.destroyedFoci.size >= 10) this.complete('focos10');
    }
    if (this.act === 4 && ACT4_OBJECTIVES.every((o) => o.id === 'cavaleiro' || this.objectives.has(o.id)) && !this.objectives.has('ato4_fim')) {
      this.objectives.add('ato4_fim');
      this.toast('Ato IV concluído! O coração da corrupção bate no Santuário de Avarra — o Ato V aguarda.', '#ffe080');
    }
    if (this.act === 3 && ACT3_OBJECTIVES.every((o) => o.id === 'matriarca' || this.objectives.has(o.id)) && !this.objectives.has('ato3_fim')) {
      this.objectives.add('ato3_fim');
      this.toast('Ato III concluído! A Advertência aponta para as terras corrompidas — o Ato IV aguarda.', '#ffe080');
    }
    if (this.act === 2 && ACT2_OBJECTIVES.every((o) => this.objectives.has(o.id)) && !this.objectives.has('ato2_fim')) {
      this.objectives.add('ato2_fim');
      this.toast('Ato II concluído! A Forja desperta aguarda o Ato III.', '#ffe080');
    }
    if (this.elapsed % 1 > 0.05) return;
    const inv = this.inventory;
    if (inv.count('madeira') >= 10) this.complete('madeira');
    if (inv.count('minerio_cobre') > 0) this.complete('cobre');
    if (inv.count('nucleo_runico') > 0) this.complete('nucleo');
    if (this.act >= 4) {
      if (inv.count('cristal_magico') > 0) this.complete('cristal');
      if (inv.count('minerio_mithril') > 0) this.complete('mithril');
    }
    if (this.act >= 3) {
      if (inv.count('minerio_prata') > 0) this.complete('prata');
      if (inv.count('lingote_prata') > 0) this.complete('lingote_prata');
      if (inv.count('ess_salamandra') + inv.count('ess_matriarca') > 0 || inv.slots.some((s) => s?.gear?.essence === 'salamandra' || s?.gear?.essence === 'matriarca'))
        this.complete('essencia_rara');
    }
    if (this.player.layer === CAVE) this.complete('caverna');
    if (this.player.layer === DEEP) this.complete('profundezas');
    if (this.player.layer === ABYSS) this.complete('abismo');
  }

  // ---------- Ato II: pecuária ----------
  /** Entidades que não são descartadas por distância ou troca de camada. */
  persistent(m: Mob) {
    return m.invasion || !!m.tamed || !!m.def.boss || !!m.trial || m.def.id === 'nucleo_guardiao' || m.def.id === 'pilar_corrupcao';
  }

  private nearestTameable(stack: ItemStack): Mob | null {
    const p = this.player;
    const mw = this.mouseWorld();
    let best: Mob | null = null;
    let bd = 1.6;
    for (const m of this.mobs) {
      if (m.layer !== p.layer || !m.def.tame?.food.includes(stack.id)) continue;
      if (Math.hypot(m.x - p.x, m.y - p.y) > 2.6) continue;
      const full = m.tamed && (m.tamed.fed > 30 || m.tamed.grow > 0);
      const d = Math.min(Math.hypot(m.x - mw.x, m.y - mw.y), Math.hypot(m.x - p.x, m.y - p.y) - 0.6) + (full ? 1 : 0);
      if (d < bd) {
        bd = d;
        best = m;
      }
    }
    return best;
  }

  feedHint(): string | null {
    const s = this.selectedStack;
    if (!s) return null;
    const m = this.nearestTameable(s);
    if (!m) return null;
    if (!m.tamed) return `[Clique] Domesticar ${m.def.name} com ${item(s.id).name}`;
    if (m.tamed.grow > 0) return `Filhote de ${m.def.name} crescendo (${Math.ceil(m.tamed.grow)}s)`;
    if (m.tamed.love > 0 && m.tamed.fed <= 30) return `[Clique] Alimentar ${m.def.name} · nova cria em ${Math.ceil(m.tamed.love)}s`;
    return m.tamed.fed > 30 ? `${m.def.name} está satisfeita` : `[Clique] Alimentar ${m.def.name}`;
  }

  private hearts(m: Mob) {
    for (let i = 0; i < 5; i++) this.texts.push({ x: m.x + (this.rng.float() - 0.5), y: m.y - 0.6 - this.rng.float() * 0.4, text: '♥', color: '#ff6090', life: 1, layer: m.layer });
  }

  tryFeedAnimal(stack: ItemStack): boolean {
    const m = this.nearestTameable(stack);
    if (!m) return false;
    if (!m.tamed) {
      m.tamed = { homeX: m.x, homeY: m.y, fed: DAY_LENGTH / 2, prod: 40, love: 20, grow: 0 };
      m.fear = 0;
      this.inventory.remove(stack.id, 1);
      this.hearts(m);
      this.sfx('harvest');
      this.toast(`${m.def.name} domesticada! Ela ficará por perto e produzirá recursos quando alimentada.`, '#ffb0d0');
      if (!this.objectives.has('domesticar')) this.toast('Dica: segure o alimento na mão para conduzir animais. Cercas e portas formam um curral; dois adultos alimentados juntos geram filhotes — e às vezes uma essência.', '#ffd8e8');
      this.complete('domesticar');
      this.changed();
      return true;
    }
    if (m.tamed.grow > 0 || m.tamed.fed > 30) {
      this.warn(m.tamed.grow > 0 ? 'Filhote ainda crescendo' : 'Está satisfeita');
      return true;
    }
    this.feedAnimal(m);
    this.inventory.remove(stack.id, 1);
    this.changed();
    return true;
  }

  /** Alimenta um animal domesticado; pode disparar a reprodução. */
  feedAnimal(m: Mob) {
    const t = m.tamed!;
    t.fed = DAY_LENGTH / 2;
    t.homeX = m.x;
    t.homeY = m.y;
    this.hearts(m);
    this.sfx('eat', m.x, m.y);
    if (t.love > 0 || t.grow > 0) return;
    const partner = this.mobs.find((o) => o !== m && o.def === m.def && o.tamed && o.tamed.fed > 0 && o.tamed.love <= 0 && o.tamed.grow <= 0 && o.layer === m.layer && Math.hypot(o.x - m.x, o.y - m.y) < 4);
    if (!partner) {
      if (!this.mobs.some((o) => o !== m && o.def === m.def && o.tamed && o.tamed.grow <= 0 && o.layer === m.layer && Math.hypot(o.x - m.x, o.y - m.y) < 8))
        return;
      this.floatText(m.x, m.y - 1.2, 'precisa de um par alimentado por perto', '#ffc0d8', m.layer);
      return;
    }
    if (this.mobs.filter((o) => o.tamed && o.layer === m.layer).length >= 32) {
      this.warn('Rebanho cheio (32 animais)');
      return;
    }
    t.love = 300;
    partner.tamed!.love = 300;
    const baby = this.spawnMob(m.def, (m.x + partner.x) / 2, (m.y + partner.y) / 2, m.layer);
    baby.tamed = { homeX: baby.x, homeY: baby.y, fed: DAY_LENGTH / 2, prod: 90, love: 300, grow: 300 };
    this.hearts(baby);
    this.toast(`Nasceu um filhote de ${m.def.name}!`, '#ffb0d0');
    this.complete('cria');
    // As essências de animais de criação só nascem com os filhotes (Ovelhaca 35%, Cocatriz 25%)
    if (m.def.essence && this.rng.chance(m.def.essence.chance)) {
      this.spawnDrop(baby.x, baby.y, baby.layer, { id: essenceItemId(m.def.essence.id), count: 1 });
      this.bestiary[m.def.id].essence = true;
      this.toast(`A reprodução gerou uma ${ESSENCES[m.def.essence.id].name}!`, ESSENCES[m.def.essence.id].color);
      this.sfx('essence');
    }
  }

  private updateAnimals(dt: number) {
    for (const m of this.mobs) {
      const t = m.tamed;
      if (!t) continue;
      t.fed = Math.max(0, t.fed - dt);
      t.love = Math.max(0, t.love - dt);
      if (t.grow > 0) {
        t.grow -= dt;
        if (t.grow <= 0) this.toast(`Um filhote de ${m.def.name} cresceu.`, '#ffb0d0');
        continue;
      }
      if (t.fed <= 0) continue;
      t.prod -= dt;
      if (t.prod <= 0) {
        t.prod = 90;
        if (m.def.tame) this.dropLoot(m.def.tame.produce, m.x, m.y, m.layer);
      }
    }
  }

  // ---------- Ato II: máquinas ----------
  machineCanRun(x: number, y: number, layer: number) {
    return this.forge.active && !this.forge.weakened && this.forge.level >= 2 && this.inNexusRadius(x + 0.5, y + 0.5, layer);
  }

  machineStatus(x: number, y: number): 'on' | 'idle' | 'off' {
    return this.machines.get(`${x},${y}`)?.status ?? (this.machineCanRun(x, y, SURFACE) ? 'idle' : 'off');
  }

  private adjacentChest(x: number, y: number, only?: [number, number]): (ItemStack | null)[] | null {
    const dirs: [number, number][] = only ? [only] : [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (const [dx, dy] of dirs) {
      if (this.world.obj(SURFACE, x + dx, y + dy) !== O.CHEST) continue;
      const key = tileKey(SURFACE, x + dx, y + dy);
      let c = this.world.chests.get(key);
      if (!c) this.world.chests.set(key, (c = new Array(CHEST_SIZE).fill(null)));
      return c;
    }
    return null;
  }

  private chestInv(slots: (ItemStack | null)[]) {
    const inv = new Inventory(0);
    inv.slots = slots;
    return inv;
  }

  private updateMachines(dt: number) {
    // varredura periódica (junto com as torres)
    if (this.towerTimer >= 2.9) {
      const n = this.nexusCenter();
      const R = this.nexusRadius() + 1;
      const found = new Map<string, { x: number; y: number; id: number; cd: number; status: 'on' | 'idle' | 'off' }>();
      for (let y = Math.floor(n.y - R); y <= n.y + R; y++)
        for (let x = Math.floor(n.x - R); x <= n.x + R; x++) {
          const id = this.world.obj(SURFACE, x, y);
          if (!objDef(id).machine) continue;
          const k = `${x},${y}`;
          found.set(k, this.machines.get(k) ?? { x, y, id, cd: 0, status: 'idle' });
        }
      this.machines = found;
    }
    for (const mc of this.machines.values()) {
      if (this.world.obj(SURFACE, mc.x, mc.y) !== mc.id) {
        this.machines.delete(`${mc.x},${mc.y}`);
        continue;
      }
      if (!this.machineCanRun(mc.x, mc.y, SURFACE)) {
        mc.status = 'off';
        continue;
      }
      mc.cd -= dt;
      if (mc.cd > 0) continue;
      switch (mc.id) {
        case O.IRRIGATOR: {
          mc.cd = 2;
          let any = false;
          for (let dy = -2; dy <= 2; dy++)
            for (let dx = -2; dx <= 2; dx++) {
              const g = this.world.ground(SURFACE, mc.x + dx, mc.y + dy);
              if (g === G.TILLED) {
                this.world.setGround(SURFACE, mc.x + dx, mc.y + dy, G.TILLED_WET);
                this.burst(mc.x + dx + 0.5, mc.y + dy + 0.5, '#70a8ff', 3, 1, SURFACE);
              }
              if (g === G.TILLED || g === G.TILLED_WET) any = true;
            }
          mc.status = any ? 'on' : 'idle';
          break;
        }
        case O.COLLECTOR: {
          mc.cd = 0.1;
          const chest = this.adjacentChest(mc.x, mc.y);
          if (!chest) {
            mc.status = 'idle';
            mc.cd = 1;
            break;
          }
          const inv = this.chestInv(chest);
          let any = false;
          const cx = mc.x + 0.5;
          const cy = mc.y + 0.5;
          for (const d of this.drops) {
            if (d.layer !== SURFACE || d.age < 0.6 || this.beltDir(d)) continue;
            const dist = Math.hypot(d.x - cx, d.y - cy);
            if (dist > 4 || !inv.canFit(d.stack)) continue;
            any = true;
            d.x += ((cx - d.x) / dist) * 0.1 * 8;
            d.y += ((cy - d.y) / dist) * 0.1 * 8;
            if (dist < 0.7) {
              const left = inv.add(d.stack);
              d.stack.count = left;
            }
          }
          mc.status = any ? 'on' : 'idle';
          break;
        }
        case O.FEEDER: {
          mc.cd = 3;
          const chest = this.adjacentChest(mc.x, mc.y);
          mc.status = 'idle';
          if (!chest) break;
          const inv = this.chestInv(chest);
          for (const m of this.mobs) {
            const t = m.tamed;
            if (!t || t.grow > 0 || t.fed > 30 || m.layer !== SURFACE || Math.hypot(m.x - mc.x - 0.5, m.y - mc.y - 0.5) > 5) continue;
            const food = m.def.tame?.food.find((f) => inv.count(f) > 0);
            if (!food) continue;
            inv.remove(food, 1);
            this.feedAnimal(m);
            mc.status = 'on';
            break;
          }
          break;
        }
        case O.STORAGE: {
          mc.cd = 2;
          mc.status = this.forge.level >= 4 && this.networkChests().length > 0 ? 'on' : 'idle';
          if (mc.status === 'on') this.complete('armazem');
          break;
        }
        case O.HARVESTER: {
          mc.cd = 3;
          mc.status = 'idle';
          if (this.forge.level < 4) break;
          for (let dy = -2; dy <= 2; dy++)
            for (let dx = -2; dx <= 2; dx++) {
              const x = mc.x + dx;
              const y = mc.y + dy;
              const c = this.world.crops.get(tileKey(SURFACE, x, y));
              if (!c || c.stage < 3) continue;
              const prod = c.type === 'trigo' ? { id: 'trigo', count: this.rng.int(2, 3) } : { id: 'baga_lunar', count: this.rng.int(2, 4) };
              c.stage = 0;
              c.growth = 0;
              const dirs: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
              const belt = dirs.find(([bx, by]) => CONV_DIR[this.world.obj(SURFACE, mc.x + bx, mc.y + by)]);
              if (belt) this.drops.push({ x: mc.x + belt[0] + 0.5, y: mc.y + belt[1] + 0.5, layer: SURFACE, stack: prod, age: 0.3, z: 0, vz: 0 });
              else {
                const chest = this.adjacentChest(mc.x, mc.y);
                const left = chest ? this.chestInv(chest).add(prod) : prod.count;
                if (left > 0) this.spawnDrop(mc.x + 0.5, mc.y + 1.2, SURFACE, { ...prod, count: left });
              }
              this.burst(x + 0.5, y + 0.5, '#e0d060', 6, 2, SURFACE);
              mc.status = 'on';
              this.complete('colheitadeira');
            }
          break;
        }
        case O.EXTRACTOR: {
          mc.cd = 6;
          mc.status = 'idle';
          const dirs: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
          const src = dirs.find(([dx, dy]) => [O.BOULDER, O.COPPER_ROCK].includes(this.world.obj(SURFACE, mc.x + dx, mc.y + dy) as 5));
          if (!src) break;
          const srcObj = this.world.obj(SURFACE, mc.x + src[0], mc.y + src[1]);
          const product = srcObj === O.COPPER_ROCK && this.rng.chance(0.5) ? 'minerio_cobre' : 'pedra';
          const belt = dirs.find(([dx, dy]) => CONV_DIR[this.world.obj(SURFACE, mc.x + dx, mc.y + dy)]);
          if (belt) {
            this.drops.push({ x: mc.x + belt[0] + 0.5, y: mc.y + belt[1] + 0.5, layer: SURFACE, stack: { id: product, count: 1 }, age: 0.3, z: 0, vz: 0 });
          } else {
            const chest = this.adjacentChest(mc.x, mc.y);
            if (!chest || this.chestInv(chest).add({ id: product, count: 1 }) > 0) break;
          }
          this.burst(mc.x + src[0] + 0.5, mc.y + src[1] + 0.5, objDef(srcObj).color, 5, 2, SURFACE);
          mc.status = 'on';
          break;
        }
        case O.DART_WORKSHOP: {
          // Oficina de Munição: transforma madeira/pedra de um baú vizinho em flechas
          mc.cd = 5;
          mc.status = 'idle';
          const chest = this.adjacentChest(mc.x, mc.y);
          if (!chest) break;
          const ci = this.chestInv(chest);
          let made = 0;
          const feather = ci.count('pena_cocatriz') > 0;
          if (ci.count('madeira') >= 1 && ci.count('pedra') >= 1) {
            ci.remove('madeira', 1);
            ci.remove('pedra', 1);
            made = 4;
          } else if (ci.count('pedra') >= 2) {
            // dardos de pedra: só a ponta e um cabo de fibra prensada — pior rendimento, mas 100% automatizável com o Extrator
            ci.remove('pedra', 2);
            made = 3;
          }
          if (!made) break;
          if (feather) {
            ci.remove('pena_cocatriz', 1);
            made += 3;
          }
          const out = { id: 'flecha', count: made };
          const dirs: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
          // entrega direta a uma torre vizinha, a uma esteira ou de volta ao baú
          const tower = dirs.find(([dx, dy]) => [O.ARROW_TOWER, O.ICE_TOWER, O.FIRE_TOWER].includes(this.world.obj(SURFACE, mc.x + dx, mc.y + dy) as 24));
          const tkey = tower ? `${mc.x + tower[0]},${mc.y + tower[1]}` : '';
          const belt = dirs.find(([dx, dy]) => CONV_DIR[this.world.obj(SURFACE, mc.x + dx, mc.y + dy)]);
          if (tower && (this.towerAmmo.get(tkey) ?? 0) < Game.TOWER_CAP) this.towerAmmo.set(tkey, (this.towerAmmo.get(tkey) ?? 0) + made);
          else if (belt) this.drops.push({ x: mc.x + belt[0] + 0.5, y: mc.y + belt[1] + 0.5, layer: SURFACE, stack: out, age: 0.3, z: 0, vz: 0 });
          else if (ci.add(out) > 0) break;
          mc.status = 'on';
          this.burst(mc.x + 0.5, mc.y + 0.3, '#d8c8a0', 5, 1.5, SURFACE);
          break;
        }
        case O.AUTO_SMELTER: {
          mc.cd = 4;
          const input = this.adjacentChest(mc.x, mc.y, [-1, 0]);
          const output = this.adjacentChest(mc.x, mc.y, [1, 0]);
          mc.status = 'idle';
          if (!input || !output) break;
          const ii = this.chestInv(input);
          const oi = this.chestInv(output);
          const ore = (['mithril', 'prata', 'ferro', 'cobre'] as const).find((o) => ii.count(`minerio_${o}`) >= 2) ?? null;
          const coal = ore === 'mithril' ? 3 : ore === 'prata' ? 2 : 1;
          if (!ore || ii.count('carvao') < coal) break;
          const out = { id: `lingote_${ore}`, count: 1 };
          if (!oi.canFit(out)) break;
          ii.remove(`minerio_${ore}`, 2);
          ii.remove('carvao', coal);
          oi.add(out);
          mc.status = 'on';
          this.burst(mc.x + 0.5, mc.y + 0.3, '#ffa040', 8, 2, SURFACE);
          break;
        }
      }
    }
  }

  // ---------- Ato II: Guardião do Nexus ----------
  guardian(): Mob | null {
    return this.mobs.find((m) => m.def.boss) ?? null;
  }

  canSummonGuardian(): string | null {
    if (!this.forge.active) return 'A Forja precisa estar ativa.';
    if (this.forge.weakened) return 'O Nexus está enfraquecido.';
    if (this.guardian()) return 'O Guardião já está desperto.';
    if (this.defense.active) return 'Repila a invasão primeiro.';
    if (this.inventory.count('selo_guardiao') < 1) return 'É preciso o Selo do Guardião.';
    return null;
  }

  summonGuardian(): boolean {
    if (this.canSummonGuardian()) return false;
    this.inventory.remove('selo_guardiao', 1);
    const n = this.nexusCenter();
    let pos = { x: n.x, y: n.y + 7 };
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2 + Math.PI / 2;
      const c = { x: n.x + Math.cos(a) * 7, y: n.y + Math.sin(a) * 7 };
      if (!overlapsSolid(c.x, c.y, 0.9, this.mobSolid(SURFACE))) {
        pos = c;
        break;
      }
    }
    const m = this.spawnMob(CREATURES.guardiao, pos.x, pos.y, SURFACE);
    m.boss = this.newBossState({ thresholds: [0.66, 0.33] });
    this.bestiary.guardiao.seen = true;
    this.burst(pos.x, pos.y, '#80e0ff', 50, 6, SURFACE);
    this.sfx('horn');
    this.toast('O Nexus estremece... O Guardião desperta para testar seu valor!', '#80e0ff');
    this.setPanel('none');
    this.changed();
    return true;
  }

  /** Remove o chefe (morte do jogador ou fuga); devolve o selo. */
  dismissBoss(refund: boolean) {
    const bosses = this.mobs.filter((m) => m.def.boss);
    if (!bosses.length) return;
    this.mobs = this.mobs.filter((m) => !m.def.boss && m.def.id !== 'nucleo_guardiao' && m.def.id !== 'pilar_corrupcao');
    this.waves = [];
    this.hazards = [];
    this.beams = [];
    this.pools = [];
    for (const g of bosses) {
      if (g.echo) this.toast(`O Eco de ${g.def.name} se dissipa.`, '#c0b0ff');
      else if (g.def.id === 'guardiao') {
        this.inventory.add({ id: 'selo_guardiao', count: 1 });
        this.toast(refund ? 'O Guardião retorna ao repouso. O Selo voltou às suas mãos.' : 'Ao se afastar, o Guardião volta a dormir. O Selo foi devolvido.', '#a0c0ff');
      } else this.toast(`${g.def.name} recua para seu covil e recupera as forças.`, '#c0b0ff');
    }
  }

  private onBossDefeated(m: Mob) {
    this.waves = [];
    this.hazards = [];
    this.beams = [];
    this.pools = [];
    this.mobs = this.mobs.filter((x) => x.def.id !== 'pilar_corrupcao');
    if (m.echo) {
      this.mobs = this.mobs.filter((x) => x.def.id !== 'nucleo_guardiao');
      this.inventory.add({ id: 'po_arcano', count: 10 });
      this.inventory.add({ id: 'lingote_primordial', count: 2 });
      const ess = this.rng.pick(Object.keys(ESSENCES));
      this.spawnDrop(m.x, m.y, m.layer, { id: essenceItemId(ess), count: 1 });
      this.complete('eco');
      this.sfx('victory');
      this.toast(`Eco de ${m.def.name} derrotado! +10 pó arcano, +2 lingotes primordiais e uma essência.`, '#ffe080');
      return;
    }
    if (m.def.id === 'soberano') {
      this.sovereignDefeated = true;
      this.campaignComplete = true;
      this.act = 6;
      this.spawnDrop(m.x, m.y, m.layer, { id: 'coroa_soberano', count: 1 });
      this.burst(m.x, m.y, '#ffe8a0', 200, 9, m.layer);
      this.mobs = this.mobs.filter((x) => !x.def.hostile || x.tamed);
      this.complete('soberano');
      this.lore.add(8);
      this.sfx('victory');
      this.ui.panel = 'ending';
      this.changed();
      return;
    }
    if (m.def.id === 'tita') {
      this.spawnDrop(m.x, m.y, m.layer, { id: 'nucleo_tita', count: 1 });
      this.burst(m.x, m.y, '#ffb040', 90, 7, m.layer);
      this.titanDefeated = true;
      this.complete('tita');
      this.sfx('victory');
      this.toast('O Titã das Profundezas desmorona! Leve o Núcleo do Titã à Forja.', '#ffe080');
      return;
    }
    if (m.def.id === 'cavaleiro') {
      this.knightDefeated = true;
      this.complete('cavaleiro');
      this.sfx('victory');
      this.toast('O Cavaleiro Esquecido finalmente descansa. Sua essência agora é sua.', '#ffe080');
      return;
    }
    if (m.def.id === 'matriarca') {
      this.matriarchDay = this.time.day + 3;
      this.complete('matriarca');
      this.sfx('victory');
      this.toast('A Matriarca das Teias caiu! Seda Real e uma essência rara são seus. (Ela retorna em 3 dias.)', '#ffe080');
      return;
    }
    this.mobs = this.mobs.filter((x) => x.def.id !== 'nucleo_guardiao');
    this.spawnDrop(m.x, m.y, m.layer, { id: 'coracao_guardiao', count: 1 });
    this.burst(m.x, m.y, '#80e0ff', 80, 7, m.layer);
    this.bossDefeated = true;
    this.complete('guardiao');
    this.sfx('victory');
    this.toast('O Guardião do Nexus foi derrotado! Leve o Coração à Forja.', '#ffe080');
  }

  evolveForge(): boolean {
    if (!this.forge.active || this.forge.level >= 2 || !this.inventory.remove('coracao_guardiao', 1)) return false;
    this.forge.level = 2;
    this.forge.nexusMax = 500;
    this.forge.nexusHp = 500;
    this.towerTimer = 0;
    const n = this.nexusCenter();
    this.burst(n.x, n.y, '#ff80c0', 80, 7, SURFACE);
    this.sfx('nexus');
    this.complete('evoluir');
    this.toast('A Forja Desperta! Influência do Nexus ampliada e máquinas mágicas liberadas.', '#ff9fd0');
    this.changed();
    return true;
  }

  slamFx(m: Mob, r: number) {
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      this.particles.push({ x: m.x + Math.cos(a) * r * 0.5, y: m.y + Math.sin(a) * r * 0.5, vx: Math.cos(a) * r * 3, vy: Math.sin(a) * r * 3, life: 0.35, max: 0.35, color: '#c0a080', size: 2, layer: m.layer });
    }
    this.sfx('break', m.x, m.y);
  }

  updateBoss(m: Mob, dt: number) {
    if (m.def.id === 'tita') return this.updateTitan(m, dt);
    if (m.def.id === 'cavaleiro') return this.updateKnight(m, dt);
    if (m.def.id === 'soberano') return this.updateSovereign(m, dt);
    if (m.def.id === 'matriarca') return this.updateMatriarch(m, dt);
    const b = m.boss!;
    const p = this.player;
    m.animT += dt;
    m.flash = Math.max(0, m.flash - dt);
    m.kbx *= Math.exp(-9 * dt);
    m.kby *= Math.exp(-9 * dt);
    b.phase = m.hp < m.maxHp * 0.5 ? 2 : 1;
    const dx = p.x - m.x;
    const dy = p.y - m.y;
    const dist = Math.hypot(dx, dy) || 0.01;
    const solid = this.mobSolid(m.layer);
    if (Math.abs(dx) > 0.1) m.facing = dx > 0 ? 1 : -1;

    if (b.attack === 'charging') return this.bossCharge(m, dt);
    // escudo sustentado por núcleos
    if (!b.shield && b.thresholds.length && m.hp <= m.maxHp * b.thresholds[0]) {
      b.thresholds.shift();
      b.shield = true;
      b.attack = 'none';
      b.ringT = 1.5;
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + this.rng.float();
        let cx = m.x + Math.cos(a) * 4;
        let cy = m.y + Math.sin(a) * 4;
        if (overlapsSolid(cx, cy, 0.35, solid)) {
          cx = m.x + Math.cos(a) * 2;
          cy = m.y + Math.sin(a) * 2;
        }
        this.spawnMob(CREATURES.nucleo_guardiao, cx, cy, m.layer);
      }
      this.toast('O Guardião ergue um escudo! Destrua os três núcleos.', '#80e0ff');
      this.sfx('nexus', m.x, m.y);
    }
    if (b.shield) {
      if (!this.mobs.some((x) => x.def.id === 'nucleo_guardiao')) {
        b.shield = false;
        b.stun = 4;
        this.toast('O escudo se desfez! O Guardião está atordoado e vulnerável.', '#ffe080');
        this.burst(m.x, m.y, '#80e0ff', 30, 5, m.layer);
        return;
      }
      b.ringT -= dt;
      if (b.ringT <= 0) {
        b.ringT = 2.6;
        this.bossRing(m, 10);
      }
      return;
    }

    if (b.stun > 0) {
      b.stun -= dt;
      b.attack = 'none';
      return;
    }
    b.cd -= dt;
    if (b.attack === 'none') {
      if (dist > 1.8) {
        const sp = m.def.speed * (b.phase === 2 ? 1.25 : 1);
        moveBody(m, ((dx / dist) * sp + m.kbx) * dt, ((dy / dist) * sp + m.kby) * dt, solid);
      }
      if (b.cd <= 0 && !p.dead && p.layer === m.layer) {
        const roll = this.rng.float();
        if (dist < 3.2 && roll < 0.65) {
          b.attack = 'slam';
          b.t = b.phase === 2 ? 0.75 : 0.95;
        } else if (b.phase === 2 && roll < 0.55) {
          b.attack = 'ring';
          b.t = 0.7;
        } else {
          b.attack = 'charge';
          b.t = 0.65;
          b.dirX = dx / dist;
          b.dirY = dy / dist;
        }
        m.flash = 0;
      }
      return;
    }
    b.t -= dt;
    if (b.attack === 'charge' && b.t > 0) {
      b.dirX = dx / dist;
      b.dirY = dy / dist;
    }
    if (b.t > 0) return;
    switch (b.attack) {
      case 'slam':
        this.slamFx(m, 2.8);
        if (dist < 2.8 + p.r) this.damagePlayer(22, m.x, m.y);
        b.attack = 'none';
        b.cd = b.phase === 2 ? 1.1 : 1.6;
        break;
      case 'ring':
        this.bossRing(m, 20);
        b.attack = 'none';
        b.cd = 1.4;
        break;
      case 'charge':
        b.attack = 'charging';
        b.t = 0.7;
        b.hitDone = false;
        this.sfx('roll', m.x, m.y);
        break;
    }
  }

  /** chamada a cada quadro enquanto o Guardião investe */
  private bossCharge(m: Mob, dt: number) {
    const b = m.boss!;
    const p = this.player;
    b.t -= dt;
    const blocked = moveBody(m, b.dirX * 9 * dt, b.dirY * 9 * dt, this.mobSolid(m.layer));
    if (!b.hitDone && Math.hypot(p.x - m.x, p.y - m.y) < m.r + p.r + 0.2) {
      b.hitDone = true;
      this.damagePlayer(18, m.x, m.y);
    }
    if (blocked) {
      b.t = 0;
      b.stun = 0.8;
      this.burst(m.x + b.dirX * m.r, m.y + b.dirY * m.r, '#c0c0c0', 12, 3, m.layer);
      this.sfx('break', m.x, m.y);
    }
    if (b.t <= 0) {
      b.attack = 'none';
      b.cd = b.phase === 2 ? 0.9 : 1.3;
    }
  }

  private bossRing(m: Mob, n: number) {
    const off = this.rng.float();
    for (let i = 0; i < n; i++) {
      const a = off + (i / n) * Math.PI * 2;
      this.spawnProjectile({ x: m.x, y: m.y, vx: Math.cos(a) * 5.5, vy: Math.sin(a) * 5.5, layer: m.layer, dmg: 12, kb: 2, crit: false, from: 'mob', life: 2.2, web: false });
    }
    this.sfx('throw', m.x, m.y);
  }

  // ---------- Ato III: registros, transporte e chefes das profundezas ----------
  readInscription(layer: number, x: number, y: number) {
    const idx = this.world.gen.loreAt(layer, x, y, LORE.length);
    const isNew = !this.lore.has(idx);
    this.lore.add(idx);
    this.ui.loreId = idx;
    this.ui.panel = 'lore';
    if (layer !== SURFACE) this.complete('inscricao');
    if (isNew) {
      this.sfx('essence');
      this.toast(`Novo registro: “${LORE[idx].title}” (${this.lore.size}/${LORE.length})`, '#80e0f0');
    }
    this.changed();
  }

  /** Item sobre uma esteira? Retorna a direção dela. */
  private beltDir(d: Drop): [number, number] | null {
    return CONV_DIR[this.world.obj(d.layer, Math.floor(d.x), Math.floor(d.y))] ?? null;
  }

  private updateConveyors(dt: number) {
    const p = this.player;
    for (const d of this.drops) {
      if (d.age < 0.2 || d.stack.count <= 0) continue;
      const tx = Math.floor(d.x);
      const ty = Math.floor(d.y);
      const dir = CONV_DIR[this.world.obj(d.layer, tx, ty)];
      if (!dir) continue;
      // centraliza na esteira
      if (dir[0] !== 0) d.y += (ty + 0.5 - d.y) * Math.min(1, dt * 8);
      else d.x += (tx + 0.5 - d.x) * Math.min(1, dt * 8);
      const nx = d.x + dir[0] * 2.2 * dt;
      const ny = d.y + dir[1] * 2.2 * dt;
      const ntx = Math.floor(nx + dir[0] * 0.3);
      const nty = Math.floor(ny + dir[1] * 0.3);
      if (ntx !== tx || nty !== ty) {
        const no = this.world.obj(d.layer, ntx, nty);
        if (no === O.CHEST) {
          const key = tileKey(d.layer, ntx, nty);
          let c = this.world.chests.get(key);
          if (!c) this.world.chests.set(key, (c = new Array(CHEST_SIZE).fill(null)));
          const left = this.chestInv(c).add(d.stack);
          if (left < d.stack.count) {
            this.complete('transporte');
            this.burst(ntx + 0.5, nty + 0.5, '#e0d0a0', 4, 1.5, d.layer);
          }
          d.stack.count = left;
          continue;
        }
        if (this.world.solid(d.layer, ntx, nty)) continue;
      }
      d.x = nx;
      d.y = ny;
    }
    // o jogador também é levado pelas esteiras
    if (this.world.obj(p.layer, Math.floor(p.x), Math.floor(p.y)) === O.WEB && !p.dead) this.addStatus(p, 'slow', 0.4);
    if (p.layer === SURFACE && !p.dead && this.world.ground(SURFACE, Math.floor(p.x), Math.floor(p.y)) === G.CORRUPT_GROUND) {
      this.addStatus(p, 'corrupcao', 1.2);
      this.complete('corrupcao');
    }
    const under = CONV_DIR[this.world.obj(p.layer, Math.floor(p.x), Math.floor(p.y))];
    if (under && p.rollT <= 0 && !p.dead) moveBody(p, under[0] * 1.6 * dt, under[1] * 1.6 * dt, this.playerSolid);
  }

  private updateWavesAndHazards(dt: number) {
    const p = this.player;
    for (const w of this.waves) {
      w.r += w.speed * dt;
      if (w.hit || w.r < 0 || w.layer !== p.layer || p.dead) continue;
      if (Math.abs(Math.hypot(p.x - w.x, p.y - w.y) - w.r) < 0.45) {
        w.hit = true;
        if (p.invuln <= 0) this.damagePlayer(w.dmg, w.x, w.y);
        else this.floatText(p.x, p.y - 1, 'esquiva!', '#c0f0ff');
      }
    }
    this.waves = this.waves.filter((w) => w.r < w.max);
    for (const h of this.hazards) {
      h.t -= dt;
      if (h.t > 0) continue;
      this.burst(h.x, h.y, '#9a8a70', 16, 4, h.layer);
      this.sfx('break', h.x, h.y);
      if (h.layer === p.layer && Math.hypot(p.x - h.x, p.y - h.y) < h.r + p.r) this.damagePlayer(h.dmg, h.x, h.y);
      // o desmoronamento destrói partes da arena
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const tx = Math.floor(h.x) + dx;
          const ty = Math.floor(h.y) + dy;
          if (this.world.obj(h.layer, tx, ty) === O.PILLAR) this.world.setObj(h.layer, tx, ty, O.RUBBLE);
        }
    }
    this.hazards = this.hazards.filter((h) => h.t > 0);
  }

  private newBossState(over: Partial<BossState> = {}): BossState {
    return { phase: 1, shield: false, stun: 1.5, cd: 1, attack: 'none', t: 0, dirX: 0, dirY: 0, hitDone: false, thresholds: [], ringT: 0, plates: 0, plateHp: 0, regrown: false, summonT: 6, guardHits: 0, combo: 0, cx: 0, cy: 0, poolT: 0, enraged: false, collapseT: 0, ...over };
  }

  /** Chefes regionais despertam quando o jogador entra em seus domínios. */
  private updateBossTriggers() {
    const p = this.player;
    if (p.dead || this.guardian()) {
      const b = this.guardian();
      if (b?.echo) {
        if (p.layer !== b.layer || Math.hypot(p.x - b.boss!.cx, p.y - b.boss!.cy) > 40) this.dismissBoss(false);
        return;
      }
      if (b && b.def.id === 'soberano' && (p.layer !== SURFACE || Math.hypot(p.x - SANCTUARY.x, p.y - SANCTUARY.y) > SANCT_R + 10)) this.dismissBoss(false);
      if (b && b.def.id === 'tita' && (p.layer !== ABYSS || Math.hypot(p.x - TITAN_ARENA.x, p.y - TITAN_ARENA.y) > ARENA_R + 14)) this.dismissBoss(false);
      if (b && b.def.id === 'cavaleiro' && (p.layer !== SURFACE || Math.hypot(p.x - GUARANTEED_KEEP.x, p.y - GUARANTEED_KEEP.y) > KEEP_R + 16)) this.dismissBoss(false);
      if (b && b.def.id === 'matriarca' && (p.layer !== DEEP || Math.hypot(p.x - NEST.x, p.y - NEST.y) > 22)) this.dismissBoss(false);
      return;
    }
    if (p.layer === ABYSS && !this.titanDefeated && Math.hypot(p.x - TITAN_ARENA.x, p.y - TITAN_ARENA.y) < ARENA_R - 2) {
      const m = this.spawnMob(CREATURES.tita, TITAN_ARENA.x + 0.5, TITAN_ARENA.y + 2.5, ABYSS);
      m.boss = this.newBossState({ plates: 4, plateHp: 70, stun: 2 });
      this.bestiary.tita.seen = true;
      this.sfx('horn');
      this.toast('O chão treme... O Titã das Profundezas desperta! Quebre suas placas minerais.', '#ffb060');
      this.changed();
    }
    if (p.layer === SURFACE && !this.knightDefeated && Math.hypot(p.x - GUARANTEED_KEEP.x, p.y - GUARANTEED_KEEP.y) < 5) {
      const m = this.spawnMob(CREATURES.cavaleiro, GUARANTEED_KEEP.x + 0.5, GUARANTEED_KEEP.y + 3.5, SURFACE);
      m.boss = this.newBossState({ stun: 1.2 });
      this.bestiary.cavaleiro.seen = true;
      this.sfx('horn');
      this.toast('“Mais um que ousa profanar esta fortaleza.” O Cavaleiro Esquecido ergue a guarda.', '#c0c8e0');
      this.changed();
    }
    if (p.layer === SURFACE && this.sanctuaryOpen && !this.sovereignDefeated && Math.hypot(p.x - SANCTUARY.x, p.y - SANCTUARY.y) < 9) {
      const m = this.spawnMob(CREATURES.soberano, SANCTUARY.x + 0.5, SANCTUARY.y + 0.5, SURFACE);
      m.boss = this.newBossState({ thresholds: [0.66], stun: 2, cx: SANCTUARY.x + 0.5, cy: SANCTUARY.y + 0.5 });
      this.bestiary.soberano.seen = true;
      this.sfx('horn');
      this.toast('“Mais uma forja acesa... e mais uma que se apagará.” O Soberano da Corrupção se ergue do trono.', '#d080ff');
      this.changed();
    }
    this.updateFoci();
    if (p.layer === DEEP && this.time.day >= this.matriarchDay && Math.hypot(p.x - NEST.x, p.y - NEST.y) < 7) {
      const m = this.spawnMob(CREATURES.matriarca, NEST.x + 0.5, NEST.y + 0.5, DEEP);
      m.boss = this.newBossState({ stun: 1 });
      this.bestiary.matriarca.seen = true;
      this.sfx('horn');
      this.toast('Você invadiu o ninho! A Matriarca das Teias desce do teto.', '#e0c0ff');
      this.changed();
    }
  }

  private updateTitan(m: Mob, dt: number) {
    const b = m.boss!;
    const p = this.player;
    m.animT += dt;
    m.flash = Math.max(0, m.flash - dt);
    m.kbx = 0;
    m.kby = 0;
    b.phase = m.hp < m.maxHp * 0.5 ? 2 : 1;
    if (b.phase === 2 && !b.regrown) {
      b.regrown = true;
      b.plates = 3;
      b.plateHp = 70;
      b.attack = 'none';
      this.toast('O Titã se recobre de novas placas minerais!', '#ffd080');
      this.sfx('nexus', m.x, m.y);
    }
    const dx = p.x - m.x;
    const dy = p.y - m.y;
    const dist = Math.hypot(dx, dy) || 0.01;
    if (Math.abs(dx) > 0.2) m.facing = dx > 0 ? 1 : -1;
    if (b.stun > 0) {
      b.stun -= dt;
      return;
    }
    b.cd -= dt;
    if (b.attack === 'none') {
      if (dist > 2.6) {
        const sp = m.def.speed * (b.phase === 2 ? 1.3 : 1);
        moveBody(m, (dx / dist) * sp * dt, (dy / dist) * sp * dt, this.mobSolid(m.layer));
      }
      if (b.cd <= 0 && !p.dead && p.layer === m.layer) {
        const roll = this.rng.float();
        if (dist < 3.6 && roll < 0.5) [b.attack, b.t] = ['slam', b.phase === 2 ? 0.8 : 1];
        else if (roll < 0.78) [b.attack, b.t] = ['wave', 1];
        else [b.attack, b.t] = ['rockfall', 0.5];
      }
      return;
    }
    b.t -= dt;
    if (b.t > 0) return;
    if (b.attack === 'slam') {
      this.slamFx(m, 3.2);
      if (dist < 3.2 + p.r) this.damagePlayer(26, m.x, m.y);
      for (let yy = -3; yy <= 3; yy++)
        for (let xx = -3; xx <= 3; xx++) {
          const tx = Math.floor(m.x) + xx;
          const ty = Math.floor(m.y) + yy;
          if (Math.hypot(xx, yy) <= 3.2 && this.world.obj(m.layer, tx, ty) === O.PILLAR) this.world.setObj(m.layer, tx, ty, O.RUBBLE);
        }
      b.cd = b.phase === 2 ? 1.2 : 1.7;
    } else if (b.attack === 'wave') {
      this.waves.push({ x: m.x, y: m.y, r: m.r, speed: 6, max: 14, layer: m.layer, dmg: 20, hit: false });
      if (b.phase === 2) this.waves.push({ x: m.x, y: m.y, r: m.r - 3.5, speed: 6, max: 14, layer: m.layer, dmg: 20, hit: false });
      this.sfx('horn', m.x, m.y);
      b.cd = b.phase === 2 ? 1.6 : 2.1;
    } else if (b.attack === 'rockfall') {
      const n = b.phase === 2 ? 8 : 5;
      for (let i = 0; i < n; i++) {
        const ox = i === 0 ? 0 : (this.rng.float() - 0.5) * 7;
        const oy = i === 0 ? 0 : (this.rng.float() - 0.5) * 7;
        const tt = 1.1 + i * 0.12;
        this.hazards.push({ x: p.x + ox, y: p.y + oy, r: 1.3, t: tt, total: tt, dmg: 18, layer: m.layer });
      }
      b.cd = 1.8;
    }
    b.attack = 'none';
  }

  private updateMatriarch(m: Mob, dt: number) {
    const b = m.boss!;
    const p = this.player;
    m.animT += dt;
    m.flash = Math.max(0, m.flash - dt);
    m.kbx *= Math.exp(-9 * dt);
    m.kby *= Math.exp(-9 * dt);
    b.phase = m.hp < m.maxHp * 0.5 ? 2 : 1;
    if (b.attack === 'charging') return this.bossCharge(m, dt);
    const dx = p.x - m.x;
    const dy = p.y - m.y;
    const dist = Math.hypot(dx, dy) || 0.01;
    if (Math.abs(dx) > 0.2) m.facing = dx > 0 ? 1 : -1;
    if (b.stun > 0) {
      b.stun -= dt;
      return;
    }
    b.summonT -= dt;
    if (b.summonT <= 0) {
      b.summonT = b.phase === 2 ? 9 : 13;
      const near = this.mobs.filter((x) => x.def.id === 'aranha' && Math.hypot(x.x - m.x, x.y - m.y) < 14).length;
      for (let i = 0; i < Math.min(2, 4 - near); i++) {
        const a = this.rng.float() * Math.PI * 2;
        const sx = m.x + Math.cos(a) * 1.5;
        const sy = m.y + Math.sin(a) * 1.5;
        if (!overlapsSolid(sx, sy, 0.38, this.mobSolid(m.layer))) this.spawnMob(CREATURES.aranha, sx, sy, m.layer);
      }
      this.floatText(m.x, m.y - 1.6, 'filhotes!', '#e0c0ff', m.layer);
    }
    b.cd -= dt;
    if (b.attack === 'none') {
      const sp = m.def.speed * (b.phase === 2 ? 1.25 : 1);
      const solid = this.mobSolid(m.layer);
      if (dist > 5) moveBody(m, ((dx / dist) * sp + m.kbx) * dt, ((dy / dist) * sp + m.kby) * dt, solid);
      else if (dist < 3) moveBody(m, ((-dx / dist) * sp + m.kbx) * dt, ((-dy / dist) * sp + m.kby) * dt, solid);
      else moveBody(m, ((-dy / dist) * sp * 0.6 + m.kbx) * dt, ((dx / dist) * sp * 0.6 + m.kby) * dt, solid);
      if (b.cd <= 0 && !p.dead && p.layer === m.layer) {
        if (this.rng.chance(0.55)) [b.attack, b.t] = ['volley', 0.6];
        else {
          [b.attack, b.t] = ['charge', 0.55];
          b.dirX = dx / dist;
          b.dirY = dy / dist;
        }
      }
      return;
    }
    b.t -= dt;
    if (b.attack === 'charge' && b.t > 0) {
      b.dirX = dx / dist;
      b.dirY = dy / dist;
    }
    if (b.t > 0) return;
    if (b.attack === 'volley') {
      const n = b.phase === 2 ? 9 : 5;
      const base = Math.atan2(dy, dx);
      for (let i = 0; i < n; i++) {
        const a = base + (i - (n - 1) / 2) * (1.1 / n);
        this.spawnProjectile({ x: m.x, y: m.y, vx: Math.cos(a) * 7, vy: Math.sin(a) * 7, layer: m.layer, dmg: 10, kb: 2, crit: false, from: 'mob', life: 1.6, web: true, status: { id: 'root', duration: 1.2 } });
      }
      this.sfx('bow', m.x, m.y);
      b.attack = 'none';
      b.cd = b.phase === 2 ? 1 : 1.4;
    } else if (b.attack === 'charge') {
      b.attack = 'charging';
      b.t = 0.5;
      b.hitDone = false;
    }
  }

  evolveForge3(): boolean {
    if (!this.forge.active || this.forge.level !== 2 || !this.inventory.remove('nucleo_tita', 1)) return false;
    this.forge.level = 3;
    this.forge.nexusMax = 700;
    this.forge.nexusHp = 700;
    this.towerTimer = 0;
    const n = this.nexusCenter();
    this.burst(n.x, n.y, '#ffb040', 100, 8, SURFACE);
    this.sfx('nexus');
    this.complete('forja3');
    this.toast('Forja Arcana! A Forja agora manipula materiais mágicos avançados: joias especializadas e influência do Nexus ainda maior.', '#ffc070');
    this.changed();
    return true;
  }

  // ---------- Ato IV: a era da magia ----------
  /** Raio encadeado (torre de raios e Chakram da Tempestade). */
  chainLightning(x: number, y: number, layer: number, dmg: number, jumps: number, exclude: number | null) {
    let cx = x;
    let cy = y;
    const hit = new Set<number>(exclude !== null ? [exclude] : []);
    for (let i = 0; i < jumps; i++) {
      let best: Mob | null = null;
      let bd = i === 0 && exclude === null ? 8 : 3.5;
      for (const m of this.mobs) {
        if (m.layer !== layer || !m.def.hostile || hit.has(m.uid)) continue;
        const d = Math.hypot(m.x - cx, m.y - cy);
        if (d < bd) {
          bd = d;
          best = m;
        }
      }
      if (!best) break;
      hit.add(best.uid);
      this.bolts.push({ x1: cx, y1: cy, x2: best.x, y2: best.y - 0.3, t: 0.18, layer });
      this.damageMob(best, dmg, 0, 0, { tower: true });
      this.addStatus(best, 'slow', 0.6);
      cx = best.x;
      cy = best.y;
    }
    if (hit.size > (exclude !== null ? 1 : 0)) this.sfx('crit', x, y);
  }

  /** Munição aceita por cada torre: [item, disparos por unidade], em ordem de preferência. */
  towerAmmoTypes(id: number): [string, number][] {
    if (id === O.STORM_TOWER) return [['po_arcano', 4], ['cristal_magico', 12]];
    if (id === O.FIRE_TOWER) return [['carvao', 3], ['flecha', 1]];
    return [['flecha', 1]];
  }

  static readonly TOWER_CAP = 60;

  /** Carrega a torre a partir de um baú vizinho (ou da rede do Armazém Rúnico). */
  private restockTower(t: { x: number; y: number; id: number }) {
    const key = `${t.x},${t.y}`;
    let ammo = this.towerAmmo.get(key) ?? 0;
    if (ammo >= Game.TOWER_CAP - 10) return;
    const sources: (ItemStack | null)[][] = [];
    const adj = this.adjacentChest(t.x, t.y);
    if (adj) sources.push(adj);
    if (this.storageActive()) sources.push(...this.networkChests());
    for (const [id, per] of this.towerAmmoTypes(t.id)) {
      for (const src of sources) {
        const inv = this.chestInv(src);
        const want = Math.ceil((Game.TOWER_CAP - ammo) / per);
        const take = Math.min(want, inv.count(id));
        if (take <= 0) continue;
        inv.remove(id, take);
        ammo += take * per;
        if (ammo >= Game.TOWER_CAP - per) break;
      }
    }
    this.towerAmmo.set(key, Math.min(Game.TOWER_CAP + 12, ammo));
  }

  /** Abastecer manualmente com o que estiver no inventário. */
  private feedTower(x: number, y: number, id: number) {
    const key = `${x},${y}`;
    let ammo = this.towerAmmo.get(key) ?? 0;
    let used = '';
    for (const [it, per] of this.towerAmmoTypes(id)) {
      const take = Math.min(Math.ceil((Game.TOWER_CAP - ammo) / per), this.inventory.count(it));
      if (take <= 0) continue;
      this.inventory.remove(it, take);
      ammo += take * per;
      used = `${take} ${item(it).name.toLowerCase()}`;
      if (ammo >= Game.TOWER_CAP) break;
    }
    if (!used) {
      const names = this.towerAmmoTypes(id).map(([it]) => item(it).name.toLowerCase()).join(' ou ');
      this.toast(ammo >= Game.TOWER_CAP ? 'A torre já está cheia.' : `Sem munição no inventário (${names}).`, '#ffb060');
      return;
    }
    this.towerAmmo.set(key, ammo);
    this.sfx('clink', x + 0.5, y + 0.5);
    this.toast(`Torre abastecida com ${used} (${ammo} disparos).`, '#d0e0a0');
    this.changed();
  }

  towerAmmoAt(x: number, y: number): number {
    return this.towerAmmo.get(`${x},${y}`) ?? 0;
  }

  /** Torres de todos os tipos ao alcance de um inimigo. */
  private fireTower(t: { x: number; y: number; cd: number; id: number }) {
    const range = t.id === O.STORM_TOWER ? 8 : 7.5;
    let best: Mob | null = null;
    let bd = range;
    for (const m of this.mobs) {
      if (m.layer !== SURFACE || !m.def.hostile || m.tamed) continue;
      const d = Math.hypot(m.x - t.x - 0.5, m.y - t.y - 0.5);
      if (d < bd) {
        bd = d;
        best = m;
      }
    }
    if (!best) return;
    const key = `${t.x},${t.y}`;
    const ammo = this.towerAmmo.get(key) ?? 0;
    if (ammo <= 0) {
      t.cd = 2.5;
      this.floatText(t.x + 0.5, t.y - 1, 'sem munição', '#ff9060', SURFACE);
      return;
    }
    this.towerAmmo.set(key, ammo - 1);
    const a = Math.atan2(best.y - t.y - 0.5, best.x - t.x - 0.5);
    const base = { x: t.x + 0.5 + Math.cos(a) * 0.85, y: t.y + 0.5 + Math.sin(a) * 0.85, layer: SURFACE, kb: 3, crit: false, from: 'tower' as const, life: 1, web: false };
    if (t.id === O.STORM_TOWER) {
      this.chainLightning(t.x + 0.5, t.y - 0.4, SURFACE, 16, 3, null);
      t.cd = 2.2;
    } else if (t.id === O.FIRE_TOWER) {
      this.spawnProjectile({ ...base, vx: Math.cos(a) * 10, vy: Math.sin(a) * 10, dmg: 14, essence: 'salamandra' });
      t.cd = 1.6;
    } else if (t.id === O.ICE_TOWER) {
      this.spawnProjectile({ ...base, vx: Math.cos(a) * 13, vy: Math.sin(a) * 13, dmg: 8, slow: true });
      t.cd = 1.1;
    } else {
      this.spawnProjectile({ ...base, vx: Math.cos(a) * 14, vy: Math.sin(a) * 14, dmg: 9 });
      t.cd = 1.2;
    }
  }

  /** Rede do Armazém Rúnico: inventário + baús na influência do Nexus. */
  storageActive(): boolean {
    return this.forge.level >= 4 && [...this.machines.values()].some((m) => m.id === O.STORAGE && m.status !== 'off');
  }

  private networkChests(): (ItemStack | null)[][] {
    const out: (ItemStack | null)[][] = [];
    for (const [key, slots] of this.world.chests) {
      const [l, xs, ys] = key.split(':').map(Number);
      if (l !== SURFACE || this.world.obj(SURFACE, xs, ys) !== O.CHEST || !this.inNexusRadius(xs + 0.5, ys + 0.5)) continue;
      out.push(slots);
    }
    return out;
  }

  craftSource(): ItemSource {
    const p = this.player;
    if (!this.storageActive() || !this.inNexusRadius(p.x, p.y, p.layer)) return this.inventory;
    const invs = [this.inventory, ...this.networkChests().map((c) => this.chestInv(c))];
    return {
      count: (id) => invs.reduce((n, inv) => n + inv.count(id), 0),
      removeAll: (costs, times = 1) => {
        if (!costs.every((c) => invs.reduce((n, inv) => n + inv.count(c.id), 0) >= c.count * times)) return false;
        for (const c of costs) {
          let need = c.count * times;
          for (const inv of invs) {
            const k = Math.min(need, inv.count(c.id));
            if (k > 0) inv.remove(c.id, k);
            need -= k;
            if (need <= 0) break;
          }
        }
        return true;
      },
    };
  }

  /** Quantidade disponível para fabricação (inclui a rede de baús). */
  itemCount(id: string) {
    return this.craftSource().count(id);
  }

  canEvolveForge4(): boolean {
    return this.forge.active && this.forge.level === 3 && this.inventory.hasAll(FORGE4_COST);
  }

  evolveForge4(): boolean {
    if (!this.canEvolveForge4() || !this.inventory.removeAll(FORGE4_COST)) return false;
    this.forge.level = 4;
    this.forge.nexusMax = 900;
    this.forge.nexusHp = 900;
    this.towerTimer = 0;
    const n = this.nexusCenter();
    this.burst(n.x, n.y, '#a0f0ff', 120, 8, SURFACE);
    this.sfx('nexus');
    this.complete('forja4');
    this.toast('Forja Etérea! Mithril, torres elementais, automação avançada e equipamentos especiais liberados.', '#a0f0ff');
    this.changed();
    return true;
  }

  /** Focos de Corrupção próximos viram criaturas; cada foco convoca reforços. */
  private updateFoci() {
    const p = this.player;
    if (p.layer !== SURFACE || p.dead) return;
    const pcx = Math.floor(p.x / CHUNK);
    const pcy = Math.floor(p.y / CHUNK);
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const f = this.world.gen.focusFor(pcx + dx, pcy + dy);
        if (!f) continue;
        const key = `${f.x},${f.y}`;
        if (this.destroyedFoci.has(key) || Math.hypot(f.x - p.x, f.y - p.y) > 26) continue;
        if (this.mobs.some((m) => m.focusKey === key)) continue;
        const m = this.spawnMob(CREATURES.foco, f.x + 0.5, f.y + 0.5, SURFACE);
        m.focusKey = key;
      }
    for (const m of this.mobs) {
      if (!m.focusKey || Math.hypot(m.x - p.x, m.y - p.y) > 11) continue;
      m.stateT -= 0.5;
      if (m.stateT > 0) continue;
      m.stateT = 9;
      const minions = this.mobs.filter((x) => x.def.family === 'Corrompidos' && !x.focusKey && Math.hypot(x.x - m.x, x.y - m.y) < 14).length;
      if (minions >= 5) continue;
      const def = this.rng.chance(0.5) ? CREATURES.javaporco_corrompido : CREATURES.espectro;
      const a = this.rng.float() * Math.PI * 2;
      const sx = m.x + Math.cos(a) * 1.8;
      const sy = m.y + Math.sin(a) * 1.8;
      if (!overlapsSolid(sx, sy, def.radius, this.mobSolid(SURFACE))) this.spawnMob(def, sx, sy, SURFACE);
      this.burst(m.x, m.y, '#b040d0', 12, 3, SURFACE);
    }
  }

  private onFocusDestroyed(m: Mob) {
    this.destroyedFoci.add(m.focusKey!);
    // a terra ao redor é purificada
    const fx = Math.floor(m.x);
    const fy = Math.floor(m.y);
    for (let dy = -5; dy <= 5; dy++)
      for (let dx = -5; dx <= 5; dx++) {
        if (Math.hypot(dx, dy) > 5) continue;
        if (this.world.ground(SURFACE, fx + dx, fy + dy) === G.CORRUPT_GROUND) this.world.setGround(SURFACE, fx + dx, fy + dy, G.GRASS);
        if (this.world.obj(SURFACE, fx + dx, fy + dy) === O.DEAD_TREE) this.world.setObj(SURFACE, fx + dx, fy + dy, O.TREE);
      }
    this.burst(m.x, m.y, '#f0f0ff', 60, 6, SURFACE);
    this.sfx('nexus', m.x, m.y);
    const n = this.destroyedFoci.size;
    this.toast(`Foco de Corrupção purificado! (${n}/3)`, '#e0d0ff');
    if (n >= 3) this.complete('focos');
  }

  private updateKnight(m: Mob, dt: number) {
    const b = m.boss!;
    const p = this.player;
    m.animT += dt;
    m.flash = Math.max(0, m.flash - dt);
    m.kbx *= Math.exp(-9 * dt);
    m.kby *= Math.exp(-9 * dt);
    b.phase = m.hp < m.maxHp * 0.5 ? 2 : 1;
    if (b.attack === 'charging') return this.bossCharge(m, dt);
    const dx = p.x - m.x;
    const dy = p.y - m.y;
    const dist = Math.hypot(dx, dy) || 0.01;
    if (b.stun > 0) {
      b.stun -= dt;
      return;
    }
    // a guarda sempre encara o jogador (exceto durante os golpes)
    if (b.attack === 'none') {
      b.dirX = dx / dist;
      b.dirY = dy / dist;
      if (Math.abs(dx) > 0.2) m.facing = dx > 0 ? 1 : -1;
    }
    // contra-ataque se a guarda for testada demais
    if (b.guardHits >= 3 && b.attack === 'none') {
      b.guardHits = 0;
      [b.attack, b.t, b.combo] = ['slash', 0.25, 1];
      this.floatText(m.x, m.y - 1.6, 'contra-ataque!', '#ff8080', m.layer);
    }
    b.cd -= dt;
    if (b.attack === 'none') {
      const sp = m.def.speed * (b.phase === 2 ? 1.2 : 1);
      if (dist > 2) moveBody(m, ((dx / dist) * sp + m.kbx) * dt, ((dy / dist) * sp + m.kby) * dt, this.mobSolid(m.layer));
      if (b.cd <= 0 && !p.dead && p.layer === m.layer) {
        const roll = this.rng.float();
        if (dist < 3 && roll < 0.6) [b.attack, b.t, b.combo] = ['slash', 0.55, b.phase === 2 ? 3 : 2];
        else if (roll < 0.8) [b.attack, b.t] = ['swordwave', 0.6];
        else [b.attack, b.t] = ['charge', 0.5];
      }
      return;
    }
    b.t -= dt;
    if (b.t > 0) return;
    if (b.attack === 'slash') {
      // arco de 120° à frente
      const a = Math.atan2(b.dirY, b.dirX);
      const pa = Math.atan2(dy, dx);
      if (dist < 2.4 + p.r && Math.abs(angleDiff(pa, a)) < 1.05) this.damagePlayer(m.def.damage, m.x, m.y);
      for (let i = 0; i < 10; i++) {
        const aa = a - 1 + (i / 9) * 2;
        this.particles.push({ x: m.x + Math.cos(aa) * 1.8, y: m.y + Math.sin(aa) * 1.8, vx: Math.cos(aa) * 2, vy: Math.sin(aa) * 2, life: 0.25, max: 0.25, color: '#e0e8ff', size: 2, layer: m.layer });
      }
      this.sfx('swing', m.x, m.y);
      b.combo--;
      if (b.combo > 0) {
        b.t = b.phase === 2 ? 0.35 : 0.45;
        b.dirX = dx / dist;
        b.dirY = dy / dist;
        return;
      }
      b.attack = 'none';
      b.cd = 1.1;
      b.stun = 0.7; // janela para revidar
    } else if (b.attack === 'swordwave') {
      const a = Math.atan2(dy, dx);
      for (const off of b.phase === 2 ? [-0.25, 0, 0.25] : [0]) {
        this.spawnProjectile({ x: m.x, y: m.y, vx: Math.cos(a + off) * 8, vy: Math.sin(a + off) * 8, layer: m.layer, dmg: 16, kb: 4, crit: false, from: 'mob', life: 1.5, web: false });
      }
      this.sfx('throw', m.x, m.y);
      b.attack = 'none';
      b.cd = 1.3;
      b.stun = 0.4;
    } else if (b.attack === 'charge') {
      b.attack = 'charging';
      b.t = 0.45;
      b.hitDone = false;
    }
  }

  /** Bloqueio da guarda do Cavaleiro: golpes vindos da frente são aparados. */
  private knightBlocks(m: Mob, kbx: number, kby: number): boolean {
    const b = m.boss;
    if (!b || m.def.id !== 'cavaleiro' || b.attack !== 'none' || b.stun > 0) return false;
    const len = Math.hypot(kbx, kby);
    if (len < 0.01) {
      // projéteis/efeitos sem direção: bloqueia se o jogador estiver à frente
      const p = this.player;
      return (p.x - m.x) * b.dirX + (p.y - m.y) * b.dirY > 0;
    }
    return (kbx / len) * b.dirX + (kby / len) * b.dirY < -0.2;
  }

  // ---------- Ato V: o destino de Avarra ----------
  /** Viagem rápida (Âncora do Nexus) e mudanças de região. */
  travelTo(layer: number, x: number, y: number) {
    const p = this.player;
    this.dismissBoss(false);
    this.failTrial('Você se afastou do altar. A Provação foi interrompida.');
    this.mobs = this.mobs.filter((m) => this.persistent(m));
    this.projectiles = [];
    this.thrown = [];
    p.layer = layer;
    p.x = x;
    p.y = y;
    this.cam.x = x;
    this.cam.y = y;
    this.burst(x, y, '#80e0ff', 30, 4, layer);
    this.sfx('nexus');
    this.changed();
  }

  travelToAnchor(): boolean {
    if (!this.anchor || this.world.obj(this.anchor.layer, this.anchor.x, this.anchor.y) !== O.WAYSTONE) return false;
    this.travelTo(this.anchor.layer, this.anchor.x + 0.5, this.anchor.y + 1.5);
    this.setPanel('none');
    return true;
  }

  private placeAnchor(layer: number, x: number, y: number) {
    const old = this.anchor;
    if (old && (old.x !== x || old.y !== y || old.layer !== layer) && this.world.obj(old.layer, old.x, old.y) === O.WAYSTONE) {
      this.world.setObj(old.layer, old.x, old.y, O.NONE);
      this.inventory.add({ id: 'ancora_nexus', count: 1 });
      this.toast('A âncora anterior foi recolhida.', '#a0d0ff');
    }
    this.anchor = { layer, x, y };
    this.complete('ancora');
    this.toast('Âncora posicionada: use o Nexus para viajar até aqui, e a âncora para voltar à Forja.', '#80e0ff');
  }

  // --- Provações dos Altares Ancestrais ---
  private altarInfo(layer: number, x: number, y: number) {
    if (layer === SURFACE && x === ALTAR_CRYSTAL.x && y === ALTAR_CRYSTAL.y) return { key: 'altar_cristal', artifact: 'artefato_cristal', essence: 'fenix', pool: ['golem', 'javaporco', 'arqueiro_goblin'] };
    if (layer === ABYSS && x === ALTAR_ABYSS.x && y === ALTAR_ABYSS.y) return { key: 'altar_abismo', artifact: 'artefato_abismo', essence: 'dragao', pool: ['salamandra', 'esqueleto', 'golem'] };
    if (layer === SURFACE && x === ALTAR_CORRUPT.x && y === ALTAR_CORRUPT.y) return { key: 'altar_corrupcao', artifact: 'artefato_corrupcao', essence: 'vazio', pool: ['javaporco_corrompido', 'espectro', 'esqueleto'] };
    return null;
  }

  startTrial(layer: number, x: number, y: number) {
    const info = this.altarInfo(layer, x, y);
    if (!info) return;
    if (this.altarsDone.has(info.key)) return this.toast('O altar está em silêncio. Esta Provação já foi superada.', '#c0b0a0');
    if (this.trial) return;
    this.trial = { ...info, x: x + 0.5, y: y + 0.5, layer, wave: 0, pause: 1.5 };
    this.sfx('horn');
    this.toast('A Provação começa! Sobreviva a três ondas de guardiões.', '#ffd080');
    this.changed();
  }

  private failTrial(msg: string) {
    if (!this.trial) return;
    this.mobs = this.mobs.filter((m) => !m.trial);
    this.trial = null;
    this.toast(msg, '#ff9070');
  }

  private updateTrial(dt: number) {
    const t = this.trial;
    if (!t) return;
    const p = this.player;
    if (p.dead) return this.failTrial('Você caiu. A Provação foi interrompida — tente novamente.');
    if (p.layer !== t.layer || Math.hypot(p.x - t.x, p.y - t.y) > 24) return this.failTrial('Você se afastou do altar. A Provação foi interrompida.');
    if (this.mobs.some((m) => m.trial)) return;
    t.pause -= dt;
    if (t.pause > 0) return;
    if (t.wave >= 3) {
      this.altarsDone.add(t.key);
      this.world.setObj(t.layer, Math.floor(t.x), Math.floor(t.y), O.ALTAR_DONE);
      this.spawnDrop(t.x, t.y + 1, t.layer, { id: t.artifact, count: 1 });
      this.spawnDrop(t.x, t.y + 1, t.layer, { id: essenceItemId(t.essence), count: 1 });
      this.burst(t.x, t.y, '#ffe080', 60, 6, t.layer);
      this.complete(t.key);
      this.sfx('victory');
      this.toast(`Provação superada! ${item(t.artifact).name} e ${ESSENCES[t.essence].name} são seus.`, '#ffe080');
      this.trial = null;
      this.changed();
      return;
    }
    t.wave++;
    const n = [4, 6, 8][t.wave - 1];
    for (let i = 0; i < n; i++) {
      const def = CREATURES[t.pool[(i + t.wave) % t.pool.length]];
      for (let k = 0; k < 12; k++) {
        const a = this.rng.float() * Math.PI * 2;
        const x = t.x + Math.cos(a) * (5 + this.rng.float() * 3);
        const y = t.y + Math.sin(a) * (5 + this.rng.float() * 3);
        if (overlapsSolid(x, y, def.radius, this.mobSolid(t.layer))) continue;
        const m = this.spawnMob(def, x, y, t.layer);
        m.trial = true;
        m.hp = m.maxHp = Math.round(m.maxHp * 1.4);
        break;
      }
    }
    t.pause = 2;
    this.toast(`Onda ${t.wave} de 3!`, '#ffb060');
    this.changed();
  }

  // --- Forja Primordial e Santuário ---
  canEvolveForge5(): boolean {
    return this.forge.active && this.forge.level === 4 && this.inventory.hasAll(FORGE5_COST);
  }

  evolveForge5(): boolean {
    if (!this.canEvolveForge5() || !this.inventory.removeAll(FORGE5_COST)) return false;
    this.forge.level = 5;
    this.forge.nexusMax = 1200;
    this.forge.nexusHp = 1200;
    this.towerTimer = 0;
    const n = this.nexusCenter();
    this.burst(n.x, n.y, '#ffe8a0', 160, 9, SURFACE);
    this.sfx('nexus');
    this.complete('forja5');
    this.toast('Forja Primordial! Os três artefatos despertam o Nexus por inteiro. Equipamentos finais e a Chave do Santuário liberados.', '#ffe8a0');
    this.changed();
    return true;
  }

  private openSanctuary() {
    if (this.sanctuaryOpen) return;
    if (!this.inventory.remove('chave_santuario', 1)) {
      this.toast('O portão está selado. É preciso a Chave do Santuário, forjada na Forja Primordial.', '#ffd070');
      return;
    }
    for (let y = SANCTUARY.y - SANCT_R - 2; y <= SANCTUARY.y - SANCT_R + 1; y++)
      for (let x = SANCTUARY.x - 1; x <= SANCTUARY.x + 1; x++) if (this.world.obj(SURFACE, x, y) === O.SANCT_GATE) this.world.setObj(SURFACE, x, y, O.NONE);
    this.sanctuaryOpen = true;
    this.burst(SANCTUARY.x + 0.5, SANCTUARY.y - SANCT_R, '#ffe080', 60, 6, SURFACE);
    this.sfx('nexus');
    this.complete('santuario');
    this.toast('O portão do Santuário se abre. Algo antigo desperta lá dentro.', '#ffe080');
  }

  // --- Soberano da Corrupção ---
  private updateSovereign(m: Mob, dt: number) {
    const b = m.boss!;
    const p = this.player;
    m.animT += dt;
    m.flash = Math.max(0, m.flash - dt);
    m.kbx = 0;
    m.kby = 0;
    const frac = m.hp / m.maxHp;
    const cx = b.cx;
    const cy = b.cy;
    if (frac <= 0.66 && b.thresholds.length) {
      b.thresholds.shift();
      b.shield = true;
      b.attack = 'none';
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        this.spawnMob(CREATURES.pilar_corrupcao, cx + Math.cos(a) * 8, cy + Math.sin(a) * 8, m.layer);
      }
      b.poolT = 0;
      this.toast('O Soberano corrompe a arena e se protege! Destrua os quatro Pilares de Corrupção.', '#d080ff');
      this.sfx('horn', m.x, m.y);
    }
    if (frac <= 0.33 && !b.enraged) {
      b.enraged = true;
      b.collapseT = 3;
      this.toast('O Colapso começa! O Santuário treme.', '#ff8080');
      this.sfx('horn', m.x, m.y);
    }
    b.phase = frac > 0.66 ? 1 : 2;
    // poças de energia corrompida (fase 2+)
    if (!b.thresholds.length) {
      b.poolT -= dt;
      if (b.poolT <= 0) {
        b.poolT = 12;
        this.pools = this.pools.filter((x) => x.layer !== m.layer);
        for (let i = 0; i < (b.enraged ? 8 : 6); i++) {
          const a = this.rng.float() * Math.PI * 2;
          const r = 2 + this.rng.float() * (SANCT_R - 3);
          this.pools.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, r: 1.6, t: 12, layer: m.layer });
        }
      }
    }
    if (b.shield) {
      if (!this.mobs.some((x) => x.def.id === 'pilar_corrupcao')) {
        b.shield = false;
        b.stun = 4;
        this.toast('Os pilares caíram! O Soberano está atordoado e vulnerável.', '#ffe080');
        this.burst(m.x, m.y, '#d080ff', 40, 5, m.layer);
      }
    }
    if (b.enraged) {
      b.collapseT -= dt;
      if (b.collapseT <= 0) {
        b.collapseT = 10;
        this.waves.push({ x: m.x, y: m.y, r: m.r, speed: 6.5, max: 16, layer: m.layer, dmg: 22, hit: false });
        this.waves.push({ x: m.x, y: m.y, r: m.r - 4, speed: 6.5, max: 16, layer: m.layer, dmg: 22, hit: false });
        for (let i = 0; i < 5; i++) {
          const tt = 1.2 + i * 0.15;
          this.hazards.push({ x: p.x + (this.rng.float() - 0.5) * 6, y: p.y + (this.rng.float() - 0.5) * 6, r: 1.4, t: tt, total: tt, dmg: 20, layer: m.layer });
        }
        this.sfx('horn', m.x, m.y);
      }
    }
    const dx = p.x - m.x;
    const dy = p.y - m.y;
    const dist = Math.hypot(dx, dy) || 0.01;
    if (Math.abs(dx) > 0.2) m.facing = dx > 0 ? 1 : -1;
    if (b.stun > 0) {
      b.stun -= dt;
      return;
    }
    const speedMul = b.enraged ? 1.4 : 1;
    b.cd -= dt * speedMul;
    if (b.attack === 'none') {
      // paira mantendo distância
      const want = dist > 5 ? 1 : dist < 3.5 ? -1 : 0;
      if (want) moveBody(m, (dx / dist) * want * m.def.speed * dt, (dy / dist) * want * m.def.speed * dt, () => false);
      // não sai da arena
      const off = Math.hypot(m.x - cx, m.y - cy);
      if (off > SANCT_R - 2) {
        m.x = cx + ((m.x - cx) / off) * (SANCT_R - 2);
        m.y = cy + ((m.y - cy) / off) * (SANCT_R - 2);
      }
      if (b.cd <= 0 && !p.dead && p.layer === m.layer) {
        const roll = this.rng.float();
        if (dist < 3 && roll < 0.4) [b.attack, b.t] = ['slam', 0.8];
        else if (roll < 0.35) [b.attack, b.t] = ['orbs', 0.6];
        else if (roll < 0.65) [b.attack, b.t] = ['beam', 0.3];
        else if (roll < 0.8 && b.phase >= 2) [b.attack, b.t] = ['blink', 0.4];
        else [b.attack, b.t] = ['summon', 0.6];
      }
      return;
    }
    b.t -= dt * speedMul;
    if (b.t > 0) return;
    switch (b.attack) {
      case 'slam':
        this.slamFx(m, 3);
        if (dist < 3 + p.r) this.damagePlayer(24, m.x, m.y);
        b.cd = 1.2;
        break;
      case 'orbs': {
        const n = b.enraged ? 5 : 3;
        const base = Math.atan2(dy, dx);
        for (let i = 0; i < n; i++) {
          const a = base + (i - (n - 1) / 2) * 0.5;
          this.spawnProjectile({ x: m.x, y: m.y - 0.5, vx: Math.cos(a) * 4.5, vy: Math.sin(a) * 4.5, layer: m.layer, dmg: 14, kb: 2, crit: false, from: 'mob', life: 4.5, web: false, homing: 2.2 });
        }
        this.sfx('essence', m.x, m.y);
        b.cd = 1.3;
        break;
      }
      case 'beam': {
        const n = b.enraged ? 3 : 2;
        const base = Math.atan2(dy, dx) + 0.6;
        for (let i = 0; i < n; i++) {
          const a = base + (i * Math.PI * 2) / n;
          this.beams.push({ x: m.x, y: m.y, a, len: 13, t: 0, tele: 1, dur: 2.4, rot: (this.rng.chance(0.5) ? 1 : -1) * 0.8, dmg: 18, layer: m.layer, hitCd: 0, owner: m.uid });
        }
        b.cd = 3;
        break;
      }
      case 'blink': {
        const a = this.rng.float() * Math.PI * 2;
        const r = 4 + this.rng.float() * 5;
        this.burst(m.x, m.y, '#9040ff', 25, 4, m.layer);
        m.x = cx + Math.cos(a) * r;
        m.y = cy + Math.sin(a) * r;
        this.burst(m.x, m.y, '#9040ff', 25, 4, m.layer);
        this.sfx('throw', m.x, m.y);
        b.cd = 0.5;
        break;
      }
      case 'summon': {
        const near = this.mobs.filter((x) => (x.def.id === 'javaporco_corrompido' || x.def.id === 'espectro') && Math.hypot(x.x - m.x, x.y - m.y) < 16).length;
        for (let i = 0; i < Math.min(2, 4 - near); i++) {
          const def = this.rng.chance(0.5) ? CREATURES.javaporco_corrompido : CREATURES.espectro;
          const a = this.rng.float() * Math.PI * 2;
          this.spawnMob(def, m.x + Math.cos(a) * 2, m.y + Math.sin(a) * 2, m.layer);
        }
        this.floatText(m.x, m.y - 2, 'criaturas!', '#d080ff', m.layer);
        b.cd = 1.4;
        break;
      }
    }
    b.attack = 'none';
  }

  private updateBeamsAndPools(dt: number) {
    const p = this.player;
    for (const bm of this.beams) {
      bm.t += dt;
      const owner = this.mobs.find((m) => m.uid === bm.owner);
      if (owner) {
        bm.x = owner.x;
        bm.y = owner.y;
      }
      if (bm.t < bm.tele) continue;
      bm.a += bm.rot * dt;
      bm.hitCd -= dt;
      if (bm.layer !== p.layer || p.dead || bm.hitCd > 0) continue;
      const ex = bm.x + Math.cos(bm.a) * bm.len;
      const ey = bm.y + Math.sin(bm.a) * bm.len;
      if (pointSegment(p.x, p.y, bm.x, bm.y, ex, ey).d < 0.55) {
        bm.hitCd = 0.6;
        this.damagePlayer(bm.dmg, bm.x, bm.y);
      }
    }
    this.beams = this.beams.filter((bm) => bm.t < bm.tele + bm.dur && this.mobs.some((m) => m.uid === bm.owner));
    for (const pl of this.pools) {
      pl.t -= dt;
      if (pl.layer === p.layer && !p.dead && Math.hypot(p.x - pl.x, p.y - pl.y) < pl.r) this.damagePlayer(6, pl.x, pl.y);
    }
    this.pools = this.pools.filter((pl) => pl.t > 0);
  }

  // --- Pós-jogo: Ecos fortalecidos ---
  echoAvailable(): { id: string; name: string }[] {
    if (!this.campaignComplete) return [];
    const out: { id: string; name: string }[] = [];
    if (this.bossDefeated) out.push({ id: 'guardiao', name: 'Guardião do Nexus' });
    if (this.matriarchDay > 0) out.push({ id: 'matriarca', name: 'Matriarca das Teias' });
    if (this.titanDefeated) out.push({ id: 'tita', name: 'Titã das Profundezas' });
    if (this.knightDefeated) out.push({ id: 'cavaleiro', name: 'Cavaleiro Esquecido' });
    out.push({ id: 'soberano', name: 'Soberano da Corrupção' });
    return out;
  }

  summonEcho(id: string): boolean {
    if (!this.echoAvailable().some((e) => e.id === id) || this.guardian() || !this.inventory.remove('po_arcano', 5)) return false;
    const n = this.nexusCenter();
    const x = n.x;
    const y = n.y + 7;
    const m = this.spawnMob(CREATURES[id], x, y, SURFACE);
    m.echo = true;
    m.hp = m.maxHp = Math.round(m.maxHp * 1.8);
    m.boss = this.newBossState({
      thresholds: id === 'guardiao' ? [0.66, 0.33] : id === 'soberano' ? [0.66] : [],
      plates: id === 'tita' ? 4 : 0, plateHp: 70, cx: x, cy: y,
    });
    this.setPanel('none');
    this.sfx('horn');
    this.toast(`O Eco de ${m.def.name} toma forma, mais forte do que nunca!`, '#ff90c0');
    this.changed();
    return true;
  }

  // ---------- Acampamentos goblins ----------
  /** acampamentos já limpos (chave "x,y" do centro) */
  campsCleared = new Set<string>();
  /** guardas vivos por acampamento */
  private campGuards = new Map<string, Set<number>>();
  private campTimer = 0;

  campRank(cx: number, cy: number): number {
    const d = Math.hypot(cx - SPAWN.x, cy - SPAWN.y);
    return Math.min(3, Math.floor(d / 140) + Math.max(0, this.act - 2));
  }

  private updateCamps(dt: number) {
    this.campTimer -= dt;
    if (this.campTimer > 0) return;
    this.campTimer = 1;
    const p = this.player;
    // guardas que saíram da simulação (despawn por distância) voltam quando o jogador retornar
    for (const [key, set] of this.campGuards) {
      for (const uid of set) if (!this.mobs.some((m) => m.uid === uid)) set.delete(uid);
      if (!set.size) this.campGuards.delete(key);
    }
    if (p.layer !== SURFACE || p.dead) return;
    const camp = this.world.gen.campAt(Math.floor(p.x), Math.floor(p.y), 15);
    if (!camp) return;
    const key = `${camp.x},${camp.y}`;
    if (this.campsCleared.has(key) || this.campGuards.has(key)) return;
    if (Math.hypot(camp.x + 0.5 - p.x, camp.y + 0.5 - p.y) > 20) return;
    const rank = this.campRank(camp.x, camp.y);
    const roster: string[] =
      camp.size === 0 ? ['goblin', 'arqueiro_goblin', 'hobgoblin'] : camp.size === 1 ? ['goblin', 'goblin', 'arqueiro_goblin', 'hobgoblin'] : ['goblin', 'goblin', 'arqueiro_goblin', 'arqueiro_goblin', 'hobgoblin'];
    const set = new Set<number>();
    const spots = [[-2, 0], [2, 0], [0, 2], [-2, -2], [2, -2], [0, -3]];
    roster.forEach((id, i) => {
      const [ox, oy] = spots[i % spots.length];
      const x = camp.x + 0.5 + ox;
      const y = camp.y + 0.5 + oy;
      if (overlapsSolid(x, y, 0.4, this.mobSolid(SURFACE))) return;
      const m = this.spawnMob(CREATURES[id], x, y, SURFACE, rank);
      m.campKey = key;
      m.campHome = { x, y };
      set.add(m.uid);
    });
    if (set.size) this.campGuards.set(key, set);
  }

  private campGuardDown(m: Mob) {
    const key = m.campKey!;
    const set = this.campGuards.get(key);
    if (!set) return;
    set.delete(m.uid);
    if (set.size === 0) {
      this.campGuards.delete(key);
      this.campsCleared.add(key);
      this.toast('Acampamento goblin limpo! O baú de saque está livre.', '#ffd080');
      this.complete('invasao');
      this.sfx('victory');
      this.changed();
    }
  }

  private campOfChest(x: number, y: number): string | null {
    const c = this.world.gen.campAt(x, y);
    return c ? `${c.x},${c.y}` : null;
  }

  // ---------- Persistência das fases novas ----------
  saveExtra(): Record<string, unknown> {
    return { camps: [...this.campsCleared], towerAmmo: [...this.towerAmmo] };
  }
  loadExtra(x: Record<string, unknown>) {
    this.campsCleared = new Set(Array.isArray(x.camps) ? (x.camps as string[]) : []);
    this.campGuards.clear();
    this.towerAmmo = new Map(Array.isArray(x.towerAmmo) ? (x.towerAmmo as [string, number][]) : []);
  }

  // ---------- Armaduras e acessórios ----------
  private equipCache: { key: string; v: ReturnType<Game['computeEquip']> } | null = null;

  private computeEquip() {
    const out = { def: 0, speed: 0, regen: 0, light: 0, magnet: 1, dmg: 0, crit: 0, rollCd: 0, maxHp: 0, immune: new Set<StatusId>() };
    for (const s of this.equipment) {
      const e = s ? item(s.id).equip : undefined;
      if (!e) continue;
      out.def += e.def ?? 0;
      if (e.slot === 'armor') out.maxHp += (e.def ?? 0) * 2;
      out.speed += e.speed ?? 0;
      out.regen += e.regen ?? 0;
      out.light += e.light ?? 0;
      out.dmg += e.dmg ?? 0;
      out.crit += e.crit ?? 0;
      out.rollCd += e.rollCd ?? 0;
      out.magnet = Math.max(out.magnet, e.magnet ?? 1);
      for (const i of e.immune ?? []) out.immune.add(i);
    }
    return out;
  }

  equipStats() {
    const key = this.equipment.map((s) => s?.id ?? '').join('|');
    if (this.equipCache?.key !== key) this.equipCache = { key, v: this.computeEquip() };
    return this.equipCache.v;
  }

  equipFits(i: number, s: ItemStack): boolean {
    const e = item(s.id).equip;
    if (!e) return false;
    if (i === 0) return e.slot === 'armor';
    if (e.slot !== 'accessory') return false;
    return !this.equipment.some((x, j) => j !== i && j > 0 && x?.id === s.id);
  }

  /** Clique num espaço de equipamento (com ou sem item na mão). */
  equipClick(i: number) {
    const held = this.ui.held;
    const cur = this.equipment[i];
    if (held) {
      if (!this.equipFits(i, held)) {
        this.toast(item(held.id).equip ? 'Esse acessório já está equipado.' : 'Esse item não pode ser equipado aqui.', '#ffb0a0');
        return;
      }
      this.equipment[i] = held;
      this.ui.held = cur;
      this.sfx('equip');
      if (i === 0) this.complete('armadura');
    } else if (cur) {
      this.ui.held = cur;
      this.equipment[i] = null;
    }
    this.changed();
  }

  /** Equipa um item do inventário no espaço adequado (troca com o atual). */
  tryEquip(invIndex: number): boolean {
    const s = this.inventory.slots[invIndex];
    const e = s ? item(s.id).equip : undefined;
    if (!s || !e) return false;
    let target = 0;
    if (e.slot === 'accessory') {
      if (this.equipment[1]?.id === s.id || this.equipment[2]?.id === s.id) {
        this.toast('Esse acessório já está equipado.', '#ffb0a0');
        return false;
      }
      target = !this.equipment[1] ? 1 : !this.equipment[2] ? 2 : 1;
    }
    this.inventory.slots[invIndex] = this.equipment[target];
    this.equipment[target] = s;
    if (target === 0) this.complete('armadura');
    this.toast(`Equipado: ${item(s.id).name}`, '#c0e0ff');
    this.sfx('equip');
    this.changed();
    return true;
  }

  currentObjectives(): Objective[] {
    const list = this.act >= 6 ? POSTGAME_OBJECTIVES : this.act >= 5 ? ACT5_OBJECTIVES : this.act >= 4 ? ACT4_OBJECTIVES : this.act >= 3 ? ACT3_OBJECTIVES : this.act >= 2 ? ACT2_OBJECTIVES : OBJECTIVES;
    return list.filter((o) => !this.objectives.has(o.id)).slice(0, 3);
  }

  // ---------- Inventário / UI ----------
  containerSlots(c: 'inv' | 'chest'): (ItemStack | null)[] | null {
    if (c === 'inv') return this.inventory.slots;
    return this.ui.chestKey ? this.world.chests.get(this.ui.chestKey) ?? null : null;
  }

  slotClick(c: 'inv' | 'chest', i: number, mode: 'left' | 'right' | 'shift' | 'fav') {
    const slots = this.containerSlots(c);
    if (!slots) return;
    const s = slots[i];
    const held = this.ui.held;
    if (mode === 'fav') {
      if (s) s.fav = !s.fav;
    } else if (mode === 'shift') {
      if (!s) return;
      if (c === 'inv' && !this.ui.chestKey && item(s.id).equip) {
        this.tryEquip(i);
        return;
      }
      if (c === 'inv' && this.ui.chestKey) {
        const target = this.containerSlots('chest')!;
        const tmp = new Inventory(0);
        tmp.slots = target;
        const left = tmp.add(s);
        slots[i] = left > 0 ? { ...s, count: left } : null;
      } else if (c === 'chest') {
        const left = this.inventory.add(s);
        slots[i] = left > 0 ? { ...s, count: left } : null;
      } else {
        // hotbar <-> mochila
        const range = i < HOTBAR ? [HOTBAR, INV_SIZE] : [0, HOTBAR];
        const tmp = new Inventory(0);
        tmp.slots = this.inventory.slots.slice(range[0], range[1]);
        const left = tmp.add(s);
        this.inventory.slots.splice(range[0], range[1] - range[0], ...tmp.slots);
        this.inventory.slots[i] = left > 0 ? { ...s, count: left } : null;
      }
    } else if (mode === 'left') {
      if (!held) {
        this.ui.held = s;
        slots[i] = null;
      } else if (!s) {
        slots[i] = held;
        this.ui.held = null;
      } else if (s.id === held.id && !s.gear && !held.gear) {
        const max = item(s.id).stack;
        const n = Math.min(held.count, max - s.count);
        s.count += n;
        held.count -= n;
        if (held.count <= 0) this.ui.held = null;
      } else {
        slots[i] = held;
        this.ui.held = s;
      }
    } else if (mode === 'right') {
      if (!held && s) {
        const half = Math.ceil(s.count / 2);
        this.ui.held = { ...s, count: half };
        s.count -= half;
        if (s.count <= 0) slots[i] = null;
      } else if (held && !held.gear) {
        if (!s) {
          slots[i] = { id: held.id, count: 1 };
          held.count--;
        } else if (s.id === held.id && !s.gear && s.count < item(s.id).stack) {
          s.count++;
          held.count--;
        }
        if (held.count <= 0) this.ui.held = null;
      }
    }
    this.changed();
  }

  returnHeld() {
    if (!this.ui.held) return;
    const left = this.inventory.add(this.ui.held);
    if (left > 0) this.spawnDrop(this.player.x, this.player.y, this.player.layer, { ...this.ui.held, count: left });
    this.ui.held = null;
    this.changed();
  }

  dropHeldToWorld() {
    const h = this.ui.held;
    if (!h) return;
    const p = this.player;
    const d = { x: p.x + Math.cos(p.aim) * 1.2, y: p.y + Math.sin(p.aim) * 1.2, layer: p.layer, stack: h, age: -1.5, z: 0, vz: 3 };
    this.drops.push(d);
    this.ui.held = null;
    this.changed();
  }

  trashHeld() {
    if (this.ui.held && !this.ui.held.fav) this.ui.held = null;
    this.changed();
  }

  sortInventory() {
    this.inventory.sort(HOTBAR);
    this.changed();
  }

  // ---------- Fabricação ----------
  availableRecipes(): Recipe[] {
    const st = this.stations();
    return RECIPES.filter((r) => recipeAvailable(r, st));
  }

  maxCraft(r: Recipe) {
    return maxCraftable(r, this.craftSource());
  }

  craft(r: Recipe, times: number): boolean {
    if (!recipeAvailable(r, this.stations())) return false;
    const out = craft(r, this.craftSource(), times, this.rng);
    if (!out) return false;
    for (const s of out) {
      const left = this.inventory.add(s);
      if (left > 0) this.spawnDrop(this.player.x, this.player.y, this.player.layer, { ...s, count: left });
    }
    if (r.out === 'lingote_cobre') this.complete('lingote');
    if (r.out === 'lingote_ferro') this.complete('ferro');
    if (r.out.endsWith('_ferro') && r.out !== 'lingote_ferro') this.complete('equip_ferro');
    if (r.out.endsWith('_prata') && r.out !== 'lingote_prata') this.complete('equip_prata');
    if (r.out.endsWith('_mithril') && r.out !== 'lingote_mithril') this.complete('equip_mithril');
    if ((r.out.endsWith('_primordial') && r.out !== 'lingote_primordial') || r.out === 'armadura_primordial') this.complete('equip_final');
    if (item(r.out).special) this.complete('especial');
    if (r.out === 'selo_guardiao') this.complete('selo');
    this.sfx('craft');
    const gear = out.filter((s) => s.gear);
    if (gear.length === 1) this.toast(`Fabricado: ${displayName(gear[0])}`, item(gear[0].id) && gear[0].gear!.rarity === 'comum' ? '#e8e8e8' : '#80d0ff');
    this.changed();
    return true;
  }

  // ---------- Forja ----------
  reactivateForge(): boolean {
    if (this.forge.active) return false;
    if (!this.inventory.removeAll(REACTIVATION_COST)) return false;
    this.forge.active = true;
    this.forge.activatedDay = this.time.day;
    this.forge.nexusHp = this.forge.nexusMax;
    this.defense.nextDay = this.time.day + 1;
    const n = this.nexusCenter();
    this.burst(n.x, n.y, '#80f0ff', 60, 6, SURFACE);
    this.complete('forja');
    this.sfx('nexus');
    this.toast('O Nexus desperta! Reparo, essências, reciclagem e a bigorna estão disponíveis.', '#80f0ff');
    this.toast('Acampamentos goblins guardam saque pelo mundo. Invasões à Forja são opcionais — ative no painel da Forja.', '#ffb080');
    this.changed();
    return true;
  }

  forgeReady() {
    return this.forge.active && !this.forge.weakened;
  }

  private gearByUid(uid: number): ItemStack | null {
    const i = this.inventory.indexOfUid(uid);
    return i >= 0 ? this.inventory.slots[i] : null;
  }

  repair(uid: number): boolean {
    const s = this.gearByUid(uid);
    if (!s || !this.forgeReady()) return false;
    const cost = repairCost(s);
    if (!cost || !this.inventory.removeAll(cost)) return false;
    applyRepair(s);
    this.burst(this.forgeCenter().x, this.forgeCenter().y, '#ffc060', 20, 3, SURFACE);
    this.toast(`${displayName(s)} reparado.`, '#ffd080');
    this.changed();
    return true;
  }

  recycle(uid: number): boolean {
    const i = this.inventory.indexOfUid(uid);
    const s = i >= 0 ? this.inventory.slots[i] : null;
    if (!s || !this.forgeReady() || s.fav) return false;
    const out = recycleResult(s);
    const hadEssence = !!s.gear?.essence;
    this.inventory.slots[i] = null;
    for (const c of out) {
      const left = this.inventory.add({ id: c.id, count: c.count });
      if (left > 0) this.spawnDrop(this.player.x, this.player.y, SURFACE, { id: c.id, count: left });
    }
    this.toast(hadEssence ? 'Reciclado. A essência instalada foi destruída.' : 'Equipamento reciclado.', hadEssence ? '#ff9070' : '#d0d0d0');
    if (this.ui.forgeUid === uid) this.ui.forgeUid = null;
    this.changed();
    return true;
  }

  reforge(uid: number): boolean {
    const s = this.gearByUid(uid);
    if (!s || !this.forgeReady()) return false;
    const cost = reforgeCost(s);
    if (!cost || !this.inventory.removeAll(cost)) return false;
    applyReforge(s, this.rng);
    this.toast(`Reforjado: ${displayName(s)}`, '#c0a0ff');
    this.changed();
    return true;
  }

  insertEssence(uid: number, essId: string): boolean {
    const s = this.gearByUid(uid);
    if (!s || !this.forgeReady() || !canInsertEssence(s, essId)) return false;
    if (!this.inventory.remove(essenceItemId(essId), 1)) return false;
    const prev = insertEssence(s, essId);
    if (prev) this.inventory.add({ id: prev, count: 1 });
    this.complete('essencia');
    this.sfx('essence');
    this.toast(`${essence(essId)!.name} inserida.`, essence(essId)!.color);
    this.changed();
    return true;
  }

  removeEssence(uid: number): boolean {
    const s = this.gearByUid(uid);
    if (!s || !this.forgeReady()) return false;
    const id = removeEssence(s);
    if (!id) return false;
    const left = this.inventory.add({ id, count: 1 });
    if (left > 0) this.spawnDrop(this.player.x, this.player.y, SURFACE, { id, count: 1 });
    this.changed();
    return true;
  }

  // ---------- Modo de testes ----------
  devGive(id: string, count: number, rarity?: Rarity) {
    const d = item(id);
    if (d.gear) for (let i = 0; i < Math.min(count, 10); i++) this.inventory.add(createGear(id, this.rng, rarity ? { rarity } : {}));
    else this.inventory.add({ id, count });
    this.changed();
  }
  devSpawn(id: string, n = 1) {
    const p = this.player;
    for (let i = 0; i < n; i++) {
      const a = this.rng.float() * Math.PI * 2;
      const x = p.x + Math.cos(a) * 4;
      const y = p.y + Math.sin(a) * 4;
      this.spawnMob(CREATURES[id], x, y, p.layer);
    }
  }
  devTeleport(x: number, y: number, layer?: number) {
    const p = this.player;
    if (layer !== undefined && layer !== p.layer) {
      this.dismissBoss(false);
      this.mobs = this.mobs.filter((m) => this.persistent(m));
    }
    if (layer !== undefined) p.layer = layer;
    p.x = x + 0.5;
    p.y = y + 0.5;
    // libera espaço
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) if (this.world.solid(p.layer, Math.floor(x) + dx, Math.floor(y) + dy) && objDef(this.world.obj(p.layer, Math.floor(x) + dx, Math.floor(y) + dy)).tool)
        this.world.setObj(p.layer, Math.floor(x) + dx, Math.floor(y) + dy, O.NONE);
    this.cam.x = p.x;
    this.cam.y = p.y;
    this.changed();
  }
  devReactivate() {
    if (this.forge.active) return;
    this.inventory.add({ id: 'lingote_cobre', count: 8 });
    this.inventory.add({ id: 'pedra', count: 20 });
    this.inventory.add({ id: 'nucleo_runico', count: 1 });
    this.reactivateForge();
  }
  devRevealMap(r = 120) {
    const p = this.player;
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) this.world.markExplored(p.layer, Math.floor(p.x) + dx, Math.floor(p.y) + dy);
    this.changed();
  }
  devRollModifiers(cat: GearCategory, rarity: Rarity, n: number): { id: string | null; name: string; count: number }[] {
    const counts = new Map<string | null, number>();
    for (let i = 0; i < n; i++) {
      const m = rollModifier(cat, rarity, this.rng);
      counts.set(m, (counts.get(m) ?? 0) + 1);
    }
    return [...counts].map(([id, count]) => ({ id, name: modifier(id)?.name ?? '(sem modificador)', count })).sort((a, b) => b.count - a.count);
  }
  devNearestEntrance(): { x: number; y: number } | null {
    const p = this.player;
    const pcx = Math.floor(p.x / CHUNK);
    const pcy = Math.floor(p.y / CHUNK);
    let best: { x: number; y: number } | null = null;
    let bd = Infinity;
    for (let dy = -4; dy <= 4; dy++)
      for (let dx = -4; dx <= 4; dx++) {
        const e = this.world.gen.entranceFor(pcx + dx, pcy + dy);
        if (e) {
          const d = Math.hypot(e.x - p.x, e.y - p.y);
          if (d < bd) {
            bd = d;
            best = e;
          }
        }
      }
    return best;
  }
}
