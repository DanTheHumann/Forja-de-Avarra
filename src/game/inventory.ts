import { item } from '../content/items';
import type { ItemStack, Cost } from './gear';
import { displayName } from './gear';

export class Inventory {
  slots: (ItemStack | null)[];
  constructor(size: number) {
    this.slots = new Array(size).fill(null);
  }

  get size() {
    return this.slots.length;
  }

  /** Adiciona a pilha; retorna a quantidade que não coube. */
  add(stack: ItemStack): number {
    const d = item(stack.id);
    let left = stack.count;
    if (!stack.gear && d.stack > 1) {
      for (const s of this.slots) {
        if (s && s.id === stack.id && !s.gear && s.count < d.stack) {
          const n = Math.min(left, d.stack - s.count);
          s.count += n;
          left -= n;
          if (left <= 0) return 0;
        }
      }
    }
    for (let i = 0; i < this.slots.length && left > 0; i++) {
      if (!this.slots[i]) {
        const n = Math.min(left, d.stack);
        this.slots[i] = { ...stack, count: n };
        left -= n;
      }
    }
    return left;
  }

  canFit(stack: ItemStack): boolean {
    const d = item(stack.id);
    let left = stack.count;
    for (const s of this.slots) {
      if (!s) left -= d.stack;
      else if (!stack.gear && s.id === stack.id && !s.gear) left -= d.stack - s.count;
      if (left <= 0) return true;
    }
    return left <= 0;
  }

  count(id: string): number {
    let n = 0;
    for (const s of this.slots) if (s && s.id === id) n += s.count;
    return n;
  }

  hasAll(costs: Cost[], times = 1): boolean {
    return costs.every((c) => this.count(c.id) >= c.count * times);
  }

  /** Remove itens (prioriza pilhas não favoritas e do fim). */
  remove(id: string, n: number): boolean {
    if (this.count(id) < n) return false;
    for (let pass = 0; pass < 2 && n > 0; pass++) {
      for (let i = this.slots.length - 1; i >= 0 && n > 0; i--) {
        const s = this.slots[i];
        if (!s || s.id !== id) continue;
        if (pass === 0 && s.fav) continue;
        const k = Math.min(n, s.count);
        s.count -= k;
        n -= k;
        if (s.count <= 0) this.slots[i] = null;
      }
    }
    return true;
  }

  removeAll(costs: Cost[], times = 1): boolean {
    if (!this.hasAll(costs, times)) return false;
    for (const c of costs) this.remove(c.id, c.count * times);
    return true;
  }

  indexOfUid(uid: number): number {
    return this.slots.findIndex((s) => s?.gear?.uid === uid);
  }

  /** Ordena slots (exceto a barra de atalhos se `skip` > 0), agrupando por tipo. */
  sort(skip = 0) {
    const fixed = this.slots.slice(0, skip);
    const rest = this.slots.slice(skip).filter((s): s is ItemStack => !!s);
    const merged: ItemStack[] = [];
    for (const s of rest) {
      const d = item(s.id);
      const target = !s.gear && merged.find((m) => m.id === s.id && !m.gear && m.count < d.stack);
      if (target) {
        const n = Math.min(s.count, d.stack - target.count);
        target.count += n;
        if (s.count - n > 0) merged.push({ ...s, count: s.count - n });
      } else merged.push({ ...s });
    }
    const order = ['gear', 'tool', 'ammo', 'food', 'essence', 'special', 'seed', 'placeable', 'resource'];
    merged.sort((a, b) => {
      if (!!a.fav !== !!b.fav) return a.fav ? -1 : 1;
      const ka = order.indexOf(item(a.id).kind);
      const kb = order.indexOf(item(b.id).kind);
      if (ka !== kb) return ka - kb;
      return displayName(a).localeCompare(displayName(b));
    });
    const out: (ItemStack | null)[] = [...fixed, ...merged];
    while (out.length < this.slots.length) out.push(null);
    this.slots = out;
  }

  toJSON() {
    return this.slots;
  }
}
