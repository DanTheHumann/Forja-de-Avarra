import { useRef } from 'react';
import type { Game } from '../game/game';
import type { Action } from '../engine/input';

/** Controles de toque: joystick à esquerda, ações à direita. Mira automática no inimigo mais próximo. */
export function TouchControls({ game }: { game: Game }) {
  const base = useRef<HTMLDivElement>(null);
  const knobEl = useRef<HTMLDivElement>(null);
  // move o botão direto no DOM: evita re-renderizar o React a cada toque
  const setKnob = (k: { x: number; y: number }) => {
    if (knobEl.current) knobEl.current.style.transform = `translate(${k.x}px, ${k.y}px)`;
  };
  const inp = game.input;
  if (!inp) return null;

  const moveJoy = (e: React.PointerEvent) => {
    const r = base.current!.getBoundingClientRect();
    const R = r.width / 2;
    let dx = e.clientX - (r.left + R);
    let dy = e.clientY - (r.top + R);
    const d = Math.hypot(dx, dy);
    if (d > R) {
      dx = (dx / d) * R;
      dy = (dy / d) * R;
    }
    setKnob({ x: dx, y: dy });
    inp.setJoystick(dx / R, dy / R);
  };
  const endJoy = () => {
    setKnob({ x: 0, y: 0 });
    inp.setJoystick(0, 0);
  };

  const btn = (label: string, title: string, on: (down: boolean) => void, cls = '') => (
    <button
      className={`tbtn ${cls}`}
      aria-label={title}
      onPointerDown={(e) => {
        e.preventDefault();
        (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
        on(true);
      }}
      onPointerUp={(e) => {
        e.preventDefault();
        on(false);
      }}
      onPointerCancel={() => on(false)}
      onContextMenu={(e) => e.preventDefault()}
    >
      {label}
    </button>
  );
  const act = (a: Action) => (down: boolean) => inp.setVirtual(a, down);

  return (
    <div className="touch">
      <div
        ref={base}
        className="joy"
        onPointerDown={(e) => {
          e.preventDefault();
          (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
          moveJoy(e);
        }}
        onPointerMove={(e) => {
          if (e.buttons || e.pointerType === 'touch') moveJoy(e);
        }}
        onPointerUp={endJoy}
        onPointerCancel={endJoy}
      >
        <div ref={knobEl} className="knob" />
      </div>
      <div className="tbtns">
        {btn('E', 'Interagir', act('interact'))}
        {btn('↻', 'Rolar', act('roll'))}
        {btn('⚔', 'Atacar / usar (segure para arco e maça)', (d) => inp.setAttack(d), 'big')}
      </div>
    </div>
  );
}
