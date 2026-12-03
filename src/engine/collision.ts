export interface Body {
  x: number;
  y: number;
  r: number;
}

export type SolidFn = (tx: number, ty: number) => boolean;

export function overlapsSolid(x: number, y: number, r: number, solid: SolidFn): { tx: number; ty: number } | null {
  const x0 = Math.floor(x - r);
  const x1 = Math.floor(x + r - 1e-6);
  const y0 = Math.floor(y - r);
  const y1 = Math.floor(y + r - 1e-6);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (solid(tx, ty)) return { tx, ty };
  return null;
}

/** Move com colisão separada por eixo. Retorna o tile que bloqueou (se houver). */
export function moveBody(b: Body, dx: number, dy: number, solid: SolidFn): { tx: number; ty: number } | null {
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 0.2));
  const sx = dx / steps;
  const sy = dy / steps;
  let blocked: { tx: number; ty: number } | null = null;
  for (let i = 0; i < steps; i++) {
    if (sx !== 0) {
      const hit = overlapsSolid(b.x + sx, b.y, b.r, solid);
      if (!hit) b.x += sx;
      else blocked = hit;
    }
    if (sy !== 0) {
      const hit = overlapsSolid(b.x, b.y + sy, b.r, solid);
      if (!hit) b.y += sy;
      else blocked = blocked ?? hit;
    }
  }
  return blocked;
}

export function angleDiff(a: number, b: number): number {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/** distância de um ponto ao segmento AB, e a projeção t (0..1) */
export function pointSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number) {
  const vx = bx - ax;
  const vy = by - ay;
  const len2 = vx * vx + vy * vy || 1;
  let t = ((px - ax) * vx + (py - ay) * vy) / len2;
  t = Math.max(0, Math.min(1, t));
  const cx = ax + vx * t;
  const cy = ay + vy * t;
  return { d: Math.hypot(px - cx, py - cy), t };
}
