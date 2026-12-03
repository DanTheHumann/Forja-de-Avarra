import { useEffect, useMemo, useRef, useState } from 'react';
import type { Game } from '../game/game';
import { REACTIVATION_COST, OBJECTIVES, ACT2_OBJECTIVES, ACT3_OBJECTIVES, ACT4_OBJECTIVES, ACT5_OBJECTIVES, POSTGAME_OBJECTIVES, FORGE4_COST, FORGE5_COST } from '../game/game';
import { LORE } from '../content/lore';
import { item, CATEGORIES } from '../content/items';
import { STATION_NAMES, type Recipe } from '../content/recipes';
import { CREATURES } from '../content/creatures';
import { ESSENCES, essence, essenceItemId } from '../content/essences';
import { displayName, repairCost, recycleResult, reforgeCost, canInsertEssence, gearStats, type ItemStack, type Cost } from '../game/gear';
import { ItemSlot, Icon } from './ItemSlot';
import { drawMap } from '../render/renderer';

export type HoverFn = (s: ItemStack | null, e?: React.MouseEvent) => void;

function slotMouse(game: Game, c: 'inv' | 'chest', i: number) {
  return (e: React.MouseEvent) => {
    e.preventDefault();
    if (e.button === 1 || (e.button === 0 && (e.ctrlKey || e.altKey))) game.slotClick(c, i, 'fav');
    else if (e.button === 0 && e.shiftKey) game.slotClick(c, i, 'shift');
    else if (e.button === 0) game.slotClick(c, i, 'left');
    else if (e.button === 2) game.slotClick(c, i, 'right');
  };
}

function matches(s: ItemStack | null, q: string) {
  if (!q || !s) return true;
  return displayName(s).toLowerCase().includes(q.toLowerCase()) || item(s.id).kind.includes(q.toLowerCase());
}

export function InventoryGrid({ game, onHover, search = '' }: { game: Game; onHover: HoverFn; search?: string }) {
  const slots = game.inventory.slots;
  return (
    <div className="inv-grid">
      {slots.map((s, i) => (
        <ItemSlot key={i} stack={s} selected={i === game.player.selected} dim={!matches(s, search)} label={i < 9 ? String(i + 1) : undefined}
          onMouseDown={slotMouse(game, 'inv', i)} onHover={onHover} />
      ))}
    </div>
  );
}

function CostList({ game, costs, times = 1, network = false }: { game: Game; costs: Cost[]; times?: number; network?: boolean }) {
  return (
    <div className="costs">
      {costs.map((c) => {
        const have = network ? game.itemCount(c.id) : game.inventory.count(c.id);
        const need = c.count * times;
        return (
          <div key={c.id} className={`cost ${have >= need ? 'ok' : 'miss'}`}>
            <Icon id={c.id} size={20} /> {item(c.id).name} <b>{have}/{need}</b>
          </div>
        );
      })}
    </div>
  );
}

export function EquipmentPanel({ game, onHover }: { game: Game; onHover: HoverFn }) {
  const st = game.equipStats();
  const labels = ['Armadura', 'Acessório', 'Acessório'];
  const lines = [
    st.def ? `Defesa ${st.def} (−${Math.round((1 - 15 / (15 + st.def)) * 100)}% de dano)` : 'Sem defesa',
    st.speed ? `Velocidade ${st.speed > 0 ? '+' : ''}${Math.round(st.speed * 100)}%` : '',
    st.regen ? `Regeneração +${st.regen}/s` : '',
    st.light ? `Luz +${st.light}` : '',
    st.dmg ? `Dano +${Math.round(st.dmg * 100)}%` : '',
    st.crit ? `Crítico +${Math.round(st.crit * 100)}%` : '',
    st.rollCd ? `Rolamento −${Math.round(st.rollCd * 100)}% recarga` : '',
    st.magnet > 1 ? `Coleta ×${st.magnet}` : '',
    st.immune.size ? `Imune: ${[...st.immune].map((i) => ({ poison: 'veneno', bleed: 'sangramento', slow: 'lentidão', root: 'teias' } as Record<string, string>)[i]).join(', ')}` : '',
  ].filter(Boolean);
  return (
    <div className="equip">
      <div className="group">Equipamento</div>
      <div className="equip-slots">
        {game.equipment.map((s, i) => (
          <div key={i} className="equip-slot">
            <ItemSlot stack={s} onHover={onHover} onMouseDown={(e) => { e.preventDefault(); game.equipClick(i); }} />
            <span className="small muted">{labels[i]}</span>
          </div>
        ))}
      </div>
      <div className="small equip-stats">{lines.map((l) => <div key={l}>{l}</div>)}</div>
    </div>
  );
}

