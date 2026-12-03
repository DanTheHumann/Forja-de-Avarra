import { Game, TILE, REACTIVATION_COST } from '../game/game';
import { SURFACE, CAVE, FORGE_ORIGIN, NEXUS_POS } from '../world/worldgen';
import { O, G, objDef, groundDef } from '../content/tiles';
import { item, RARITY_INFO, MATERIALS } from '../content/items';
import { hash2 } from '../engine/rng';
import { tileKey } from '../world/world';
import { groundSprite, objSprite, cropSprite, forgeSprite, nexusSprite, playerSprite, mobSprite, whiteOf, itemIcon, bagSprite, FORGE_ART, NEXUS_ART } from './sprites';
import { hasNewCreatureArt } from './art/sprites/creatures';
import { drawShadow } from './art/shadow';
import { ANIM, frameAt } from './art/anim';

const FLAT = new Set<number>([O.TALL_GRASS, O.FLOWER, O.CROP, O.RUBBLE, O.CAVE_ENTRANCE, O.LADDER_UP, O.DESCENT, O.CONV_E, O.CONV_S, O.CONV_W, O.CONV_N, O.WEB]);

export class Renderer {
  ctx: CanvasRenderingContext2D;
  private light: HTMLCanvasElement;
  private lctx: CanvasRenderingContext2D;
  frame = 0;
  /** modo leve para celulares: iluminação em resolução menor */
  lowFx = false;
  private lightDiv = 2;

  constructor(public canvas: HTMLCanvasElement, public game: Game) {
    this.ctx = canvas.getContext('2d')!;
    this.light = document.createElement('canvas');
    this.lctx = this.light.getContext('2d')!;
  }

  resize(w: number, h: number) {
    this.canvas.width = w;
    this.canvas.height = h;
    this.lightDiv = this.lowFx ? 4 : 2;
    this.light.width = Math.ceil(w / this.lightDiv);
    this.light.height = Math.ceil(h / this.lightDiv);
    const g = this.game;
    g.cam.w = w;
    g.cam.h = h;
    // celular deitado (ex.: 844x390): o lado menor define o zoom, para enxergar mais do mundo
    g.cam.scale = Math.min(w, h) < 520 ? 2 : 3;
  }

  render() {
    this.frame++;
    const g = this.game;
    const ctx = this.ctx;
    const { w, h, scale } = g.cam;
    const S = TILE * scale;
    const L = g.player.layer;
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, w, h);

    const camX = g.cam.x;
    const camY = g.cam.y;
    const sx = (x: number) => Math.round((x - camX) * S + w / 2);
    const sy = (y: number) => Math.round((y - camY) * S + h / 2);
    const x0 = Math.floor(camX - w / 2 / S) - 1;
    const x1 = Math.ceil(camX + w / 2 / S) + 1;
    const y0 = Math.floor(camY - h / 2 / S) - 1;
    const y1 = Math.ceil(camY + h / 2 / S) + 3;
    const anim = Math.floor(g.elapsed * 3) % 2;
    const cave = L !== SURFACE;
    const visible = (x: number, y: number) => !cave || g.dev.fullMap || g.world.isExplored(L, x, y);

