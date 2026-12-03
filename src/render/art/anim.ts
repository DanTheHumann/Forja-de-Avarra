/**
 * Escalas, proporções e animações comuns da nova direção artística.
 *
 * Unidade: 1 pixel de arte. Um tile do mundo mede TILE_PX pixels de arte e
 * o renderizador amplia tudo pelo mesmo fator (cam.scale), então as
 * proporções abaixo valem em qualquer zoom.
 */
export const TILE_PX = 16;

/**
 * Proporções de referência (Concept Board — Estilo 4): personagens "chibi"
 * com cabeça grande e expressiva, criaturas pequenas abaixo da altura do
 * herói e estruturas com telhado alto.
 */
export const PROPORTIONS = {
  /** altura do Daniel (sem contorno), em pixels de arte */
  heroHeight: 22,
  /** fração da altura ocupada pela cabeça (cabeça grande e expressiva) */
  heroHeadRatio: 0.52,
  /** criaturas pequenas (Ovelhaca, Cocatriz) ficam entre 60% e 75% da altura do herói */
  smallCreature: [0.6, 0.75],
  /** goblins: cerca de 80% da altura do herói */
  goblin: 0.8,
} as const;

/** Velocidades de animação (quadros por segundo) e quantidades de quadros. */
export const ANIM = {
  walkFps: 8,
  walkFrames: 4,
  idleFps: 2,
  idleFrames: 2,
  fxFps: 6,
  fxFrames: 4,
} as const;

/** Quadro de uma animação cíclica no tempo t (segundos). */
export const frameAt = (t: number, fps: number, frames: number) => Math.floor(t * fps) % frames;

/** Deslocamento vertical do corpo em cada quadro do ciclo de caminhada (contato desce 1px). */
export const WALK_BOB = [1, 0, 1, 0] as const;
