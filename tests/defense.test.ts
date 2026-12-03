import { describe, it, expect } from 'vitest';
import '../src/content';
import { Game } from '../src/game/game';
import { serialize, deserialize } from '../src/game/save';
import { SURFACE } from '../src/world/worldgen';
import { O } from '../src/content/tiles';
import { CREATURES } from '../src/content/creatures';

function tick(g: Game, seconds: number) {
  for (let t = 0; t < seconds; t += 0.05) g.update(0.05);
}

function findCamp(g: Game) {
  for (let r = 50; r < 600; r += 8)
    for (let a = 0; a < 6.28; a += 0.2) {
      const c = g.world.gen.campAt(Math.round(Math.cos(a) * r), Math.round(Math.sin(a) * r));
      if (c) return c;
    }
  throw new Error('nenhum acampamento');
}

describe('acampamentos goblins', () => {
  it('guardas surgem, o baú fica trancado até serem derrotados e a limpeza persiste', () => {
    const g = new Game(4242);
    g.newGameKit();
    g.dev.god = true;
    const c = findCamp(g);
    expect(g.world.obj(SURFACE, c.x, c.y - 1)).toBe(O.CAMP_CHEST);
    g.player.x = c.x + 0.5;
    g.player.y = c.y + 8.5;
    tick(g, 1.2);
    const guards = g.mobs.filter((m) => m.campKey);
    expect(guards.length).toBeGreaterThanOrEqual(3);
    expect(guards.some((m) => m.def.id === 'hobgoblin')).toBe(true);
    g.player.x = c.x + 0.5;
    g.player.y = c.y + 0.5;
    g.interact();
    expect(g.ui.panel).not.toBe('chest');
    for (const m of [...guards]) g.damageMob(m, 99999, 0, 0);
    expect(g.campsCleared.size).toBe(1);
    expect(g.objectives.has('invasao')).toBe(true);
    g.interact();
    expect(g.ui.panel).toBe('chest');
    g.setPanel('none');
    const g2 = deserialize(JSON.parse(JSON.stringify(serialize(g))));
    expect(g2.campsCleared.has(`${c.x},${c.y}`)).toBe(true);
  });

  it('o escudo do hobgoblin bloqueia de frente, mas não pelas costas nem após o golpe', () => {
    const g = new Game(5);
    const h = g.spawnMob(CREATURES.hobgoblin, 30, 30, SURFACE);
    h.guardAng = 0; // escudo virado para +x
    h.state = 'chase';
    const hp = h.hp;
    g.damageMob(h, 20, -1, 0); // golpe vindo de +x (de frente)
    expect(h.hp).toBe(hp);
    g.damageMob(h, 20, 1, 0); // golpe pelas costas
    expect(h.hp).toBeLessThan(hp);
    const hp2 = h.hp;
    h.state = 'recover';
    g.damageMob(h, 20, -1, 0);
    expect(h.hp).toBeLessThan(hp2);
  });

  it('veteranos têm mais vida', () => {
    const g = new Game(6);
    const a = g.spawnMob(CREATURES.goblin, 0, 0, SURFACE, 0);
    const b = g.spawnMob(CREATURES.goblin, 0, 0, SURFACE, 2);
    expect(b.maxHp).toBeGreaterThan(a.maxHp);
  });
});

describe('defesa opcional e munição real', () => {
  it('invasões vêm desligadas e não começam sozinhas', () => {
    const g = new Game(21);
    g.devReactivate();
    expect(g.defense.enabled).toBe(false);
    g.defense.nextDay = 0;
    g.time.hour = 21;
    tick(g, 2);
    expect(g.defense.active).toBe(false);
    g.setInvasions(true);
    expect(g.canStartInvasion()).toBeNull();
    g.startInvasion();
    expect(g.defense.active).toBe(true);
  });

  it('torres só disparam com munição e se reabastecem de um baú vizinho', () => {
    const g = new Game(22);
    g.devReactivate();
    const n = g.nexusCenter();
    const tx = Math.floor(n.x) + 3;
    const ty = Math.floor(n.y) + 3;
    g.world.setObj(SURFACE, tx, ty, O.ARROW_TOWER);
    g.world.setObj(SURFACE, tx + 1, ty, O.CHEST);
    g.world.chests.set(`0:${tx + 1}:${ty}`, [{ id: 'flecha', count: 30 }, ...new Array(17).fill(null)]);
    tick(g, 3.5);
    expect(g.towerAmmoAt(tx, ty)).toBe(30);
    expect(g.world.chests.get(`0:${tx + 1}:${ty}`)!.some((s) => s?.id === 'flecha')).toBe(false);
    const m = g.spawnMob(CREATURES.goblin, tx + 4.5, ty + 0.5, SURFACE);
    m.def = { ...m.def, aggroRange: 0, speed: 0 };
    tick(g, 2);
    expect(g.towerAmmoAt(tx, ty)).toBeLessThan(30);
  });

  it('a Oficina de Munição transforma pedra do Extrator em flechas e abastece a torre vizinha', () => {
    const g = new Game(23);
    g.devReactivate();
    g.inventory.add({ id: 'coracao_guardiao', count: 1 });
    expect(g.evolveForge()).toBe(true);
    const n = g.nexusCenter();
    const x = Math.floor(n.x) - 4;
    const y = Math.floor(n.y) + 4;
    g.world.setObj(SURFACE, x, y, O.DART_WORKSHOP);
    g.world.setObj(SURFACE, x - 1, y, O.CHEST);
    g.world.setObj(SURFACE, x + 1, y, O.ARROW_TOWER);
    g.world.chests.set(`0:${x - 1}:${y}`, [{ id: 'pedra', count: 10 }, ...new Array(17).fill(null)]);
    tick(g, 12);
    expect(g.towerAmmoAt(x + 1, y)).toBeGreaterThanOrEqual(3);
    const left = g.world.chests.get(`0:${x - 1}:${y}`)!.find((s) => s?.id === 'pedra')?.count ?? 0;
    expect(left).toBeLessThan(10);
  });
});
