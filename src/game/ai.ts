import type { Game } from './game';
import type { Mob } from './entities';
import { moveBody } from '../engine/collision';
import { objDef } from '../content/tiles';

const setState = (m: Mob, s: Mob['state'], t: number) => {
  m.state = s;
  m.stateT = t;
};

function hasStatus(m: Mob, id: string) {
  return m.statuses.some((s) => s.id === id);
}

/** Escolhe o alvo: jogador ou (invasores) o Nexus. */
function target(game: Game, m: Mob): { x: number; y: number; isPlayer: boolean; dist: number } | null {
  const p = game.player;
  const pd = Math.hypot(p.x - m.x, p.y - m.y);
  const playerOk = !p.dead && p.layer === m.layer && !game.dev.god;
  if (m.invasion) {
    if (playerOk && pd < 6) return { x: p.x, y: p.y, isPlayer: true, dist: pd };
    if (!game.forge.weakened) {
      const n = game.nexusCenter();
      return { x: n.x, y: n.y, isPlayer: false, dist: Math.hypot(n.x - m.x, n.y - m.y) };
    }
    if (playerOk) return { x: p.x, y: p.y, isPlayer: true, dist: pd };
    return null;
  }
  if (playerOk && pd < m.def.aggroRange) return { x: p.x, y: p.y, isPlayer: true, dist: pd };
  return null;
}

function move(game: Game, m: Mob, dx: number, dy: number, dt: number, speedMul = 1) {
  const len = Math.hypot(dx, dy);
  let sp = m.def.speed * speedMul;
  if (hasStatus(m, 'slow')) sp *= 0.5;
  if (hasStatus(m, 'root')) sp = 0;
  let vx = 0;
  let vy = 0;
  if (len > 0.001 && sp > 0) {
    let ang = Math.atan2(dy, dx);
    if (m.steerT > 0) ang += m.steerAngle;
    vx = Math.cos(ang) * sp;
    vy = Math.sin(ang) * sp;
    if (Math.abs(vx) > 0.05) m.facing = vx > 0 ? 1 : -1;
  }
  vx += m.kbx;
  vy += m.kby;
  // espectros atravessam paredes
  const solid = m.def.id === 'espectro' ? () => false : game.mobSolid(m.layer);
  const blocked = moveBody(m, vx * dt, vy * dt, solid);
  if (blocked && len > 0.001 && m.steerT <= 0) {
    const o = objDef(game.world.obj(m.layer, blocked.tx, blocked.ty));
    if (m.invasion && o.structure) {
      // atacar a estrutura que bloqueia o caminho
      if (m.attackCd <= 0) {
        game.damageStructure(m.layer, blocked.tx, blocked.ty, m.def.damage);
        m.attackCd = m.def.attackCooldown;
        m.flash = 0.1;
      }
    } else {
      m.steerT = 0.6;
      m.steerAngle = (game.rng.chance(0.5) ? 1 : -1) * (Math.PI / 2.5);
    }
  }
}

function strike(game: Game, m: Mob, t: { x: number; y: number; isPlayer: boolean }) {
  if (t.isPlayer) game.damagePlayer(m.def.damage, m.x, m.y, m.def.onHit);
  else game.damageNexus(m.def.damage);
}

