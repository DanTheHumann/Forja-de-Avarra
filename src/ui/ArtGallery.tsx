import { useEffect, useMemo, useRef, useState } from 'react';
import { galleryEntries, galleryScene, type GalleryClip } from '../render/art/registry';
import { RAMPS, REFERENCE_SWATCHES } from '../render/art/palette';
import { artCacheStats } from '../render/art/cache';

type Bg = 'grama' | 'escuro' | 'claro';
const BG: Record<Bg, string> = { grama: '#5b9238', escuro: '#1c1a22', claro: '#efe4cc' };

/** Galeria da nova direção artística (modo de testes). */
export function ArtGallery({ onClose }: { onClose: () => void }) {
  const entries = useMemo(() => galleryEntries(), []);
  const [scale, setScale] = useState(3);
  const [bg, setBg] = useState<Bg>('grama');
  const [playing, setPlaying] = useState(true);
  const [stats, setStats] = useState(artCacheStats());
  const t = useRef(0);
  const canvases = useRef(new Map<string, HTMLCanvasElement>());
  const scene = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let statT = 0;
    const loop = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      if (playing) t.current += dt;
      for (const e of entries)
        e.clips.forEach((c, i) => {
          const cv = canvases.current.get(`${e.id}:${i}`);
          if (cv) drawClip(cv, c, t.current, bg);
        });
      if (scene.current) galleryScene(scene.current, t.current);
      statT += dt;
      if (statT > 0.5) {
        statT = 0;
        setStats(artCacheStats());
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [entries, playing, bg, scale]);

  const groups = [...new Set(entries.map((e) => e.group))];
  return (
    <div className="gallery">
      <div className="panel-head">
        <h2>Galeria — direção artística (Estilo 4)</h2>
        <button onClick={onClose}>×</button>
      </div>
      <div className="dev-row">
        Escala {[1, 2, 3, 4, 6].map((s) => <button key={s} className={s === scale ? 'primary' : ''} onClick={() => setScale(s)}>{s}x</button>)}
        · Fundo {(Object.keys(BG) as Bg[]).map((b) => <button key={b} className={b === bg ? 'primary' : ''} onClick={() => setBg(b)}>{b}</button>)}
        <button onClick={() => setPlaying((p) => !p)}>{playing ? '❚❚ pausar' : '▶ animar'}</button>
        <span className="small">cache: {stats.sprites} sprites · {stats.kb} KB · gerados em {stats.buildMs} ms · {stats.hits} reusos</span>
      </div>
      <h4>Cena de amostra (escala do jogo)</h4>
      <canvas ref={scene} width={720} height={300} className="gallery-scene" />
      {groups.map((gname) => (
        <div key={gname}>
          <h4>{gname}</h4>
          {entries.filter((e) => e.group === gname).map((e) => (
            <div key={e.id} className="gallery-entry">
              <div className="gallery-name">{e.name}</div>
              <div className="gallery-clips">
                {e.clips.map((c, i) => {
                  const f0 = c.get(0);
                  return (
                    <figure key={i}>
                      <canvas
                        ref={(el) => { if (el) canvases.current.set(`${e.id}:${i}`, el); }}
                        width={f0.width * scale + 8}
                        height={f0.height * scale + 8}
                        style={{ width: f0.width * scale + 8, height: f0.height * scale + 8 }}
                      />
                      <figcaption>{c.label}</figcaption>
                    </figure>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      ))}
      <h4>Paleta</h4>
      <div className="gallery-swatches">
        <div className="small">Referência</div>
        <div className="swatch-row">{REFERENCE_SWATCHES.map((c) => <span key={c} style={{ background: c }} title={c} />)}</div>
        {Object.entries(RAMPS).map(([name, ramp]) => (
          <div key={name} className="swatch-row" title={name}>
            <b className="small">{name}</b>
            {ramp.map((c) => <span key={c} style={{ background: c }} title={c} />)}
          </div>
        ))}
      </div>
    </div>
  );
}

function drawClip(cv: HTMLCanvasElement, c: GalleryClip, t: number, bg: Bg) {
  const ctx = cv.getContext('2d')!;
  const f = Math.floor(t * c.fps) % c.frames;
  const img = c.get(f);
  const s = Math.max(1, Math.floor((cv.width - 8) / img.width));
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = BG[bg];
  ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.save();
  ctx.translate(4, 4);
  if (c.flip) {
    ctx.translate(img.width * s, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(img, 0, 0, img.width * s, img.height * s);
  ctx.restore();
}