export function InventoryPanel({ game, onHover }: { game: Game; onHover: HoverFn }) {
  const [search, setSearch] = useState('');
  return (
    <div className="panel-row">
      <div className="panel">
        <div className="panel-head">
          <h2>Inventário</h2>
          <input className="search" placeholder="Buscar..." value={search} onChange={(e) => setSearch(e.target.value)} />
          <button onClick={() => game.sortInventory()} title="Ordena a mochila (a barra de atalhos é mantida)">Ordenar</button>
        </div>
        <InventoryGrid game={game} onHover={onHover} search={search} />
        <EquipmentPanel game={game} onHover={onHover} />
        <div className="panel-foot">
          <div className="trash slot" title="Lixeira: clique com um item na mão para descartá-lo" onMouseDown={() => game.trashHeld()}>🗑</div>
          <div className="help">
            Clique: pegar/colocar · Direito: dividir · Shift: mover rápido ou equipar · Ctrl/Alt: favoritar ★ · Clique fora do painel: soltar no chão
          </div>
        </div>
      </div>
      <CraftingPanel game={game} onHover={onHover} />
    </div>
  );
}

export function CraftingPanel({ game, onHover }: { game: Game; onHover: HoverFn }) {
  const recipes = game.availableRecipes();
  const [sel, setSel] = useState<string | null>(null);
  const [custom, setCustom] = useState(1);
  const [onlyCraftable, setOnlyCraftable] = useState(false);
  const recipe = recipes.find((r) => r.id === sel) ?? recipes[0];
  const stations = game.stations();
  const groups = useMemo(() => {
    const m = new Map<string, Recipe[]>();
    for (const r of recipes) {
      if (onlyCraftable && game.maxCraft(r) === 0) continue;
      const k = `${STATION_NAMES[r.station]} · ${r.group}`;
      if (!m.has(k)) m.set(k, []);
      m.get(k)!.push(r);
    }
    return [...m];
  }, [recipes.length, onlyCraftable, game.inventory.slots.map((s) => s?.count ?? 0).join()]);
  const max = recipe ? game.maxCraft(recipe) : 0;
  const out = recipe ? item(recipe.out) : null;
  return (
    <div className="panel craft">
      <div className="panel-head">
        <h2>Fabricação</h2>
        <label className="small"><input type="checkbox" checked={onlyCraftable} onChange={(e) => setOnlyCraftable(e.target.checked)} /> só disponíveis</label>
      </div>
      <div className="stations small">
        Estações próximas: {[...stations].map((s) => STATION_NAMES[s]).join(', ')}
        {game.storageActive() && game.inNexusRadius(game.player.x, game.player.y, game.player.layer) && <span className="good"> · rede de armazéns ativa (usa os baús do Nexus)</span>}
        {!stations.has('workbench') && <span className="muted"> — posicione uma Bancada para mais receitas</span>}
      </div>
      <div className="recipe-list">
        {groups.map(([gname, rs]) => (
          <div key={gname}>
            <div className="group">{gname}</div>
            <div className="recipe-icons">
              {rs.map((r) => (
                <div key={r.id} className={`recipe${recipe?.id === r.id ? ' sel' : ''}${game.maxCraft(r) > 0 ? '' : ' off'}`} onClick={() => setSel(r.id)}
                  onMouseEnter={(e) => onHover({ id: r.out, count: r.count }, e)} onMouseLeave={() => onHover(null)} title={item(r.out).name}>
                  <Icon id={r.out} />
                  {r.count > 1 && <span className="count">{r.count}</span>}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      {recipe && out && (
        <div className="craft-detail">
          <div className="craft-title"><Icon id={recipe.out} /> <b>{out.name}</b> {recipe.count > 1 && `×${recipe.count}`}</div>
          <div className="muted small">{out.desc}{out.gear ? ' Raridade e modificador são sorteados.' : ''}</div>
          <CostList game={game} costs={recipe.ins} network />
          <div className="craft-buttons">
            <button disabled={max < 1} onClick={() => game.craft(recipe, 1)}>Criar 1</button>
            <button disabled={max < 5} onClick={() => game.craft(recipe, 5)}>Criar 5</button>
            <button disabled={max < 1} onClick={() => game.craft(recipe, max)}>Máx ({max})</button>
            <input type="number" min={1} max={Math.max(1, max)} value={custom} onChange={(e) => setCustom(Math.max(1, +e.target.value || 1))} />
            <button className="primary" disabled={max < custom} onClick={() => game.craft(recipe, custom)}>Criar</button>
          </div>
        </div>
      )}
    </div>
  );
}

export function ChestPanel({ game, onHover }: { game: Game; onHover: HoverFn }) {
  const slots = game.containerSlots('chest');
  if (!slots) return null;
  const take = () => {
    slots.forEach((s, i) => {
      if (!s) return;
      const left = game.inventory.add(s);
      slots[i] = left > 0 ? { ...s, count: left } : null;
    });
    game.changed();
  };
  return (
    <div className="panel-row">
      <div className="panel">
        <div className="panel-head">
          <h2>Baú</h2>
          <button onClick={take}>Pegar tudo</button>
        </div>
        <div className="inv-grid chest">
          {slots.map((s, i) => (
            <ItemSlot key={i} stack={s} onMouseDown={slotMouse(game, 'chest', i)} onHover={onHover} />
          ))}
        </div>
        <div className="help">Shift+clique move itens entre o baú e o inventário.</div>
      </div>
      <div className="panel">
        <div className="panel-head"><h2>Inventário</h2></div>
        <InventoryGrid game={game} onHover={onHover} />
      </div>
    </div>
  );
}

export function ForgePanel({ game, onHover }: { game: Game; onHover: HoverFn }) {
  const f = game.forge;
  const gearList = game.inventory.slots.filter((s): s is ItemStack => !!s?.gear);
  const selected = gearList.find((s) => s.gear!.uid === game.ui.forgeUid) ?? gearList[0] ?? null;
  const setSel = (uid: number) => {
    game.ui.forgeUid = uid;
    game.changed();
  };

  if (!f.active) {
    const ok = game.inventory.hasAll(REACTIVATION_COST);
    return (
      <div className="panel-row">
        <div className="panel forge">
          <div className="panel-head"><h2>A Forja Adormecida</h2></div>
          <p>
            Uma forja de pedra coberta de runas apagadas. Ao lado, um cristal — o <b>Nexus</b> — pulsa debilmente, ainda conectado a mecanismos que você
            não compreende.
          </p>
          <p>Para despertá-la, ofereça metal refinado, pedra e um fragmento da antiga civilização:</p>
          <CostList game={game} costs={REACTIVATION_COST} />
          <p className="muted small">
            Dicas: minério de cobre aparece em rochas alaranjadas e nas cavernas. Funda-o em uma Fornalha (bancada → fornalha). Núcleos Rúnicos repousam em
            baús de ruínas antigas — há uma ruína a noroeste daqui.
          </p>
          <button className="primary big" disabled={!ok} onClick={() => game.reactivateForge()}>Reativar a Forja</button>
        </div>
      </div>
    );
  }

  const st = selected ? gearStats(selected) : null;
  const rc = selected ? repairCost(selected) : null;
  const rec = selected ? recycleResult(selected) : [];
  const rf = selected ? reforgeCost(selected) : null;
  const ready = game.forgeReady();
  const essences = Object.values(ESSENCES).filter((e) => game.inventory.count(essenceItemId(e.id)) > 0);
  return (
    <div className="panel-row">
      <div className="panel forge">
        <div className="panel-head">
          <h2>{f.level >= 2 ? 'Forja Desperta' : 'Forja Mágica'}</h2>
          <span className="small">Nível {f.level} · raio do Nexus {game.nexusRadius()} · Nexus: {Math.ceil(f.nexusHp)}/{f.nexusMax}{f.weakened && <b className="bad"> — ENFRAQUECIDO até o amanhecer</b>}</span>
        </div>
        {game.anchor && (
          <div className="ritual">
            <div>
              <b>Âncora do Nexus</b> — viagem rápida até a âncora posicionada.
              <div><button onClick={() => game.travelToAnchor()}>Viajar até a Âncora</button></div>
            </div>
          </div>
        )}
        {f.level === 4 && (
          <div className="ritual">
            <div>
              <b>Forja Primordial</b> — os três artefatos das Provações despertam o Nexus por inteiro: equipamentos primordiais, a Chave do Santuário e raio do Nexus 20 → 26.
              <CostList game={game} costs={FORGE5_COST} />
              <div><button className="primary" disabled={!game.canEvolveForge5()} onClick={() => game.evolveForge5()}>Despertar a Forja Primordial</button></div>
            </div>
          </div>
        )}
        {game.campaignComplete && (
          <div className="ritual">
            <div>
              <b>Ecos dos Chefes</b> — a Forja pode recriar versões fortalecidas (vida ×1,8, dano ×1,4) dos inimigos que você derrotou. Custo: 5 pó arcano. Recompensa: pó arcano, lingotes primordiais e uma essência.
              <div className="echo-list">
                {game.echoAvailable().map((e) => (
                  <button key={e.id} disabled={!!game.guardian() || game.inventory.count('po_arcano') < 5} onClick={() => game.summonEcho(e.id)}>Eco: {e.name}</button>
                ))}
              </div>
            </div>
          </div>
        )}
        {f.active && (
          <div className="ritual">
            <div>
              <b>Defesa da Forja</b> — opcional. Com as invasões ligadas, hordas de goblins e hobgoblins atacam o Nexus a cada poucas noites, com aviso às 17h. Torres gastam munição de verdade: abasteça com [E], um baú vizinho, a Oficina de Munição ou o Armazém Rúnico.
              <div className="small">Horda nº {game.defense.wave + 1}{game.defense.active ? ' — em andamento' : game.defense.warned ? ' — chega às 20h' : ''}</div>
              <div className="row-btns">
                <button className={game.defense.enabled ? 'primary' : ''} onClick={() => game.setInvasions(!game.defense.enabled)}>Invasões: {game.defense.enabled ? 'ligadas' : 'desligadas'}</button>
                <button className="danger" disabled={!!game.canStartInvasion()} onClick={() => { game.setPanel('none'); game.startInvasion(); }}>Chamar a horda agora</button>
              </div>
            </div>
          </div>
        )}
        {f.level === 3 && (
          <div className="ritual">
            <div>
              <b>Forja Etérea</b> — cristais mágicos e mithril elevam a Forja ao nível 4: torres elementais, Armazém Rúnico, Colheitadeira, equipamentos de mithril e especiais, e raio do Nexus 16 → 20.
              <CostList game={game} costs={FORGE4_COST} />
              <div><button className="primary" disabled={!game.canEvolveForge4()} onClick={() => game.evolveForge4()}>Despertar a Forja Etérea</button></div>
            </div>
          </div>
        )}
        {(game.inventory.count('selo_guardiao') > 0 || game.inventory.count('coracao_guardiao') > 0 || game.inventory.count('nucleo_tita') > 0) && (
          <div className="ritual">
            {game.inventory.count('nucleo_tita') > 0 && f.level === 2 && (
              <div>
                <b>Núcleo do Titã</b> — com ele a Forja passa a manipular materiais mágicos avançados: joias especializadas com gemas, raio do Nexus 13 → 16 e Nexus ainda mais resistente.
                <div><button className="primary" onClick={() => game.evolveForge3()}>Forja Arcana (nível 3)</button></div>
              </div>
            )}
            {game.inventory.count('coracao_guardiao') > 0 && f.level < 2 && (
              <div>
                <b>Coração do Guardião</b> — a Forja pode absorvê-lo e despertar por completo: raio do Nexus 8 → 13, Nexus mais resistente e máquinas mágicas.
                <div><button className="primary" onClick={() => game.evolveForge()}>Evoluir a Forja</button></div>
              </div>
            )}
            {game.inventory.count('selo_guardiao') > 0 && (
              <div>
                <b>Selo do Guardião</b> — oferecê-lo desperta o Guardião do Nexus junto à Forja. Prepare armadura, comida e espaço para se esquivar.
                {game.canSummonGuardian() && <div className="small bad">{game.canSummonGuardian()}</div>}
                <div><button className="danger" disabled={!!game.canSummonGuardian()} onClick={() => game.summonGuardian()}>Despertar o Guardião</button></div>
              </div>
            )}
          </div>
        )}
        <div className="forge-cols">
          <div className="forge-list">
            {gearList.length === 0 && <div className="muted">Nenhum equipamento no inventário.</div>}
            {gearList.map((s) => (
              <div key={s.gear!.uid} className={`forge-item${selected === s ? ' sel' : ''}`} onClick={() => setSel(s.gear!.uid)} onMouseEnter={(e) => onHover(s, e)} onMouseLeave={() => onHover(null)}>
                <ItemSlot stack={s} />
                <span>{displayName(s)}</span>
              </div>
            ))}
          </div>
          {selected && st && (
            <div className="forge-detail">
              <h3>{displayName(selected)}</h3>
              <div className="kv">
                <span>Categoria</span><b>{CATEGORIES[st.category].name}</b>
                <span>Material</span><b>{item(selected.id).gear!.material}</b>
                <span>Raridade</span><b>{selected.gear!.rarity}</b>
                <span>Dano</span><b>{st.damage}</b>
                <span>Durabilidade</span><b className={selected.gear!.durability === 0 ? 'bad' : ''}>{selected.gear!.durability}/{selected.gear!.maxDurability}</b>
              </div>

              <div className="forge-action">
                <h4>Reparo mágico</h4>
                <div className="muted small">Preserva modificador e essência.</div>
                {rc ? <CostList game={game} costs={rc} /> : <div className="muted small">Em perfeito estado.</div>}
                <button disabled={!ready || !rc || !game.inventory.hasAll(rc)} onClick={() => game.repair(selected.gear!.uid)}>Reparar</button>
              </div>

              <div className="forge-action">
                <h4>Essência</h4>
                <div>
                  Instalada: {selected.gear!.essence ? <b style={{ color: essence(selected.gear!.essence)!.color }}>{essence(selected.gear!.essence)!.name}</b> : <span className="muted">nenhuma</span>}{' '}
                  {selected.gear!.essence && <button disabled={!ready} onClick={() => game.removeEssence(selected.gear!.uid)}>Remover</button>}
                </div>
                <div className="ess-list">
                  {essences.length === 0 && <div className="muted small">Derrote criaturas para obter essências.</div>}
                  {essences.map((e) => {
                    const ok = canInsertEssence(selected, e.id);
                    return (
                      <button key={e.id} disabled={!ready || !ok} title={`${e.desc}\nCompatível com: ${e.compatible.map((c) => CATEGORIES[c].name).join(', ')}`}
                        onClick={() => game.insertEssence(selected.gear!.uid, e.id)}>
                        <Icon id={essenceItemId(e.id)} size={18} /> {e.name} ×{game.inventory.count(essenceItemId(e.id))}{!ok && ' (incompatível)'}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="forge-action">
                <h4>Reforjar</h4>
                <div className="muted small">Sorteia um novo modificador (a raridade influencia as chances).</div>
                {rf && <CostList game={game} costs={rf} />}
                <button disabled={!ready || !rf || !game.inventory.hasAll(rf)} onClick={() => game.reforge(selected.gear!.uid)}>Reforjar</button>
              </div>

              <div className="forge-action">
                <h4>Reciclar</h4>
                <div className="small">Resultado: {rec.map((c) => `${c.count}× ${item(c.id).name}`).join(', ') || 'nada'}</div>
                {selected.gear!.essence && <div className="bad small">A essência instalada será destruída! Remova-a antes.</div>}
                {selected.fav && <div className="muted small">Itens favoritos não podem ser reciclados.</div>}
                <button className="danger" disabled={!ready || !!selected.fav} onClick={() => game.recycle(selected.gear!.uid)}>Reciclar</button>
              </div>
            </div>
          )}
        </div>
      </div>
      <CraftingPanel game={game} onHover={onHover} />
    </div>
  );
}

export function BestiaryPanel({ game }: { game: Game }) {
  const list = Object.values(CREATURES);
  const [sel, setSel] = useState((list.find((x) => game.bestiary[x.id].seen) ?? list[0]).id);
  const c = CREATURES[sel];
  const b = game.bestiary[sel];
  return (
    <div className="panel-row">
      <div className="panel bestiary">
        <div className="panel-head"><h2>Bestiário</h2><span className="small">{list.filter((x) => game.bestiary[x.id].seen).length}/{list.length} descobertas</span></div>
        <div className="best-cols">
          <div className="best-list">
            {list.map((x) => (
              <div key={x.id} className={`best-item${sel === x.id ? ' sel' : ''}`} onClick={() => setSel(x.id)}>
                {game.bestiary[x.id].seen ? x.name : '???'}
              </div>
            ))}
          </div>
          <div className="best-detail">
            {!b.seen ? (
              <div className="muted">Criatura ainda não encontrada.</div>
            ) : (
              <>
                <h3>{c.name}</h3>
                <div className="kv">
                  <span>Família</span><b>{c.family}</b>
                  <span>Habitat</span><b>{c.habitat}</b>
                  <span>Derrotados</span><b>{b.kills}</b>
                </div>
                <p>{b.kills >= 1 ? c.behavior : <span className="muted">Derrote para registrar o comportamento.</span>}</p>
                {b.kills >= 1 && <p><b>Recursos:</b> {c.drops.map((d) => item(d.item).name).join(', ')}</p>}
                {b.kills >= 3 ? (
                  <>
                    <p><b>Resistências:</b> {c.resist}</p>
                    <p><b>Vulnerabilidades:</b> {c.weakness}</p>
                    <p><b>Vida:</b> {c.hp} · <b>Defesa:</b> {c.def} · <b>Dano:</b> {c.damage}</p>
                  </>
                ) : (
                  b.kills >= 1 && <p className="muted small">Derrote {3 - b.kills} mais para revelar resistências.</p>
                )}
                {c.essence && (
                  <p>
                    <b>Essência:</b>{' '}
                    {b.essence ? (
                      <span style={{ color: ESSENCES[c.essence.id].color }}>
                        {ESSENCES[c.essence.id].name} — {ESSENCES[c.essence.id].desc} (compatível: {ESSENCES[c.essence.id].compatible.map((x) => CATEGORIES[x].name).join(', ')})
                      </span>
                    ) : (
                      <span className="muted">desconhecida</span>
                    )}
                  </p>
                )}
              </>
            )}
          </div>
        </div>
        {([['Ato I — O Despertar', OBJECTIVES], ...(game.act >= 2 ? [['Ato II — Além das planícies', ACT2_OBJECTIVES]] : []), ...(game.act >= 3 ? [['Ato III — As profundezas de Avarra', ACT3_OBJECTIVES]] : []), ...(game.act >= 4 ? [['Ato IV — A era da magia', ACT4_OBJECTIVES]] : []), ...(game.act >= 5 ? [['Ato V — O destino de Avarra', ACT5_OBJECTIVES]] : []), ...(game.act >= 6 ? [['pós-jogo', POSTGAME_OBJECTIVES]] : [])] as [string, typeof OBJECTIVES][]).map(([title, list]) => (
          <div key={title}>
            <h3>Objetivos do {title}</h3>
            <ul className="objectives">
              {list.map((o) => (
                <li key={o.id} className={game.objectives.has(o.id) ? 'done' : ''}>{game.objectives.has(o.id) ? '✔' : '○'} {o.text}</li>
              ))}
            </ul>
          </div>
        ))}
        <h3>Registros da antiga civilização ({game.lore.size}/{LORE.length})</h3>
        <ul className="objectives">
          {LORE.map((l, i) => (
            <li key={i} className={game.lore.has(i) ? 'lore-item' : 'muted'} onClick={() => { if (game.lore.has(i)) { game.ui.loreId = i; game.setPanel('lore'); } }}>
              {game.lore.has(i) ? `📜 ${l.title}` : '??? — inscrição ainda não encontrada'}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function EndingPanel({ game }: { game: Game }) {
  const kills = Object.values(game.bestiary).reduce((n, b) => n + b.kills, 0);
  const seen = Object.values(game.bestiary).filter((b) => b.seen).length;
  return (
    <div className="panel-row">
      <div className="panel ending">
        <h1>O destino de Avarra</h1>
        <p className="lore-text">{LORE[8].text}</p>
        <div className="kv">
          <span>Dias em Avarra</span><b>{game.time.day}</b>
          <span>Nível da Forja</span><b>{game.forge.level}{game.forge.level >= 5 ? ' — Primordial' : ''}</b>
          <span>Criaturas derrotadas</span><b>{kills}</b>
          <span>Bestiário</span><b>{seen}/{Object.keys(game.bestiary).length}</b>
          <span>Registros</span><b>{game.lore.size}/{LORE.length}</b>
          <span>Focos purificados</span><b>{game.destroyedFoci.size}</b>
        </div>
        <p className="muted">Pós-jogo liberado: Ecos fortalecidos dos chefes na Forja, chefes opcionais, bestiário e registros completos, e o mundo inteiro para construir e automatizar.</p>
        <button className="primary big" onClick={() => game.setPanel('none')}>Continuar explorando</button>
      </div>
    </div>
  );
}

export function LorePanel({ game }: { game: Game }) {
  const l = LORE[game.ui.loreId] ?? LORE[0];
  return (
    <div className="panel-row">
      <div className="panel lore">
        <div className="panel-head"><h2>{l.title}</h2><span className="small muted">Registro {game.ui.loreId + 1} de {LORE.length}</span></div>
        <p className="lore-text">{l.text}</p>
        <button onClick={() => game.setPanel('none')}>Fechar</button>
      </div>
    </div>
  );
}

export function MapPanel({ game }: { game: Game }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [zoom, setZoom] = useState(3);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d')!;
    drawMap(ctx, game, game.player.x, game.player.y, c.width, c.height, zoom, true);
  });
  return (
    <div className="panel-row">
      <div className="panel map">
        <div className="panel-head">
          <h2>Mapa — {game.player.layer === 0 ? 'Superfície' : 'Cavernas'}</h2>
          <button onClick={() => setZoom((z) => Math.max(1, z - 1))}>−</button>
          <button onClick={() => setZoom((z) => Math.min(8, z + 1))}>+</button>
          <span className="small muted">Amarelo: entradas de caverna · Azul: baús · Vermelho: pertences perdidos</span>
        </div>
        <canvas ref={ref} width={720} height={480} className="map-canvas" />
      </div>
    </div>
  );
}
