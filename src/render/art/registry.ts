/**
 * Registro dos sprites da nova direção artística, usado pela galeria do
 * modo de testes para mostrar tudo lado a lado (direções, animações, escalas).
 */
import { danielSprite, type DanielDir } from './sprites/daniel';
import { creatureSprite } from './sprites/creatures';
import { grassTile, treeSprite, rockSprite, TREE_ART } from './sprites/nature';
import { forgeArt, nexusArt, FORGE_ART, NEXUS_ART } from './sprites/structures';
import { drawShadow } from './shadow';
import { ANIM } from './anim';

export interface GalleryClip {
  label: string;
  /** quadros desta animação */
  frames: number;
  fps: number;
  get: (frame: number) => HTMLCanvasElement;
  /** desenhar espelhado (ex.: olhando para a esquerda) */
  flip?: boolean;
}

export interface GalleryEntry {
  id: string;
  name: string;
  group: 'Personagens' | 'Criaturas' | 'Natureza' | 'Estruturas';
  clips: GalleryClip[];
}

const dirName: Record<DanielDir, string> = { down: 'frente', up: 'costas', side: 'lado' };

function creatureClips(kind: string): GalleryClip[] {
  return [
    { label: 'parado', frames: ANIM.idleFrames, fps: ANIM.idleFps, get: (f) => creatureSprite(kind, f) },
    { label: 'andando →', frames: ANIM.walkFrames, fps: ANIM.walkFps, get: (f) => creatureSprite(kind, 2 + f) },
    { label: '← andando', frames: ANIM.walkFrames, fps: ANIM.walkFps, get: (f) => creatureSprite(kind, 2 + f), flip: true },
    ...[0, 1, 2, 3].map((f) => ({ label: `quadro ${f + 1}`, frames: 1, fps: 1, get: () => creatureSprite(kind, 2 + f) })),
  ];
}

export function galleryEntries(): GalleryEntry[] {
  const daniel: GalleryClip[] = [];
  for (const dir of ['down', 'side', 'up'] as DanielDir[]) {
    daniel.push({ label: `${dirName[dir]} · parado`, frames: 2, fps: ANIM.idleFps, get: (f) => danielSprite(f, dir) });
    daniel.push({ label: `${dirName[dir]} · andando`, frames: 4, fps: ANIM.walkFps, get: (f) => danielSprite(2 + f, dir) });
  }
  daniel.push({ label: 'esquerda · andando', frames: 4, fps: ANIM.walkFps, get: (f) => danielSprite(2 + f, 'side'), flip: true });
  return [
    { id: 'daniel', name: 'Daniel', group: 'Personagens', clips: daniel },
    { id: 'goblin', name: 'Goblin', group: 'Criaturas', clips: creatureClips('goblin') },
    { id: 'ovelhaca', name: 'Ovelhaca', group: 'Criaturas', clips: creatureClips('ovelhaca') },
    { id: 'cocatriz', name: 'Cocatriz', group: 'Criaturas', clips: creatureClips('cocatriz') },
    { id: 'arvore', name: 'Árvore', group: 'Natureza', clips: [0, 1, 2].map((v) => ({ label: `variação ${v + 1}`, frames: 1, fps: 1, get: () => treeSprite(v) })) },
    {
      id: 'pedra', name: 'Pedra', group: 'Natureza',
      clips: [
        ...[0, 1, 2].map((v) => ({ label: `variação ${v + 1}`, frames: 1, fps: 1, get: () => rockSprite(v) })),
        { label: 'com cobre', frames: 1, fps: 1, get: () => rockSprite(0, 'copper') },
      ],
    },
    { id: 'grama', name: 'Grama', group: 'Natureza', clips: [0, 1, 2, 3].map((v) => ({ label: `variação ${v + 1}`, frames: 1, fps: 1, get: () => grassTile(v) })) },
    {
      id: 'forja', name: 'Forja', group: 'Estruturas',
      clips: [
        { label: 'ativa', frames: FORGE_ART.frames, fps: ANIM.fxFps, get: (f) => forgeArt(true, f) },
        { label: 'adormecida', frames: 1, fps: 1, get: () => forgeArt(false, 0) },
      ],
    },
    {
      id: 'nexus', name: 'Nexus', group: 'Estruturas',
      clips: [
        { label: 'ativo', frames: NEXUS_ART.frames, fps: 4, get: (f) => nexusArt(true, f) },
        { label: 'adormecido', frames: 1, fps: 1, get: () => nexusArt(false, 0) },
      ],
    },
  ];
}

/** Cena de amostra: todos os elementos juntos sobre a grama, na escala do jogo (3x). */
export function galleryScene(cv: HTMLCanvasElement, t: number) {
  const ctx = cv.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  const s = 3;
  const T = 16 * s;
  const cols = Math.ceil(cv.width / T);
  const rows = Math.ceil(cv.height / T);
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) ctx.drawImage(grassTile(((x * 7 + y * 13) ^ (x * y)) % 4), x * T, y * T, T, T);
  // objetos ancorados por tile (x, y = canto do tile)
  const draws: { y: number; d: () => void }[] = [];
  const tile = (img: HTMLCanvasElement, tx: number, ty: number, ox: number, oy: number) =>
    draws.push({ y: ty + 1, d: () => ctx.drawImage(img, tx * T + ox * s, ty * T + oy * s, img.width * s, img.height * s) });
  const fx = Math.floor(t * ANIM.fxFps) % 4;
  tile(forgeArt(true, fx), 1, 2, FORGE_ART.ox, FORGE_ART.oy);
  tile(nexusArt(true, Math.floor(t * 4) % 4), 5, 2, NEXUS_ART.ox, NEXUS_ART.oy);
  tile(treeSprite(0), 8, 2, TREE_ART.ox, TREE_ART.oy);
  tile(treeSprite(1), 13, 3, TREE_ART.ox, TREE_ART.oy);
  tile(treeSprite(2), 0, 5, TREE_ART.ox, TREE_ART.oy);
  tile(rockSprite(0), 10, 4, -1, -1);
  tile(rockSprite(1), 12, 5, -1, -1);
  tile(rockSprite(2, 'copper'), 3, 5, -1, -1);
  // entidades ancoradas pelos pés
  const walk = Math.floor(t * ANIM.walkFps) % 4;
  const ent = (img: HTMLCanvasElement, fx2: number, fy: number, flip: boolean, shadowW: number) =>
    draws.push({
      y: fy,
      d: () => {
        const X = fx2 * T;
        const Y = fy * T;
        drawShadow(ctx, X, Y - s, shadowW, s);
        ctx.save();
        ctx.translate(X, Y);
        if (flip) ctx.scale(-1, 1);
        ctx.drawImage(img, -img.width * s / 2, -img.height * s, img.width * s, img.height * s);
        ctx.restore();
      },
    });
  ent(danielSprite(2 + walk, 'side'), 7.2, 5.2, false, 11);
  ent(creatureSprite('goblin', 2 + walk), 10.2, 5.9, true, 11);
  ent(creatureSprite('ovelhaca', Math.floor(t * 2) % 2), 5.3, 5.7, false, 15);
  ent(creatureSprite('cocatriz', 2 + walk), 12.5, 3.9, true, 12);
  ent(danielSprite(Math.floor(t * 2) % 2, 'down'), 8.6, 4.2, false, 11);
  draws.sort((a, b) => a.y - b.y);
  for (const d of draws) d.d();
}
