import { useEffect, useRef } from 'react';
import type { Game } from '../game/game';
import { ItemSlot } from './ItemSlot';
import { drawMap } from '../render/renderer';
import { displayName } from '../game/gear';
import type { HoverFn } from './Panels';

const STATUS_NAMES: Record<string, [string, string]> = {
  poison: ['Envenenado', '#80ff50'],
  bleed: ['Sangrando', '#ff4040'],
  root: ['Preso', '#e0d0ff'],
  slow: ['Lento', '#70a0ff'],
  regen: ['Regeneração', '#70ff90'],
  forca: ['Força', '#ffa040'],
  burn: ['Queimando', '#ff7020'],
  corrupcao: ['Corrompido (sem regeneração)', '#c050e0'],
};

function clock(h: number) {
  const hh = Math.floor(h);
  const mm = Math.floor((h - hh) * 60 / 10) * 10;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function HUD({ game, onHover, onSave, onQuit, muted, onMute, touch }: { game: Game; onHover: HoverFn; onSave: () => void; onQuit: () => void; muted: boolean; onMute: () => void; touch: boolean }) {
  const p = game.player;
  const mini = useRef<HTMLCanvasElement>(null);
  const miniAt = useRef(0);
  useEffect(() => {
    const c = mini.current;
    // o minimapa é caro (milhares de retângulos): redesenha no máximo 2-3x por segundo
    const now = performance.now();
    if (!c || now - miniAt.current < (game.lowFx ? 450 : 250)) return;
    miniAt.current = now;
    drawMap(c.getContext('2d')!, game, p.x, p.y, c.width, c.height, 2);
  });
  const hint = game.feedHint() ?? game.interactHint();
  const boss = game.guardian();
  const sel = game.selectedStack;
  const objs = game.currentObjectives();
  const night = game.isNight();
  return (
    <>
      <div className="hud-tl">
        <div className="hp">
          <div className="hp-fill" style={{ width: `${(p.hp / p.maxHp) * 100}%` }} />
          <span>{Math.ceil(p.hp)} / {p.maxHp}</span>
        </div>
        <div className="statuses">
          {p.statuses.map((s) => (
            <span key={s.id} className="status" style={{ color: STATUS_NAMES[s.id][1] }}>{STATUS_NAMES[s.id][0]} {Math.ceil(s.t)}s</span>
          ))}
        </div>
        <div className="objectives-hud">
          <div className="obj-title">Objetivos</div>
          {objs.map((o) => <div key={o.id}>○ {o.text}</div>)}
          {objs.length === 0 && <div>Ato I concluído! Explore livremente.</div>}
        </div>
      </div>

      {boss && (
        <div className="bossbar">
          <div className="boss-name">{boss.def.name}{boss.boss?.shield ? ' — escudo ativo' : boss.boss && boss.boss.stun > 0 ? ' — atordoado!' : ''}</div>
          <div className="boss-track"><div className={`boss-fill${boss.boss?.shield ? ' shield' : ''}`} style={{ width: `${(boss.hp / boss.maxHp) * 100}%` }} /></div>
        </div>
      )}
      <div className="hud-tr">
        <canvas ref={mini} width={150} height={150} className="minimap" />
        <div className="region">{game.regionName()}</div>
        <div className="clock">{night ? '☾' : '☀'} Dia {game.time.day} · {clock(game.time.hour)}</div>
        {game.defense.warned && !game.defense.active && (
          <div className="alert">
            ⚠ Horda às 20h <button className="alert-btn" onClick={() => game.startInvasion()}>Iniciar agora</button>
          </div>
        )}
        {game.defense.active && <div className="alert">⚔ Invasão: {game.mobs.filter((m) => m.invasion).length} inimigos</div>}
        {game.forge.weakened && <div className="alert">Nexus enfraquecido</div>}
        <div className="hud-buttons">
          <button onClick={onSave} title="Salvar">💾</button>
          <button onClick={onMute} title={muted ? 'Ativar som' : 'Silenciar'}>{muted ? '🔇' : '🔊'}</button>
          <button onClick={() => game.setPanel('inventory')} title="Inventário (I)">🎒</button>
          <button onClick={() => game.setPanel('map')} title="Mapa (M)">🗺</button>
          <button onClick={() => game.setPanel('bestiary')} title="Bestiário (B)">📖</button>
          <button onClick={onQuit} title="Salvar e voltar ao menu">⏏</button>
        </div>
      </div>

      <div className={`toasts${touch ? ' touch-toasts' : ''}${boss ? ' with-boss' : ''}`}>
        {(touch ? game.ui.toasts.slice(-3) : game.ui.toasts).map((t) => (
          <div key={t.id} className="toast" style={{ color: t.color, opacity: Math.min(1, t.t) }}>{t.text}</div>
        ))}
      </div>

      {hint && <div className={`hint${touch ? ' touch-hint' : ''}`}>{hint}</div>}

      <div className="hud-bottom">
        {sel && <div className="sel-name">{displayName(sel)}</div>}
        <div className="hotbar">
          {game.inventory.slots.slice(0, 9).map((s, i) => (
            <ItemSlot key={i} stack={s} selected={i === p.selected} label={String(i + 1)} onHover={onHover}
              onMouseDown={(e) => {
                if (game.ui.panel === 'inventory' || game.ui.panel === 'chest') game.slotClick('inv', i, e.button === 2 ? 'right' : e.shiftKey ? 'shift' : 'left');
                else {
                  p.selected = i;
                  game.changed();
                }
              }} />
          ))}
        </div>
      </div>
    </>
  );
}
