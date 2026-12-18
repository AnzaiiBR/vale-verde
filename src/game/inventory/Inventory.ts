import { CONFIG } from '../config';
import type { ItemKind } from '../../data/items/items';

export interface Slot { kind: ItemKind; id: string; qty: number; }
export interface InventorySave { slots: (Slot | null)[]; selected: number; }

export class Inventory {
  capacity = CONFIG.inventorySlots;
  slots: (Slot | null)[] = Array(CONFIG.inventorySlots).fill(null);
  selected = 0;

  /** Quantidade que ainda cabe deste item. */
  room(kind: ItemKind, id: string): number {
    let r = 0;
    for (const s of this.slots) {
      if (!s) r += kind === 'tool' ? 1 : CONFIG.maxStack;
      else if (kind !== 'tool' && s.kind === kind && s.id === id) r += CONFIG.maxStack - s.qty;
    }
    return r;
  }
  add(kind: ItemKind, id: string, qty = 1): boolean {
    if (this.room(kind, id) < qty) return false;
    if (kind !== 'tool') {
      for (const s of this.slots) {
        if (s && s.kind === kind && s.id === id && s.qty < CONFIG.maxStack) {
          const n = Math.min(qty, CONFIG.maxStack - s.qty); s.qty += n; qty -= n;
          if (qty <= 0) return true;
        }
      }
    }
    while (qty > 0) {
      const i = this.slots.findIndex((s) => s === null);
      const n = kind === 'tool' ? 1 : Math.min(qty, CONFIG.maxStack);
      this.slots[i] = { kind, id, qty: n }; qty -= n;
    }
    return true;
  }
  count(kind: ItemKind, id: string): number {
    return this.slots.reduce((a, s) => a + (s && s.kind === kind && s.id === id ? s.qty : 0), 0);
  }
  removeItems(kind: ItemKind, id: string, qty: number): boolean {
    if (this.count(kind, id) < qty) return false;
    for (let i = this.slots.length - 1; i >= 0 && qty > 0; i--) {
      const s = this.slots[i]; if (!s || s.kind !== kind || s.id !== id) continue;
      const n = Math.min(qty, s.qty); this.consume(i, n); qty -= n;
    }
    return true;
  }
  current(): Slot | null { return this.slots[this.selected]; }
  consume(index: number, qty = 1) {
    const s = this.slots[index]; if (!s) return;
    s.qty -= qty; if (s.qty <= 0) this.slots[index] = null;
  }
  setCapacity(n: number) { while (this.slots.length < n) this.slots.push(null); this.capacity = n; }
  swap(a: number, b: number) { [this.slots[a], this.slots[b]] = [this.slots[b], this.slots[a]]; }
  serialize(): InventorySave { return { slots: this.slots.map((s) => (s ? { ...s } : null)), selected: this.selected }; }
  load(d: InventorySave) {
    const cap = Math.max(CONFIG.inventorySlots, d.slots.length);
    this.slots = Array(cap).fill(null).map((_, i) => (d.slots[i] ? { ...d.slots[i]! } : null));
    this.capacity = cap; this.selected = d.selected ?? 0;
  }
  static starter(): Inventory {
    const inv = new Inventory();
    ['hoe', 'can', 'axe', 'pickaxe'].forEach((t) => inv.add('tool', t));
    inv.add('seed', 'turnip', 10); inv.add('seed', 'potato', 5); inv.add('seed', 'carrot', 5);
    return inv;
  }
}
