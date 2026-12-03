import { item, RARITY_INFO, CATEGORIES, MATERIALS } from '../content/items';
import { modifier } from '../content/modifiers';
import { essence } from '../content/essences';
import { itemIconUrl } from '../render/sprites';
import { displayName, gearStats, type ItemStack } from '../game/gear';
import type { ReactNode } from 'react';

export function Icon({ id, size = 32 }: { id: string; size?: number }) {
  return <img className="pix" src={itemIconUrl(id)} width={size} height={size} alt="" draggable={false} />;
}

export function ItemSlot({
  stack, selected, dim, onMouseDown, onHover, label,
}: {
  stack: ItemStack | null;
  selected?: boolean;
  dim?: boolean;
  label?: string;
  onMouseDown?: (e: React.MouseEvent) => void;
  onHover?: (s: ItemStack | null, e?: React.MouseEvent) => void;
}) {
  const g = stack?.gear;
  const border = g ? RARITY_INFO[g.rarity].color : undefined;
  return (
    <div
      className={`slot${selected ? ' sel' : ''}${dim ? ' dim' : ''}`}
      style={border && g!.rarity !== 'comum' ? { borderColor: border } : undefined}
      onMouseDown={onMouseDown}
      onContextMenu={(e) => e.preventDefault()}
      onMouseEnter={(e) => onHover?.(stack, e)}
      onMouseMove={(e) => onHover?.(stack, e)}
      onMouseLeave={() => onHover?.(null)}
    >
      {label && <span className="slot-label">{label}</span>}
      {stack && <Icon id={stack.id} />}
      {stack && stack.count > 1 && <span className="count">{stack.count}</span>}
      {stack?.fav && <span className="fav">★</span>}
      {g?.essence && <span className="ess" style={{ background: essence(g.essence)?.color }} />}
      {g && g.durability < g.maxDurability && (
        <span className="dur">
          <span style={{ width: `${(g.durability / g.maxDurability) * 100}%`, background: g.durability === 0 ? '#f44' : g.durability / g.maxDurability < 0.3 ? '#fa4' : '#6d6' }} />
        </span>
      )}
    </div>
  );
}

const pct = (v: number) => `${v > 0 ? '+' : ''}${Math.round(v * 100)}%`;

export function ItemTooltipBody({ stack, compare }: { stack: ItemStack; compare?: ItemStack | null }) {
  const d = item(stack.id);
  const g = stack.gear;
  const st = gearStats(stack);
  const cmp = compare && compare !== stack ? gearStats(compare) : null;
  const md = modifier(g?.modifier);
  const ess = essence(g?.essence);
  const diff = (a: number, b: number | undefined, lowerBetter = false): ReactNode => {
    if (b === undefined) return null;
    const dlt = a - b;
    if (Math.abs(dlt) < 0.01) return null;
    const good = lowerBetter ? dlt < 0 : dlt > 0;
    return <span className={good ? 'good' : 'bad'}> ({dlt > 0 ? '+' : ''}{Number.isInteger(dlt) ? dlt : dlt.toFixed(2)})</span>;
  };
  return (
    <div>
      <div className="tt-name" style={{ color: g ? RARITY_INFO[g.rarity].color : '#fff' }}>{displayName(stack)}</div>
      {g && (
        <div className="tt-sub">
          {RARITY_INFO[g.rarity].name} · {CATEGORIES[d.gear!.category].name} · {MATERIALS[g.material].name}
        </div>
      )}
      {st && (
        <div className="tt-stats">
          {CATEGORIES[st.category].weapon || st.category ? <div>Dano: {st.damage}{diff(st.damage, cmp?.damage)}</div> : null}
          <div>{st.category === 'bow' ? 'Recarga' : 'Intervalo'}: {st.cooldown.toFixed(2)}s{diff(+st.cooldown.toFixed(2), cmp ? +cmp.cooldown.toFixed(2) : undefined, true)}</div>
          <div>Crítico: {Math.round(st.critChance * 100)}%{diff(Math.round(st.critChance * 100), cmp ? Math.round(cmp.critChance * 100) : undefined)}</div>
          <div>Recuo: {st.knockback.toFixed(1)}</div>
          {st.category === 'bow' && <div>Vel. do projétil: {st.projectileSpeed.toFixed(1)}</div>}
          {st.toolPower > 0 && <div>Poder de coleta: {st.toolPower}</div>}
          <div>Durabilidade: {g!.durability}/{g!.maxDurability}{g!.durability === 0 && <span className="bad"> — QUEBRADO</span>}</div>
        </div>
      )}
      {md && (
        <div className="tt-mod">
          Modificador: <b>{md.name}</b>{' '}
          {Object.entries(md.stats).map(([k, v]) => (
            <span key={k} className={v! > 0 ? 'good' : 'bad'}>
              {({ dmg: 'dano', spd: 'velocidade', crit: 'crítico', kb: 'recuo', vel: 'vel. projétil', dur: 'durabilidade' } as Record<string, string>)[k]} {pct(v!)}{' '}
            </span>
          ))}
        </div>
      )}
      {g && !md && <div className="tt-mod muted">Sem modificador</div>}
      {g && <div className="tt-ess">Essência: {ess ? <span style={{ color: ess.color }}>{ess.name}</span> : <span className="muted">nenhuma</span>}</div>}
      {ess && <div className="muted small">{ess.desc}</div>}
      <div className="tt-desc">{d.desc}</div>
      {d.food && <div className="good">Clique para consumir</div>}
      {cmp && <div className="muted small">Comparando com: {displayName(compare!)}</div>}
    </div>
  );
}
