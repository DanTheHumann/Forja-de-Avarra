import { useEffect, useReducer, useRef, useState } from 'react';
import { Game } from '../game/game';
import { Input } from '../engine/input';
import { Renderer } from '../render/renderer';
import { saveToStorage, loadFromStorage, hasSave, deleteSave } from '../game/save';
import { item } from '../content/items';
import { HUD } from './HUD';
import { InventoryPanel, ChestPanel, ForgePanel, BestiaryPanel, MapPanel, LorePanel, EndingPanel, type HoverFn } from './Panels';
import { ArtGallery } from './ArtGallery';
import { DevPanel } from './DevPanel';
import { TouchControls } from './TouchControls';
import { AudioEngine } from '../engine/audio';

const audio = new AudioEngine();
/** modo de testes: só no servidor de desenvolvimento ou com ?dev na URL */
const devAllowed = (() => {
  try {
    return import.meta.env.DEV || new URLSearchParams(window.location.search).has('dev');
  } catch {
    return false;
  }
})();
const isTouch = () => {
  try {
    return window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
  } catch {
    return false;
  }
};
import { ItemTooltipBody, Icon } from './ItemSlot';
import type { ItemStack } from '../game/gear';
import { hashString } from '../engine/rng';

export function App() {
  const [game, setGame] = useState<Game | null>(null);
  if (!game) return <Title onStart={setGame} />;
  return <GameView game={game} onQuit={() => setGame(null)} />;
}

function Title({ onStart }: { onStart: (g: Game) => void }) {
  const save = hasSave();
  const [seed, setSeed] = useState(String(Math.floor(Math.random() * 1e6)));
  const [armed, setArmed] = useState(false);
  const start = () => {
    const n = /^\d+$/.test(seed) ? +seed : hashString(seed);
    const g = new Game(n);
    g.newGameKit(isTouch());
    onStart(g);
  };
  return (
    <div className="title">
      <div className="title-box">
        <h1>Forja de Avarra</h1>
        <div className="subtitle">Ato I — O Despertar · protótipo jogável</div>
        {save && (
          <button className="primary big" onClick={() => { const g = loadFromStorage(); if (g) onStart(g); }}>
            Continuar (dia {save.day})
          </button>
        )}
        <div className="new-game">
          <label>Semente do mundo <input value={seed} onChange={(e) => setSeed(e.target.value)} /></label>
          <button className={save ? (armed ? 'danger' : '') : 'primary big'} onClick={() => { if (save && !armed) { setArmed(true); return; } deleteSave(); start(); }}>
            {armed ? 'Confirmar: apagar o salvamento e começar' : 'Novo mundo'}
          </button>
          {armed && <button onClick={() => setArmed(false)}>Cancelar</button>}
        </div>
        <div className="controls">
          <b>Controles</b>
          <div>WASD mover · Mouse mirar · Clique esquerdo atacar/usar/minerar · Espaço rolar (invulnerável)</div>
          <div>E ou clique direito interagir · 1–9 / roda do mouse barra de atalhos · I inventário e fabricação</div>
          <div>M mapa · B bestiário e objetivos · Esc fechar painéis{devAllowed ? ' · F1 modo de testes' : ''}</div>
        </div>
      </div>
    </div>
  );
}

