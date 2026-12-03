import { useState } from 'react';
import type { Game } from '../game/game';
import { allItems, CATEGORIES, type GearCategory, type Rarity } from '../content/items';
import { CREATURES } from '../content/creatures';
import { ESSENCES, essenceItemId } from '../content/essences';
import { SURFACE, CAVE, DEEP, ABYSS, GUARANTEED_RUIN, GUARANTEED_DESCENT, GUARANTEED_ABYSS, NEST, TITAN_ARENA, GUARANTEED_BURIED, GUARANTEED_CRYSTAL, GUARANTEED_KEEP, GUARANTEED_FOCI, ALTAR_CRYSTAL, ALTAR_ABYSS, ALTAR_CORRUPT, SANCTUARY, SANCT_R } from '../world/worldgen';

export function DevPanel({ game, onClose, onGallery }: { game: Game; onClose: () => void; onGallery?: () => void }) {
  const items = allItems();
  const [itemId, setItemId] = useState('madeira');
  const [count, setCount] = useState(10);
  const [rarity, setRarity] = useState<'' | Rarity>('');
  const [mob, setMob] = useState('goblin');
  const [tx, setTx] = useState(0);
  const [ty, setTy] = useState(0);
  const [modCat, setModCat] = useState<GearCategory>('sword');
  const [modRar, setModRar] = useState<Rarity>('comum');
  const [dist, setDist] = useState<{ name: string; count: number }[]>([]);
  const d = game.dev;
  const toggle = (k: keyof typeof d) => {
    d[k] = !d[k];
    game.changed();
  };
  const p = game.player;
  return (
    <div className="dev">
      <div className="panel-head">
        <h2>Modo de testes</h2>
        <button onClick={onClose}>×</button>
      </div>
      <div className="dev-row small">
        FPS {game.stats.fps} · {game.stats.frameMs.toFixed(1)}ms · entidades {game.mobs.length} · projéteis {game.projectiles.length} · partículas {game.particles.length} · chunks {game.world.chunks.size}
      </div>
      <div className="dev-row small">Posição: {p.x.toFixed(1)}, {p.y.toFixed(1)} · camada {p.layer === SURFACE ? 'superfície' : 'caverna'} · semente {game.seed}</div>
      <div className="dev-row">
        <label><input type="checkbox" checked={d.hitboxes} onChange={() => toggle('hitboxes')} /> hitboxes</label>
        <label><input type="checkbox" checked={d.noLight} onChange={() => toggle('noLight')} /> sem iluminação</label>
        <label><input type="checkbox" checked={d.god} onChange={() => toggle('god')} /> invencível</label>
        <label><input type="checkbox" checked={d.fullMap} onChange={() => toggle('fullMap')} /> ver tudo</label>
      </div>
      {onGallery && (
        <div className="dev-row">
          <button className="primary" onClick={onGallery}>🎨 Galeria de arte (nova direção)</button>
        </div>
      )}
      <h4>Gerar item</h4>
      <div className="dev-row">
        <select value={itemId} onChange={(e) => setItemId(e.target.value)}>
          {items.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
        </select>
        <input type="number" value={count} onChange={(e) => setCount(+e.target.value)} style={{ width: 60 }} />
        <select value={rarity} onChange={(e) => setRarity(e.target.value as Rarity)}>
          <option value="">raridade aleatória</option>
          <option value="comum">comum</option>
          <option value="incomum">incomum</option>
          <option value="raro">raro</option>
        </select>
        <button onClick={() => game.devGive(itemId, count, rarity || undefined)}>Dar</button>
      </div>
      <div className="dev-row">
        <button onClick={() => Object.keys(ESSENCES).forEach((e) => game.devGive(essenceItemId(e), 3))}>Todas as essências</button>
        <button onClick={() => { game.devGive('lingote_cobre', 30); game.devGive('madeira', 99); game.devGive('pedra', 99); game.devGive('carvao', 30); game.devGive('po_arcano', 20); game.devGive('flecha', 100); game.devGive('couro', 10); game.devGive('fibra', 20); }}>Kit de recursos</button>
        <button onClick={() => ['sword_cobre', 'spear_cobre', 'bow_cobre', 'rapier_cobre', 'chakram_cobre', 'flail_cobre', 'pickaxe_cobre'].forEach((i) => game.devGive(i, 1))}>Equip. de cobre</button>
      </div>
      <h4>Criaturas</h4>
      <div className="dev-row">
        <select value={mob} onChange={(e) => setMob(e.target.value)}>
          {Object.values(CREATURES).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <button onClick={() => game.devSpawn(mob, 1)}>Gerar 1</button>
        <button onClick={() => game.devSpawn(mob, 5)}>Gerar 5</button>
        <button onClick={() => { game.mobs = []; game.changed(); }}>Remover todas</button>
      </div>
      <h4>Mundo</h4>
      <div className="dev-row">
        Hora <input type="range" min={0} max={23.9} step={0.1} value={game.time.hour} onChange={(e) => { game.time.hour = +e.target.value; game.changed(); }} />
        <button onClick={() => { game.devReactivate(); }}>Reativar Forja</button>
        <button onClick={() => { if (!game.forge.active) game.devReactivate(); game.startInvasion(); }}>Simular invasão</button>
      </div>
      <h4>Ato II</h4>
      <div className="dev-row">
        <button onClick={() => { game.objectives.add('forja'); game.objectives.add('invasao'); game.changed(); }}>Ir para o Ato II</button>
        <button onClick={() => game.devTeleport(GUARANTEED_DESCENT.x, GUARANTEED_DESCENT.y + 1, DEEP)}>Ir às profundezas</button>
        <button onClick={() => { if (!game.forge.active) game.devReactivate(); game.devGive('selo_guardiao', 1); game.devTeleport(0, 1, SURFACE); game.summonGuardian(); }}>Invocar Guardião</button>
        <button onClick={() => { if (!game.forge.active) game.devReactivate(); game.devGive('coracao_guardiao', 1); game.evolveForge(); }}>Evoluir Forja</button>
        <button onClick={() => { game.devSpawn('ovelhaca', 2); game.devSpawn('cocatriz', 2); }}>Animais</button>
      </div>
      <h4>Ato V</h4>
      <div className="dev-row">
        <button onClick={() => { ['forja', 'invasao', 'guardiao', 'evoluir', 'tita', 'forja3', 'focos', 'forja4'].forEach((o) => game.objectives.add(o)); game.act = Math.max(game.act, 4); if (!game.forge.active) game.devReactivate(); game.forge.level = Math.max(game.forge.level, 4); game.changed(); }}>Ir para o Ato V</button>
        <button onClick={() => game.devTeleport(ALTAR_CRYSTAL.x, ALTAR_CRYSTAL.y + 2, SURFACE)}>Altar de Cristal</button>
        <button onClick={() => game.devTeleport(ALTAR_ABYSS.x, ALTAR_ABYSS.y - 2, ABYSS)}>Altar Abissal</button>
        <button onClick={() => game.devTeleport(ALTAR_CORRUPT.x, ALTAR_CORRUPT.y + 2, SURFACE)}>Altar Corrompido</button>
        <button onClick={() => { ['artefato_cristal', 'artefato_abismo', 'artefato_corrupcao'].forEach((i) => game.devGive(i, 1)); game.devGive('po_arcano', 20); }}>Artefatos</button>
        <button onClick={() => { game.devGive('chave_santuario', 1); game.devGive('lingote_primordial', 30); ['sword_primordial', 'armadura_primordial', 'ancora_nexus'].forEach((i) => game.devGive(i, 1)); }}>Kit final</button>
        <button onClick={() => game.devTeleport(SANCTUARY.x, SANCTUARY.y - SANCT_R - 4, SURFACE)}>Portão do Santuário</button>
      </div>
      <h4>Ato IV</h4>
      <div className="dev-row">
        <button onClick={() => { ['forja', 'invasao', 'guardiao', 'evoluir', 'tita', 'forja3'].forEach((o) => game.objectives.add(o)); game.act = Math.max(game.act, 3); if (!game.forge.active) game.devReactivate(); game.forge.level = Math.max(game.forge.level, 3); game.changed(); }}>Ir para o Ato IV</button>
        <button onClick={() => { game.devGive('cristal_magico', 12); game.devGive('lingote_mithril', 6); game.devGive('po_arcano', 10); }}>Custo da Forja Etérea</button>
        <button onClick={() => game.devTeleport(GUARANTEED_CRYSTAL.x, GUARANTEED_CRYSTAL.y, SURFACE)}>Floresta de Cristal</button>
        <button onClick={() => game.devTeleport(GUARANTEED_FOCI[0].x, GUARANTEED_FOCI[0].y - 8, SURFACE)}>Foco de Corrupção</button>
        <button onClick={() => game.devTeleport(GUARANTEED_KEEP.x, GUARANTEED_KEEP.y - 10, SURFACE)}>Fortaleza</button>
        <button onClick={() => { ['lamina_cristalina', 'arco_prismatico', 'chakram_tempestade', 'armadura_mithril', 'amuleto_purificador'].forEach((i) => game.devGive(i, 1)); game.devGive('flecha', 50); }}>Especiais</button>
        <button onClick={() => ['torre_fogo', 'torre_gelo', 'torre_raio', 'armazem', 'colheitadeira'].forEach((i) => game.devGive(i, 1))}>Torres e máquinas</button>
      </div>
      <h4>Ato III</h4>
      <div className="dev-row">
        <button onClick={() => { ['forja', 'invasao', 'guardiao', 'evoluir'].forEach((o) => game.objectives.add(o)); game.act = Math.max(game.act, 2); if (!game.forge.active) game.devReactivate(); game.forge.level = Math.max(game.forge.level, 2); game.changed(); }}>Ir para o Ato III</button>
        <button onClick={() => game.devTeleport(GUARANTEED_ABYSS.x, GUARANTEED_ABYSS.y + 2, ABYSS)}>Cavernas Profundas</button>
        <button onClick={() => game.devTeleport(GUARANTEED_BURIED.x - 2, GUARANTEED_BURIED.y - 2, ABYSS)}>Ruína Enterrada</button>
        <button onClick={() => game.devTeleport(TITAN_ARENA.x, TITAN_ARENA.y - 12, ABYSS)}>Arena do Titã</button>
        <button onClick={() => game.devTeleport(NEST.x, NEST.y - 9, DEEP)}>Ninho da Matriarca</button>
        <button onClick={() => { game.devGive('lingote_prata', 30); game.devGive('gema', 10); game.devGive('seda_real', 2); ['sword_prata', 'bow_prata', 'pickaxe_prata', 'armadura_prata'].forEach((i) => game.devGive(i, 1)); }}>Kit de prata</button>
        <button onClick={() => { game.devGive('extrator', 2); game.devGive('transportador', 20); game.devGive('bau', 2); }}>Kit de automação</button>
        <button onClick={() => game.devRevealMap()}>Revelar mapa</button>
      </div>
      <div className="dev-row">
        X <input type="number" value={tx} onChange={(e) => setTx(+e.target.value)} style={{ width: 60 }} />
        Y <input type="number" value={ty} onChange={(e) => setTy(+e.target.value)} style={{ width: 60 }} />
        <button onClick={() => game.devTeleport(tx, ty)}>Teleportar</button>
        <button onClick={() => game.devTeleport(0, 1, SURFACE)}>Forja</button>
        <button onClick={() => game.devTeleport(GUARANTEED_RUIN.x, GUARANTEED_RUIN.y + 6, SURFACE)}>Ruína</button>
        <button onClick={() => { const e = game.devNearestEntrance(); if (e) game.devTeleport(e.x, e.y + 1, game.player.layer); }}>Entrada de caverna</button>
        <button onClick={() => { const e = game.devNearestEntrance(); if (e) game.devTeleport(e.x, e.y + 1, CAVE); }}>Ir à caverna</button>
      </div>
      <h4>Distribuição de modificadores</h4>
      <div className="dev-row">
        <select value={modCat} onChange={(e) => setModCat(e.target.value as GearCategory)}>
          {Object.values(CATEGORIES).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select value={modRar} onChange={(e) => setModRar(e.target.value as Rarity)}>
          <option value="comum">comum</option>
          <option value="incomum">incomum</option>
          <option value="raro">raro</option>
        </select>
        <button onClick={() => setDist(game.devRollModifiers(modCat, modRar, 1000))}>Sortear 1000</button>
      </div>
      {dist.length > 0 && (
        <div className="dist small">
          {dist.slice(0, 14).map((x) => <div key={x.name}>{x.name}: {(x.count / 10).toFixed(1)}%</div>)}
        </div>
      )}
    </div>
  );
}