export function updateMob(game: Game, m: Mob, dt: number) {
  if (m.def.ai === 'boss') return game.updateBoss(m, dt);
  if (m.def.ai === 'static') {
    m.animT += dt;
    m.flash = Math.max(0, m.flash - dt);
    return;
  }
  m.animT += dt;
  m.stateT -= dt;
  m.attackCd -= dt;
  m.steerT -= dt;
  m.flash = Math.max(0, m.flash - dt);
  const kbDecay = Math.exp(-9 * dt);
  m.kbx *= kbDecay;
  m.kby *= kbDecay;

  const t = target(game, m);
  const ai = m.def.ai;

  if (ai === 'passive') {
    const p = game.player;
    if (m.fear > 0) {
      m.fear -= dt;
      move(game, m, m.x - p.x, m.y - p.y, dt, 1.7);
      return;
    }
    if (m.tamed) {
      const hd = Math.hypot(m.tamed.homeX - m.x, m.tamed.homeY - m.y);
      if (hd > 6) {
        move(game, m, m.tamed.homeX - m.x, m.tamed.homeY - m.y, dt, 0.6);
        return;
      }
    }
    if (m.stateT <= 0) {
      if (m.state === 'wander') setState(m, 'idle', 1 + game.rng.float() * 3);
      else {
        const a = game.rng.float() * Math.PI * 2;
        m.dirX = Math.cos(a);
        m.dirY = Math.sin(a);
        setState(m, 'wander', 1 + game.rng.float() * 2);
      }
    }
    move(game, m, m.state === 'wander' ? m.dirX : 0, m.state === 'wander' ? m.dirY : 0, dt, 0.6);
    return;
  }

  // Estados comuns de ataque
  if (m.state === 'windup') {
    move(game, m, 0, 0, dt);
    if (m.stateT <= 0) {
      if (ai === 'charger' || ai === 'pack') {
        if (t) {
          const d = Math.hypot(t.x - m.x, t.y - m.y) || 1;
          m.dirX = (t.x - m.x) / d;
          m.dirY = (t.y - m.y) / d;
        }
        m.hitDuringLunge = false;
        setState(m, 'lunge', ai === 'pack' ? 0.3 : 0.38);
      } else if (ai === 'archer') {
        if (t) {
          const tx = t.x;
          const ty = t.y;
          const a = Math.atan2(ty - m.y, tx - m.x);
          game.spawnProjectile({ x: m.x, y: m.y, vx: Math.cos(a) * 9, vy: Math.sin(a) * 9, layer: m.layer, dmg: m.def.damage, kb: 3, crit: false, from: 'mob', life: 1.4, web: false, status: m.def.onHit ? { id: m.def.onHit.status, duration: m.def.onHit.duration } : null });
        }
        m.attackCd = m.def.attackCooldown;
        setState(m, 'recover', 0.3);
      } else {
        if (ai === 'slam') {
          game.slamFx(m, 2.2);
          if (t && t.dist <= 2.2 + 0.3) strike(game, m, t);
        } else if (t && t.dist <= m.def.attackRange + 0.55 + (t.isPlayer ? 0 : 0.6)) strike(game, m, t);
        game.swingFx(m);
        m.attackCd = m.def.attackCooldown;
        setState(m, 'recover', 0.35);
      }
    }
    return;
  }
  if (m.state === 'lunge') {
    const sp = ai === 'pack' ? 3 : 4;
    move(game, m, m.dirX, m.dirY, dt, sp);
    const p = game.player;
    if (!m.hitDuringLunge && t?.isPlayer && Math.hypot(p.x - m.x, p.y - m.y) < m.r + p.r + 0.2) {
      m.hitDuringLunge = true;
      strike(game, m, t);
    } else if (!m.hitDuringLunge && t && !t.isPlayer && t.dist < 1.4) {
      m.hitDuringLunge = true;
      strike(game, m, t);
    }
    if (m.stateT <= 0) {
      m.attackCd = m.def.attackCooldown;
      setState(m, 'recover', 0.4);
    }
    return;
  }
  if (m.state === 'recover') {
    move(game, m, 0, 0, dt);
    if (m.stateT <= 0) setState(m, 'chase', 0);
    return;
  }

  if (!t) {
    // vagar
    if (m.stateT <= 0) {
      const a = game.rng.float() * Math.PI * 2;
      m.dirX = Math.cos(a);
      m.dirY = Math.sin(a);
      setState(m, game.rng.chance(0.5) ? 'wander' : 'idle', 1 + game.rng.float() * 2);
    }
    move(game, m, m.state === 'wander' ? m.dirX : 0, m.state === 'wander' ? m.dirY : 0, dt, 0.5);
    return;
  }

  const dx = t.x - m.x;
  const dy = t.y - m.y;
  const dist = t.dist;
  const reach = m.def.attackRange + (t.isPlayer ? 0 : 0.6);

  switch (ai) {
    case 'melee':
    case 'slam':
    case 'armored': {
      if (dist <= reach && m.attackCd <= 0) {
        setState(m, 'windup', m.def.windup);
        return;
      }
      // cercar: cada goblin ocupa um ângulo ao redor do alvo
      let gx = t.x;
      let gy = t.y;
      if (ai === 'melee' && dist < 3.5 && dist > reach * 0.8) {
        gx = t.x + Math.cos(m.angleOffset) * reach * 0.8;
        gy = t.y + Math.sin(m.angleOffset) * reach * 0.8;
      }
      if (dist > reach * 0.7) move(game, m, gx - m.x, gy - m.y, dt);
      else move(game, m, 0, 0, dt);
      return;
    }
    case 'archer': {
      if (dist < 3.5) move(game, m, -dx, -dy, dt);
      else if (dist > m.def.attackRange) move(game, m, dx, dy, dt);
      else {
        move(game, m, -dy * Math.sin(m.angleOffset), dx * Math.sin(m.angleOffset), dt, 0.4);
        if (m.attackCd <= 0 && game.lineOfSight(m.layer, m.x, m.y, t.x, t.y)) setState(m, 'windup', m.def.windup);
      }
      return;
    }
    case 'pack': {
      if (dist < 3.2) {
        if (m.state !== 'circle') setState(m, 'circle', 0.8 + game.rng.float() * 1.2);
        const side = m.angleOffset > Math.PI ? 1 : -1;
        move(game, m, -dy * side + dx * (dist - 2.4) * 0.6, dx * side + dy * (dist - 2.4) * 0.6, dt, 0.9);
        if (m.stateT <= 0 && m.attackCd <= 0) setState(m, 'windup', m.def.windup);
      } else move(game, m, dx, dy, dt);
      return;
    }
    case 'charger': {
      if (dist <= m.def.attackRange && m.attackCd <= 0 && game.lineOfSight(m.layer, m.x, m.y, t.x, t.y)) {
        setState(m, 'windup', m.def.windup);
        return;
      }
      if (dist > 1.6) move(game, m, dx, dy, dt, 0.8);
      else move(game, m, -dx, -dy, dt, 0.5);
      return;
    }
  }
}