    // --- chão ---
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        if (!visible(x, y)) continue;
        const gid = g.world.ground(L, x, y);
        const v = hash2(7, x, y) % 4;
        ctx.drawImage(groundSprite(gid, v, gid === G.WATER || gid === G.LAVA ? anim : 0), sx(x), sy(y), S, S);
        const oid = g.world.obj(L, x, y);
        if (FLAT.has(oid)) {
          if (oid === O.CROP) {
            const c = g.world.crops.get(tileKey(L, x, y));
            if (c) ctx.drawImage(cropSprite(c.type, c.stage), sx(x), sy(y), S, S);
          } else ctx.drawImage(objSprite(oid, hash2(3, x, y) % 3, oid >= O.CONV_E && oid <= O.CONV_N ? Math.floor(g.elapsed * 8) : 0).img, sx(x), sy(y), S, S);
        }
      }

    // raio do Nexus
    if (L === SURFACE && g.forge.active) {
      const n = g.nexusCenter();
      ctx.save();
      ctx.strokeStyle = g.forge.weakened ? 'rgba(255,120,120,0.35)' : 'rgba(120,230,255,0.35)';
      ctx.setLineDash([S / 3, S / 4]);
      ctx.lineDashOffset = -g.elapsed * 10;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sx(n.x), sy(n.y), g.nexusRadius() * S, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // --- objetos e entidades ordenados por Y ---
    const items: { y: number; draw: () => void }[] = [];
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const oid = g.world.obj(L, x, y);
        if (oid === O.NONE || oid === O.STRUCT || FLAT.has(oid)) continue;
        if (!visible(x, y)) continue;
        const sp = objSprite(oid, hash2(3, x, y) % 3, oid === O.TORCH || oid === O.FURNACE || oid === O.ALTAR || oid === O.WAYSTONE || oid === O.SANCT_GATE || oid === O.FIRE_TOWER || oid === O.ICE_TOWER || oid === O.STORM_TOWER || (objDef(oid).machine && g.machineStatus(x, y) === 'on') ? anim : 0);
        items.push({
          y: y + 1,
          draw: () => {
            ctx.drawImage(sp.img, sx(x) + (sp.ox ?? 0) * scale, sy(y) + sp.oy * scale, sp.img.width * scale, sp.img.height * scale);
            if (objDef(oid).machine) {
              const st = g.machineStatus(x, y);
              ctx.fillStyle = st === 'on' ? '#60ff80' : st === 'idle' ? '#ffc040' : '#ff4040';
              ctx.fillRect(sx(x) + S - 4 * scale, sy(y) + 5 * scale, 2 * scale, 2 * scale);
            }
            if (L === 0 && (oid === O.ARROW_TOWER || oid === O.FIRE_TOWER || oid === O.ICE_TOWER || oid === O.STORM_TOWER)) {
              // barra de munição da torre
              const frac = Math.min(1, g.towerAmmoAt(x, y) / 60);
              const bx = sx(x) + 2 * scale;
              const by = sy(y) + sp.oy * scale - 3 * scale;
              ctx.fillStyle = 'rgba(0,0,0,0.6)';
              ctx.fillRect(bx, by, 12 * scale, 2 * scale);
              ctx.fillStyle = frac <= 0 ? '#ff4040' : frac < 0.25 ? '#ffb040' : '#e0d8a0';
              ctx.fillRect(bx, by, 12 * scale * frac, 2 * scale);
            }
            const dmg = g.world.damage.get(tileKey(L, x, y));
            if (dmg) {
              const frac = Math.min(1, dmg.dmg / Math.max(1, objDef(oid).hp));
              ctx.strokeStyle = 'rgba(0,0,0,0.6)';
              ctx.lineWidth = 2;
              ctx.beginPath();
              const cx = sx(x) + S / 2;
              const cy = sy(y) + S / 2;
              for (let i = 0; i < Math.ceil(frac * 4); i++) {
                const a = i * 1.7;
                ctx.moveTo(cx, cy);
                ctx.lineTo(cx + Math.cos(a) * S * 0.45, cy + Math.sin(a) * S * 0.45);
              }
              ctx.stroke();
            }
          },
        });
      }
    if (L === SURFACE) {
      items.push({
        y: FORGE_ORIGIN.y + 2,
        draw: () => {
          const img = forgeSprite(g.forge.active && !g.forge.weakened, frameAt(g.elapsed, ANIM.fxFps, FORGE_ART.frames));
          ctx.drawImage(img, sx(FORGE_ORIGIN.x) + FORGE_ART.ox * scale, sy(FORGE_ORIGIN.y) + FORGE_ART.oy * scale, img.width * scale, img.height * scale);
        },
      });
      items.push({
        y: NEXUS_POS.y + 1,
        draw: () => {
          const active = g.forge.active && !g.forge.weakened;
          const img = nexusSprite(active, frameAt(g.elapsed, 4, NEXUS_ART.frames));
          ctx.drawImage(img, sx(NEXUS_POS.x) + NEXUS_ART.ox * scale, sy(NEXUS_POS.y) + NEXUS_ART.oy * scale, img.width * scale, img.height * scale);
          if (g.forge.active && g.forge.nexusHp < g.forge.nexusMax) this.bar(sx(NEXUS_POS.x), sy(NEXUS_POS.y) + (NEXUS_ART.oy - 2) * scale, S, g.forge.nexusHp / g.forge.nexusMax, '#60d0ff');
        },
      });
    }
    for (const b of g.bags) {
      if (b.layer !== L) continue;
      items.push({ y: b.y, draw: () => ctx.drawImage(bagSprite(), sx(b.x) - 6 * scale, sy(b.y) - 9 * scale, 12 * scale, 12 * scale) });
    }
    for (const d of g.drops) {
      if (d.layer !== L || !visible(Math.floor(d.x), Math.floor(d.y))) continue;
      items.push({
        y: d.y,
        draw: () => {
          const bob = Math.sin(g.elapsed * 4 + d.x) * 1.5 * scale;
          const sz = 10 * scale;
          const X = sx(d.x) - sz / 2;
          const Y = sy(d.y) - sz - d.z * S * 0.3 + bob;
          if (d.stack.gear && d.stack.gear.rarity !== 'comum') {
            ctx.fillStyle = RARITY_INFO[d.stack.gear.rarity].color + '55';
            ctx.beginPath();
            ctx.arc(X + sz / 2, Y + sz / 2, sz * 0.7, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.drawImage(itemIcon(d.stack.id), X, Y, sz, sz);
        },
      });
    }
    for (const m of g.mobs) {
      if (m.layer !== L || !visible(Math.floor(m.x), Math.floor(m.y))) continue;
      items.push({ y: m.y + m.r, draw: () => this.drawMob(m, sx, sy, S, scale) });
    }
    if (!g.player.dead) items.push({ y: g.player.y + g.player.r, draw: () => this.drawPlayer(sx, sy, S, scale) });
    items.sort((a, b) => a.y - b.y);
    for (const it of items) it.draw();

    // armas arremessadas e maça girando
    const p0 = g.player;
    const flailStack = g.selectedStack && item(g.selectedStack.id).gear?.category === 'flail' ? g.selectedStack : null;
    const drawBall = (bx: number, by: number, mat: string) => {
      ctx.strokeStyle = '#a0a0a8';
      ctx.lineWidth = Math.max(1, scale - 1);
      ctx.setLineDash([scale * 2, scale]);
      ctx.beginPath();
      ctx.moveTo(sx(p0.x), sy(p0.y) - 2 * scale);
      ctx.lineTo(sx(bx), sy(by));
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = mat;
      ctx.beginPath();
      ctx.arc(sx(bx), sy(by), 4 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8e8f0';
      for (let i = 0; i < 4; i++) {
        const a = g.elapsed * 6 + (i * Math.PI) / 2;
        ctx.fillRect(sx(bx) + Math.cos(a) * 4.5 * scale - scale / 2, sy(by) + Math.sin(a) * 4.5 * scale - scale / 2, scale * 1.5, scale * 1.5);
      }
    };
    const matColor = (s: { gear?: { material: string } } | null) => (s?.gear ? MATERIALS[s.gear.material as 'cobre'].color : '#a0a0a8');
    if (flailStack && p0.spin > 0 && !p0.dead) {
      const R = 1.7;
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 3 * scale;
      ctx.beginPath();
      ctx.arc(sx(p0.x), sy(p0.y), R * S, p0.spinAngle - 1.2, p0.spinAngle);
      ctx.stroke();
      drawBall(p0.x + Math.cos(p0.spinAngle) * R, p0.y + Math.sin(p0.spinAngle) * R, matColor(flailStack));
    }
    for (const t of g.thrown) {
      if (t.layer !== L) continue;
      if (t.kind === 'flail') {
        const idx = g.inventory.indexOfUid(t.uid ?? -1);
        drawBall(t.x, t.y, matColor(idx >= 0 ? g.inventory.slots[idx] : null));
      } else {
        const idx = g.inventory.indexOfUid(t.uid ?? -1);
        const id = idx >= 0 ? g.inventory.slots[idx]!.id : 'chakram_pedra';
        ctx.save();
        ctx.translate(sx(t.x), sy(t.y));
        ctx.rotate(t.rot);
        ctx.drawImage(itemIcon(id), -6 * scale, -6 * scale, 12 * scale, 12 * scale);
        ctx.restore();
      }
    }

    // projéteis
    ctx.lineWidth = Math.max(2, scale);
    for (const p of g.projectiles) {
      if (p.layer !== L) continue;
      const a = Math.atan2(p.vy, p.vx);
      if (p.homing) {
        ctx.fillStyle = '#c060ff';
        ctx.beginPath();
        ctx.arc(sx(p.x), sy(p.y), 0.3 * S, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffe0ff';
        ctx.fillRect(sx(p.x) - scale, sy(p.y) - scale, scale * 2, scale * 2);
        continue;
      }
      ctx.strokeStyle = p.from === 'mob' ? '#a0d070' : '#e8d8b0';
      ctx.beginPath();
      ctx.moveTo(sx(p.x) - Math.cos(a) * S * 0.4, sy(p.y) - Math.sin(a) * S * 0.4);
      ctx.lineTo(sx(p.x), sy(p.y));
      ctx.stroke();
      ctx.fillStyle = '#d0d0d8';
      ctx.fillRect(sx(p.x) - scale, sy(p.y) - scale, scale * 2, scale * 2);
    }

    // partículas
    for (const p of g.particles) {
      if (p.layer !== L) continue;
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.fillRect(sx(p.x), sy(p.y), p.size * scale, p.size * scale);
    }
    ctx.globalAlpha = 1;

    this.drawLighting(sx, sy, S, x0, x1, y0, y1);

    // ondas de impacto e desmoronamentos (por cima da escuridão, para serem legíveis)
    for (const wv of g.waves) {
      if (wv.layer !== L || wv.r <= 0) continue;
      ctx.strokeStyle = 'rgba(255,170,80,0.85)';
      ctx.lineWidth = 0.6 * S;
      ctx.beginPath();
      ctx.arc(sx(wv.x), sy(wv.y), wv.r * S, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,240,200,0.9)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    // névoa da Cocatriz
    for (const c of g.clouds) {
      if (c.layer !== L) continue;
      if (c.tele > 0) {
        this.zone(sx(c.x), sy(c.y), c.r * S, 1 - c.tele / 0.65, 'rgba(210,230,200,0.25)');
        continue;
      }
      const a = Math.min(1, c.t / 0.4);
      for (let i = 0; i < 7; i++) {
        const ang = i * 0.9 + g.elapsed * 0.7;
        const rr = c.r * (0.35 + 0.45 * ((i * 37) % 10) / 10);
        ctx.fillStyle = `rgba(220,235,210,${0.28 * a})`;
        ctx.beginPath();
        ctx.arc(sx(c.x + Math.cos(ang) * rr * 0.6), sy(c.y + Math.sin(ang) * rr * 0.6), c.r * 0.55 * S, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // poças de energia e feixes do Soberano
    for (const pl of g.pools) {
      if (pl.layer !== L) continue;
      const pulse = 0.25 + Math.sin(g.elapsed * 5 + pl.x) * 0.08;
      ctx.fillStyle = `rgba(150,50,220,${pulse})`;
      ctx.beginPath();
      ctx.arc(sx(pl.x), sy(pl.y), pl.r * S, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(220,140,255,0.7)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    for (const bm of g.beams) {
      if (bm.layer !== L) continue;
      const ex = bm.x + Math.cos(bm.a) * bm.len;
      const ey = bm.y + Math.sin(bm.a) * bm.len;
      const active = bm.t >= bm.tele;
      ctx.strokeStyle = active ? 'rgba(200,80,255,0.85)' : 'rgba(255,60,60,0.5)';
      ctx.lineWidth = active ? 0.8 * S : 2;
      ctx.beginPath();
      ctx.moveTo(sx(bm.x), sy(bm.y));
      ctx.lineTo(sx(ex), sy(ey));
      ctx.stroke();
      if (active) {
        ctx.strokeStyle = 'rgba(255,230,255,0.9)';
        ctx.lineWidth = 0.25 * S;
        ctx.stroke();
      }
    }
    for (const bl of g.bolts) {
      if (bl.layer !== L) continue;
      ctx.strokeStyle = `rgba(255,250,160,${Math.min(1, bl.t * 8)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(sx(bl.x1), sy(bl.y1));
      const segs = 5;
      for (let i = 1; i < segs; i++) {
        const t = i / segs;
        ctx.lineTo(sx(bl.x1 + (bl.x2 - bl.x1) * t) + (Math.random() - 0.5) * S * 0.5, sy(bl.y1 + (bl.y2 - bl.y1) * t) + (Math.random() - 0.5) * S * 0.5);
      }
      ctx.lineTo(sx(bl.x2), sy(bl.y2));
      ctx.stroke();
    }
    // névoa das Terras Corrompidas
    if (L === SURFACE && g.world.ground(L, Math.floor(g.player.x), Math.floor(g.player.y)) === G.CORRUPT_GROUND) {
      ctx.fillStyle = 'rgba(90,20,110,0.16)';
      ctx.fillRect(0, 0, w, h);
    }
    for (const hz of g.hazards) {
      if (hz.layer !== L) continue;
      this.zone(sx(hz.x), sy(hz.y), hz.r * S, 1 - hz.t / hz.total);
    }

    // alvo/pré-visualização (após iluminação)
    this.drawTargeting(sx, sy, S);

    // textos flutuantes
    ctx.font = `bold ${Math.max(11, 5 * scale)}px monospace`;
    ctx.textAlign = 'center';
    for (const t of g.texts) {
      if (t.layer !== L) continue;
      ctx.globalAlpha = Math.min(1, t.life * 2);
      ctx.fillStyle = '#000';
      ctx.fillText(t.text, sx(t.x) + 1, sy(t.y) + 1);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, sx(t.x), sy(t.y));
    }
    ctx.globalAlpha = 1;

    if (g.dev.hitboxes) this.drawHitboxes(sx, sy, S);

    if (g.player.dead) {
      ctx.fillStyle = 'rgba(60,0,0,0.45)';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ffd0d0';
      ctx.font = 'bold 28px serif';
      ctx.fillText('Você foi derrotado', w / 2, h / 2);
    }
  }

  private bar(x: number, y: number, w: number, frac: number, color: string) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(x, y, w, 4);
    ctx.fillStyle = color;
    ctx.fillRect(x + 1, y + 1, Math.max(0, (w - 2) * frac), 2);
  }

  private drawMob(m: Game['mobs'][number], sx: (x: number) => number, sy: (y: number) => number, S: number, scale: number) {
    const ctx = this.ctx;
    const g = this.game;
    const moving = Math.abs(m.kbx) + Math.abs(m.kby) > 0.2 || m.state === 'chase' || m.state === 'wander' || m.state === 'lunge' || m.state === 'circle' || m.fear > 0;
    const b = m.boss;
    const newArt = hasNewCreatureArt(m.def.sprite);
    const frame = newArt
      ? moving ? 2 + frameAt(m.animT, ANIM.walkFps, ANIM.walkFrames) : frameAt(m.animT + m.uid * 0.37, ANIM.idleFps, ANIM.idleFrames)
      : m.def.ai === 'static' ? Math.floor(m.animT * 3) % 2 : moving || (b && b.attack === 'none' && b.stun <= 0) ? Math.floor(m.animT * 6) % 2 : 0;
    const img = mobSprite(m.def.sprite, frame);
    const flashKey = `${newArt ? 'v2:' : ''}${m.def.sprite}:${frame}`;
    const k = (m.def.scale ?? 1) * (m.tamed && m.tamed.grow > 0 ? 0.65 : 1);
    const w = img.width * scale * k;
    const h = img.height * scale * k;
    let X = sx(m.x) - w / 2;
    const bob = m.def.ai === 'static' ? Math.sin(m.animT * 3) * 2 * scale : 0;
    const Y = sy(m.y) + m.r * S - h - (m.def.ai === 'static' ? 6 * scale : 0) + bob;
    const telegraph = m.state === 'windup' || (b && b.attack !== 'none' && b.attack !== 'charging');
    if (telegraph) X += Math.sin(g.elapsed * 60) * scale;
    // telegrafia de ataques em área
    if (m.state === 'windup' && m.def.ai === 'slam') this.zone(sx(m.x), sy(m.y), 2.2 * S, 1 - m.stateT / m.def.windup);
    if (b?.attack === 'slam' && m.def.id === 'guardiao') this.zone(sx(m.x), sy(m.y), 2.8 * S, 1 - b.t / (b.phase === 2 ? 0.75 : 0.95));
    if (b?.attack === 'charge') {
      ctx.strokeStyle = 'rgba(255,60,40,0.45)';
      ctx.lineWidth = m.r * 2 * S;
      ctx.beginPath();
      ctx.moveTo(sx(m.x), sy(m.y));
      ctx.lineTo(sx(m.x + b.dirX * 6.3), sy(m.y + b.dirY * 6.3));
      ctx.stroke();
    }
    if (b && m.def.id === 'soberano' && b.attack !== 'none') this.zone(sx(m.x), sy(m.y), (m.def.id === 'soberano' && b.attack === 'slam' ? 3 : 1.4) * S, 1 - b.t, b.attack === 'slam' ? 'rgba(255,60,40,0.25)' : 'rgba(180,80,255,0.3)');
    if (m.charging && m.state === 'windup') {
      // investida do Javaporco: direção travada
      ctx.strokeStyle = 'rgba(255,60,40,0.4)';
      ctx.lineWidth = m.r * 2 * S;
      ctx.beginPath();
      ctx.moveTo(sx(m.x), sy(m.y));
      ctx.lineTo(sx(m.x + m.dirX * 6.5), sy(m.y + m.dirY * 6.5));
      ctx.stroke();
    }
    if (m.echo) {
      ctx.strokeStyle = 'rgba(255,120,200,0.6)';
      ctx.lineWidth = 2;
      ctx.strokeRect(X - 2, Y - 2, w + 4, h + 4);
    }
    if (b?.attack === 'ring') this.zone(sx(m.x), sy(m.y), 1.2 * S, 1, 'rgba(96,224,255,0.35)');
    if (b?.attack === 'wave') this.zone(sx(m.x), sy(m.y), (m.r + 0.6) * S, 1 - b.t, 'rgba(255,170,80,0.3)');
    if (b?.attack === 'volley') this.zone(sx(m.x), sy(m.y), 1 * S, 1 - b.t / 0.6, 'rgba(220,190,255,0.3)');
    if (b && m.def.id === 'tita' && b.attack === 'slam') this.zone(sx(m.x), sy(m.y), 3.2 * S, 1 - b.t / (b.phase === 2 ? 0.8 : 1));
    // sombra
    if (newArt) drawShadow(ctx, sx(m.x), sy(m.y) + m.r * S - scale, (img.width * 0.62) * k, scale);
    else {
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath();
      ctx.ellipse(sx(m.x), sy(m.y) + m.r * S, w * 0.35, 3 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.save();
    ctx.translate(X + w / 2, Y);
    if (m.facing < 0) ctx.scale(-1, 1);
    if (m.def.id === 'espectro') ctx.globalAlpha = 0.65 + Math.sin(m.animT * 4) * 0.15;
    ctx.drawImage(img, -w / 2, 0, w, h);
    ctx.globalAlpha = 1;
    if (m.flash > 0) ctx.drawImage(whiteOf(img, flashKey), -w / 2, 0, w, h);
    else if (m.state === 'windup') {
      ctx.globalAlpha = 0.45;
      ctx.drawImage(whiteOf(img, flashKey, '#ff3030'), -w / 2, 0, w, h);
      ctx.globalAlpha = 1;
    }
    // arma do goblin
    if (m.weapon) {
      const ic = itemIcon(`${m.weapon.category}_${m.weapon.material}`);
      ctx.drawImage(ic, w / 2 - 6 * scale, h * 0.35, 9 * scale, 9 * scale);
    }
    // elmo dos veteranos (acampamentos distantes)
    if ((m.rank ?? 0) > 0) {
      const hc = m.rank! >= 3 ? '#d0a040' : m.rank! >= 2 ? '#b0b0c0' : '#8a6a40';
      ctx.fillStyle = hc;
      ctx.fillRect(-w * 0.22, -1 * scale, w * 0.44, 3 * scale);
      ctx.fillRect(-1 * scale, -3 * scale, 2 * scale, 2 * scale);
    }
    ctx.restore();
    // escudo do hobgoblin: placa de madeira à frente, inclinada quando baixa
    if (m.def.id === 'hobgoblin' && m.guardAng !== undefined) {
      const down = m.state === 'recover';
      const a = m.guardAng;
      const cx = sx(m.x + Math.cos(a) * (m.r + 0.12));
      const cy = sy(m.y + Math.sin(a) * (m.r + 0.12)) - h * 0.35 + (down ? 4 * scale : 0);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a + Math.PI / 2);
      ctx.globalAlpha = down ? 0.55 : 1;
      ctx.fillStyle = '#5a3a1c';
      ctx.fillRect(-6 * scale, -2 * scale, 12 * scale, 4 * scale);
      ctx.fillStyle = '#9a6a38';
      ctx.fillRect(-5 * scale, -1.5 * scale, 10 * scale, 3 * scale);
      ctx.fillStyle = '#b0b0c0';
      ctx.fillRect(-1 * scale, -1.5 * scale, 2 * scale, 3 * scale);
      ctx.restore();
    }
    if (b && b.plates > 0) {
      for (let i = 0; i < b.plates; i++) {
        const a = g.elapsed * 0.8 + (i * Math.PI * 2) / b.plates;
        const px2 = sx(m.x) + Math.cos(a) * w * 0.42;
        const py2 = sy(m.y) - h * 0.4 + Math.sin(a) * h * 0.3;
        ctx.fillStyle = '#8a7a5a';
        ctx.fillRect(px2 - 4 * scale, py2 - 5 * scale, 8 * scale, 10 * scale);
        ctx.fillStyle = '#c0b088';
        ctx.fillRect(px2 - 4 * scale, py2 - 5 * scale, 8 * scale, 2 * scale);
        ctx.strokeStyle = '#3a3020';
        ctx.lineWidth = 1;
        ctx.strokeRect(px2 - 4 * scale, py2 - 5 * scale, 8 * scale, 10 * scale);
      }
    }
    if (b && m.def.id === 'cavaleiro' && b.attack === 'none' && b.stun <= 0) {
      // guarda erguida: escudo voltado para o jogador
      ctx.strokeStyle = 'rgba(200,210,240,0.85)';
      ctx.lineWidth = 3;
      const ga = Math.atan2(b.dirY, b.dirX);
      ctx.beginPath();
      ctx.arc(sx(m.x), sy(m.y) - h * 0.3, w * 0.55, ga - 0.9, ga + 0.9);
      ctx.stroke();
    }
    if (b && m.def.id === 'cavaleiro' && b.attack === 'slash') {
      const ga = Math.atan2(b.dirY, b.dirX);
      ctx.fillStyle = 'rgba(255,60,40,0.25)';
      ctx.beginPath();
      ctx.moveTo(sx(m.x), sy(m.y));
      ctx.arc(sx(m.x), sy(m.y), 2.4 * S, ga - 1.05, ga + 1.05);
      ctx.closePath();
      ctx.fill();
    }
    if (b?.shield) {
      ctx.strokeStyle = `rgba(120,230,255,${0.55 + Math.sin(g.elapsed * 6) * 0.2})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sx(m.x), sy(m.y) - h * 0.35, Math.max(w, h) * 0.62, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(120,230,255,0.12)';
      ctx.fill();
    }
    if ((b && b.stun > 0) || (m.stunT ?? 0) > 0) {
      ctx.fillStyle = '#ffe060';
      ctx.font = `bold ${5 * scale}px monospace`;
      ctx.textAlign = 'center';
      for (let i = 0; i < 3; i++) {
        const a = g.elapsed * 4 + (i * Math.PI * 2) / 3;
        ctx.fillText('✦', sx(m.x) + Math.cos(a) * w * 0.35, Y - 2 * scale + Math.sin(a) * 3 * scale);
      }
    }
    if (m.tamed && m.tamed.fed > 0 && m.tamed.grow <= 0 && Math.floor(g.elapsed * 0.5 + m.uid) % 4 === 0) {
      ctx.fillStyle = '#ff6090';
      ctx.font = `bold ${4 * scale}px monospace`;
      ctx.textAlign = 'center';
      ctx.fillText('♥', sx(m.x), Y - 2 * scale);
    }
    if (m.state === 'windup') {
      ctx.fillStyle = '#ff4040';
      ctx.font = `bold ${6 * scale}px monospace`;
      ctx.textAlign = 'center';
      ctx.fillText('!', sx(m.x), Y - 2 * scale);
    }
    if (m.hp < m.maxHp && !m.def.boss) this.bar(sx(m.x) - S / 2, Y - 4 * scale, S, m.hp / m.maxHp, m.invasion ? '#ff9040' : m.tamed ? '#60d070' : '#e04040');
    this.drawStatuses(m.statuses, sx(m.x), Y, scale);
  }

  /** zona de perigo que se preenche até o golpe */
  private zone(x: number, y: number, r: number, frac: number, color = 'rgba(255,60,40,0.22)') {
    const ctx = this.ctx;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,80,60,0.8)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,60,40,0.3)';
    ctx.beginPath();
    ctx.arc(x, y, r * Math.max(0, Math.min(1, frac)), 0, Math.PI * 2);
    ctx.fill();
  }

  private drawStatuses(st: { id: string }[], x: number, y: number, scale: number) {
    const ctx = this.ctx;
    const colors: Record<string, string> = { poison: '#80ff50', bleed: '#ff3030', root: '#e0d0ff', slow: '#70a0ff', regen: '#70ff90', forca: '#ffa040', burn: '#ff7020', corrupcao: '#c050e0' };
    st.forEach((s, i) => {
      const t = this.game.elapsed * 3 + i * 2;
      ctx.fillStyle = colors[s.id] ?? '#fff';
      ctx.fillRect(x + Math.cos(t) * 5 * scale, y + 2 * scale + Math.sin(t * 1.3) * 3 * scale, 2 * scale, 2 * scale);
      if (s.id === 'root') {
        ctx.strokeStyle = 'rgba(230,220,255,0.7)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x - 5 * scale, y + 4 * scale, 10 * scale, 10 * scale);
      }
    });
  }

  private drawPlayer(sx: (x: number) => number, sy: (y: number) => number, S: number, scale: number) {
    const g = this.game;
    const p = g.player;
    const ctx = this.ctx;
    // quadros do Daniel: 0–1 parado (respiração), 2–5 caminhada
    const fi = p.moving ? 2 + frameAt(p.walkT, ANIM.walkFps, ANIM.walkFrames) : frameAt(g.elapsed, ANIM.idleFps, ANIM.idleFrames);
    const sa = Math.sin(p.aim);
    const dir = sa > 0.6 ? 'down' : sa < -0.6 ? 'up' : 'side';
    const walk = playerSprite(fi, dir);
    const img = walk;
    const w = img.width * scale;
    const h = walk.height * scale;
    const cx = sx(p.x);
    const footY = sy(p.y) + p.r * S;
    drawShadow(ctx, cx, footY - scale, 12, scale);

    const stack = g.selectedStack;
    const d = stack ? item(stack.id) : null;
    const behind = Math.sin(p.aim) < -0.2;
    const drawHeld = () => {
      if (!stack || !d) return;
      if (d.gear?.category === 'chakram' && g.thrown.some((t) => t.kind === 'chakram')) return;
      if (d.gear?.category === 'flail' && (p.spin > 0 || g.thrown.some((t) => t.kind === 'flail'))) return;
      const icon = itemIcon(stack.id);
      const sw = p.swing;
      let ang = p.aim;
      let dist = 0.35;
      if (sw) {
        const t = Math.min(1, sw.t / sw.dur);
        if (sw.kind === 'spear' || sw.kind === 'rapier') dist = 0.3 + Math.sin(t * Math.PI) * (sw.range - 0.8);
        else ang = sw.angle - sw.arc / 2 + sw.arc * t;
      }
      ctx.save();
      ctx.translate(cx + Math.cos(ang) * dist * S, footY - 6 * scale + Math.sin(ang) * dist * S);
      if (d.gear?.category === 'bow') {
        ctx.rotate(ang + Math.PI / 4);
        ctx.drawImage(icon, -6 * scale, -6 * scale, 12 * scale, 12 * scale);
        if (p.charge > 0) {
          ctx.rotate(-Math.PI / 4);
          ctx.fillStyle = p.charge >= 1 ? '#fff0a0' : '#e8d8b0';
          ctx.fillRect(-p.charge * 4 * scale, -scale / 2, 10 * scale, scale);
        }
      } else {
        ctx.rotate(ang + Math.PI / 4);
        ctx.drawImage(icon, -2 * scale, -12 * scale, 12 * scale, 12 * scale);
      }
      ctx.restore();
    };
    if (behind) drawHeld();

    ctx.save();
    ctx.translate(cx, footY);
    if (p.rollT > 0) ctx.rotate((1 - p.rollT / 0.32) * Math.PI * 2 * (p.rollDx >= 0 ? 1 : -1));
    if (dir === 'side' && p.facing < 0) ctx.scale(-1, 1);
    const blink = p.invuln > 0 && p.rollT <= 0 && Math.floor(g.elapsed * 20) % 2 === 0;
    if (!blink) ctx.drawImage(walk, -w / 2, -h, w, h);
    if (p.hurtT > 0) {
      ctx.globalAlpha = 0.55;
      ctx.drawImage(whiteOf(walk, `daniel2:${dir}:${fi}`, '#ff6060'), -w / 2, -h, w, h);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    if (!behind) drawHeld();

    // traço de golpe
    const sw = p.swing;
    if (sw && sw.kind === 'sword') {
      const t = Math.min(1, sw.t / sw.dur);
      ctx.strokeStyle = `rgba(255,255,255,${0.7 * (1 - t)})`;
      ctx.lineWidth = 3 * scale;
      ctx.beginPath();
      ctx.arc(cx, sy(p.y), sw.range * S * 0.85, sw.angle - sw.arc / 2, sw.angle - sw.arc / 2 + sw.arc * t);
      ctx.stroke();
    }
    if (sw && (sw.kind === 'spear' || sw.kind === 'rapier')) {
      const t = Math.min(1, sw.t / sw.dur);
      ctx.strokeStyle = `rgba(255,255,255,${0.5 * (1 - t)})`;
      ctx.lineWidth = 2 * scale;
      ctx.beginPath();
      ctx.moveTo(cx, sy(p.y));
      ctx.lineTo(cx + Math.cos(sw.angle) * sw.range * S, sy(p.y) + Math.sin(sw.angle) * sw.range * S);
      ctx.stroke();
    }
    this.drawStatuses(p.statuses, cx, footY - h, scale);
  }

  private drawLighting(sx: (x: number) => number, sy: (y: number) => number, S: number, x0: number, x1: number, y0: number, y1: number) {
    const g = this.game;
    if (g.dev.noLight) return;
    const amb = g.ambient();
    if (amb >= 1) return;
    const L = g.player.layer;
    const lc = this.lctx;
    const W = this.light.width;
    const H = this.light.height;
    lc.globalCompositeOperation = 'source-over';
    lc.clearRect(0, 0, W, H);
    const dark = L !== SURFACE ? (L === CAVE ? 0.94 : 0.96) : (1 - amb) * 0.95;
    lc.fillStyle = L !== SURFACE ? `rgba(4,3,8,${dark})` : `rgba(8,10,40,${dark})`;
    lc.fillRect(0, 0, W, H);
    lc.globalCompositeOperation = 'destination-out';
    const lights: [number, number, number][] = [];
    const p = g.player;
    const held = g.selectedStack?.id === 'tocha';
    if (!p.dead) lights.push([p.x, p.y, (held ? 6.5 : L !== SURFACE ? 3.4 : 3.6) + g.equipStats().light]);
    for (let y = y0 - 4; y <= y1 + 4; y++)
      for (let x = x0 - 4; x <= x1 + 4; x++) {
        const l = objDef(g.world.obj(L, x, y)).light ?? (g.world.ground(L, x, y) === G.LAVA && (x + y) % 2 === 0 ? 2.2 : undefined);
        if (l && (L === SURFACE || g.world.isExplored(L, x, y))) lights.push([x + 0.5, y + 0.5, l + Math.sin(g.elapsed * 8 + x) * 0.15]);
      }
    if (L === SURFACE) {
      const n = g.nexusCenter();
      if (g.forge.active && !g.forge.weakened) {
        lights.push([n.x, n.y - 0.5, 5.5]);
        const f = g.forgeCenter();
        lights.push([f.x, f.y, 4.5]);
      } else lights.push([n.x, n.y - 0.5, 1.8]);
    }
    for (const pr of g.projectiles) if (pr.layer === L && pr.from !== 'mob' && L !== SURFACE) lights.push([pr.x, pr.y, 1.2]);
    for (const [lx, ly, r] of lights) {
      const D = this.lightDiv;
      const X = sx(lx) / D;
      const Y = sy(ly) / D;
      const R = (r * S) / D;
      if (X + R < 0 || Y + R < 0 || X - R > W || Y - R > H) continue;
      const grd = lc.createRadialGradient(X, Y, 0, X, Y, R);
      grd.addColorStop(0, 'rgba(0,0,0,1)');
      grd.addColorStop(0.55, 'rgba(0,0,0,0.75)');
      grd.addColorStop(1, 'rgba(0,0,0,0)');
      lc.fillStyle = grd;
      lc.beginPath();
      lc.arc(X, Y, R, 0, Math.PI * 2);
      lc.fill();
    }
    this.ctx.imageSmoothingEnabled = true;
    this.ctx.drawImage(this.light, 0, 0, W * this.lightDiv, H * this.lightDiv);
    this.ctx.imageSmoothingEnabled = false;
  }

  private drawTargeting(sx: (x: number) => number, sy: (y: number) => number, S: number) {
    const g = this.game;
    const p = g.player;
    if (p.dead || g.mouseOverUi || g.ui.held) return;
    const stack = g.selectedStack;
    if (!stack) return;
    const d = item(stack.id);
    const mw = g.mouseWorld();
    const tx = Math.floor(mw.x);
    const ty = Math.floor(mw.y);
    const dist = Math.hypot(tx + 0.5 - p.x, ty + 0.5 - p.y);
    const ctx = this.ctx;
    const L = p.layer;
    if (d.kind === 'placeable') {
      const reach = dist <= 4.5;
      const o = g.world.obj(L, tx, ty);
      const gr = g.world.ground(L, tx, ty);
      const ok = reach && groundDef(gr).walkable && (d.placeGround !== undefined ? !objDef(o).solid && gr !== d.placeGround : o === O.NONE || o === O.TALL_GRASS || o === O.FLOWER);
      ctx.globalAlpha = 0.55;
      if (d.place !== undefined) {
        const sp = objSprite(d.place, 0, 0);
        ctx.drawImage(sp.img, sx(tx) + (sp.ox ?? 0) * g.cam.scale, sy(ty) + sp.oy * g.cam.scale, sp.img.width * g.cam.scale, sp.img.height * g.cam.scale);
      } else if (d.placeGround !== undefined) ctx.drawImage(groundSprite(d.placeGround, 0), sx(tx), sy(ty), S, S);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = ok ? '#70ff70' : '#ff5050';
      ctx.lineWidth = 2;
      ctx.strokeRect(sx(tx) + 1, sy(ty) + 1, S - 2, S - 2);
      if (d.place === O.ARROW_TOWER && L === SURFACE) {
        ctx.strokeStyle = g.inNexusRadius(tx + 0.5, ty + 0.5) ? 'rgba(120,255,120,0.4)' : 'rgba(255,90,90,0.4)';
        ctx.beginPath();
        ctx.arc(sx(tx + 0.5), sy(ty + 0.5), 7.5 * S, 0, Math.PI * 2);
        ctx.stroke();
      }
      return;
    }
    const usesTile = d.gear?.category === 'pickaxe' || d.gear?.category === 'axe' || d.tool || d.kind === 'seed';
    if (usesTile && dist <= 2.6) {
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 2;
      ctx.strokeRect(sx(tx) + 1, sy(ty) + 1, S - 2, S - 2);
    }
  }

  private drawHitboxes(sx: (x: number) => number, sy: (y: number) => number, S: number) {
    const g = this.game;
    const ctx = this.ctx;
    ctx.lineWidth = 1;
    const circle = (x: number, y: number, r: number, c: string) => {
      ctx.strokeStyle = c;
      ctx.beginPath();
      ctx.arc(sx(x), sy(y), r * S, 0, Math.PI * 2);
      ctx.stroke();
    };
    circle(g.player.x, g.player.y, g.player.r, '#00ff00');
    for (const m of g.mobs) {
      if (m.layer !== g.player.layer) continue;
      circle(m.x, m.y, m.r, '#ff0000');
      circle(m.x, m.y, m.def.aggroRange, 'rgba(255,80,80,0.2)');
      ctx.fillStyle = '#fff';
      ctx.font = '10px monospace';
      ctx.fillText(m.state, sx(m.x), sy(m.y) + S * 0.8);
    }
    const sw = g.player.swing;
    if (sw) circle(g.player.x, g.player.y, sw.range, '#ffff00');
    for (const p of g.projectiles) circle(p.x, p.y, 0.15, '#00ffff');
    for (const t of g.thrown) circle(t.x, t.y, 0.35, '#ff00ff');
    if (g.player.spin > 0) circle(g.player.x + Math.cos(g.player.spinAngle) * 1.7, g.player.y + Math.sin(g.player.spinAngle) * 1.7, 0.45, '#ff00ff');
  }
}

/** Desenha o mapa explorado (usado pelo minimapa e pelo mapa completo). */
export function drawMap(ctx: CanvasRenderingContext2D, g: Game, cx: number, cy: number, w: number, h: number, cell: number, full = false) {
  const L = g.player.layer;
  ctx.fillStyle = '#0a0a12';
  ctx.fillRect(0, 0, w, h);
  const cols = Math.ceil(w / cell);
  const rows = Math.ceil(h / cell);
  const ox = Math.floor(cx - cols / 2);
  const oy = Math.floor(cy - rows / 2);
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const tx = ox + x;
      const ty = oy + y;
      if (!g.dev.fullMap && !g.world.isExplored(L, tx, ty)) continue;
      const o = g.world.obj(L, tx, ty);
      let c = groundDef(g.world.ground(L, tx, ty)).color;
      if (o !== O.NONE && objDef(o).solid) c = objDef(o).color;
      if (o === O.CAVE_ENTRANCE || o === O.LADDER_UP || o === O.DESCENT) c = '#ffe060';
      if (o === O.RUIN_CHEST || o === O.CHEST) c = '#60e0ff';
      ctx.fillStyle = c;
      ctx.fillRect(x * cell, y * cell, cell, cell);
    }
  const toS = (x: number, y: number) => [(x - ox) * cell, (y - oy) * cell];
  if (L === SURFACE) {
    const [nx, ny] = toS(NEXUS_POS.x + 0.5, NEXUS_POS.y + 0.5);
    ctx.fillStyle = g.forge.active ? '#80f0ff' : '#7080a0';
    ctx.fillRect(nx - 3, ny - 3, 6, 6);
  }
  for (const b of g.bags) {
    if (b.layer !== L) continue;
    const [bx, by] = toS(b.x, b.y);
    ctx.fillStyle = '#ff6060';
    ctx.fillRect(bx - 2, by - 2, 4, 4);
  }
  if (full)
    for (const m of g.mobs) {
      if (m.layer !== L || !m.invasion) continue;
      const [mx, my] = toS(m.x, m.y);
      ctx.fillStyle = '#ff8040';
      ctx.fillRect(mx - 1, my - 1, 3, 3);
    }
  const [px, py] = toS(g.player.x, g.player.y);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(px, py, Math.max(2.5, cell), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#000';
  ctx.stroke();
}

export { REACTIVATION_COST };