function GameView({ game, onQuit }: { game: Game; onQuit: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [, force] = useReducer((x: number) => x + 1, 0);
  const [hover, setHover] = useState<{ s: ItemStack; x: number; y: number } | null>(null);
  const [devOpen, setDevOpen] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const mouse = useRef({ x: 0, y: 0 });
  const [touch, setTouch] = useState(isTouch);
  const [muted, setMuted] = useState(audio.muted);

  const onHover: HoverFn = (s, e) => {
    if (!s) setHover(null);
    else setHover({ s, x: e?.clientX ?? mouse.current.x, y: e?.clientY ?? mouse.current.y });
  };

  useEffect(() => {
    const canvas = canvasRef.current!;
    const input = new Input();
    input.attach(canvas);
    game.input = input;
    game.audio = audio;
    if (touch) input.touchMode = true;
    const unlock = (e: Event) => {
      audio.unlock();
      if (e.type === 'touchstart') {
        input.touchMode = true;
        renderer.lowFx = true;
        game.lowFx = true;
        setTouch(true);
      }
    };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    window.addEventListener('touchstart', unlock, { passive: true });
    if (import.meta.env.DEV) (window as unknown as { __game: Game }).__game = game;
    const renderer = new Renderer(canvas, game);
    renderer.lowFx = touch || isTouch();
    game.lowFx = renderer.lowFx;
    const resize = () => renderer.resize(window.innerWidth, window.innerHeight);
    resize();
    window.addEventListener('resize', resize);
    const unsub = game.subscribe(() => force());
    const mm = (e: MouseEvent) => {
      mouse.current = { x: e.clientX, y: e.clientY };
      game.mouseOverUi = e.target !== canvas;
    };
    window.addEventListener('mousemove', mm);
    const key = (e: KeyboardEvent) => {
      if (devAllowed && (e.code === 'F1' || e.code === 'Backquote')) {
        e.preventDefault();
        setDevOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', key);

    let raf = 0;
    let last = performance.now();
    let lastDraw = 0;
    let acc = 0;
    let frames = 0;
    let fpsT = 0;
    const STEP = 1 / 60;
    const loop = (now: number) => {
      const t0 = performance.now();
      let dt = (now - last) / 1000;
      last = now;
      dt = Math.min(dt, 0.25);
      acc += dt;
      let steps = 0;
      while (acc >= STEP && steps < 5) {
        game.update(STEP);
        acc -= STEP;
        steps++;
      }
      // telas de 90/120 Hz: desenha no máximo ~60 vezes por segundo (poupa bateria no celular)
      if (now - lastDraw >= 15) {
        lastDraw = now;
        renderer.render();
      }
      audio.updateMusic(game.musicMood());
      frames++;
      fpsT += dt;
      game.stats.frameMs = performance.now() - t0;
      if (fpsT >= 1) {
        game.stats.fps = frames;
        frames = 0;
        fpsT = 0;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    // o HUD só precisa de atualização periódica com o jogo rodando; painéis abertos se atualizam por eventos
    const hudTick = setInterval(() => {
      if (game.ui.panel === 'none' && !document.hidden) force();
    }, game.lowFx ? 180 : 120);
    const autosave = setInterval(() => saveToStorage(game), 60000);
    const unload = () => saveToStorage(game);
    window.addEventListener('beforeunload', unload);
    // no celular a aba pode ser encerrada sem 'beforeunload': salva ao sair de foco
    const vis = () => {
      if (document.hidden) saveToStorage(game);
      else last = performance.now();
    };
    document.addEventListener('visibilitychange', vis);
    window.addEventListener('pagehide', unload);
    return () => {
      cancelAnimationFrame(raf);
      clearInterval(hudTick);
      clearInterval(autosave);
      input.detach();
      unsub();
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', mm);
      window.removeEventListener('keydown', key);
      window.removeEventListener('beforeunload', unload);
      document.removeEventListener('visibilitychange', vis);
      window.removeEventListener('pagehide', unload);
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      window.removeEventListener('touchstart', unlock);
      game.audio = null;
    };
  }, [game]);

  const save = () => {
    if (saveToStorage(game)) game.toast('Jogo salvo.', '#a0ffa0');
    else game.toast('Não foi possível salvar (armazenamento indisponível).', '#ff8080');
  };

  const panel = game.ui.panel;
  const compare = hover?.s.gear ? (() => {
    const cat = item(hover.s.id).gear!.category;
    const sel = game.selectedStack;
    if (sel && item(sel.id).gear?.category === cat) return sel;
    return game.inventory.slots.slice(0, 9).find((s) => s && item(s.id).gear?.category === cat) ?? null;
  })() : null;

  return (
    <div className="game">
      <canvas ref={canvasRef} className="screen" />
      <HUD game={game} onHover={onHover} onSave={save} onQuit={() => { saveToStorage(game); onQuit(); }} muted={muted} onMute={() => { audio.setMuted(!muted); setMuted(!muted); }} touch={touch} />
      {touch && game.ui.panel === 'none' && !game.player.dead && <TouchControls game={game} />}
      {panel !== 'none' && (
        <div className="overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) game.setPanel('none'); }}>
          {panel === 'inventory' && <InventoryPanel game={game} onHover={onHover} />}
          {panel === 'chest' && <ChestPanel game={game} onHover={onHover} />}
          {panel === 'forge' && <ForgePanel game={game} onHover={onHover} />}
          {panel === 'bestiary' && <BestiaryPanel game={game} />}
          {panel === 'map' && <MapPanel game={game} />}
          {panel === 'lore' && <LorePanel game={game} />}
          {panel === 'ending' && <EndingPanel game={game} />}
        </div>
      )}
      {devOpen && <DevPanel game={game} onClose={() => setDevOpen(false)} onGallery={() => setGalleryOpen(true)} />}
      {galleryOpen && <ArtGallery onClose={() => setGalleryOpen(false)} />}
      {hover && !game.ui.held && (
        <div className="tooltip" style={{ left: Math.min(hover.x + 16, window.innerWidth - 300), top: Math.min(hover.y + 16, window.innerHeight - 260) }}>
          <ItemTooltipBody stack={hover.s} compare={compare} />
        </div>
      )}
      {game.ui.held && (
        <div className="held" style={{ left: mouse.current.x - 16, top: mouse.current.y - 16 }}>
          <Icon id={game.ui.held.id} />
          {game.ui.held.count > 1 && <span className="count">{game.ui.held.count}</span>}
        </div>
      )}
    </div>
  );
}
