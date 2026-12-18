import { CONFIG } from '../config';
import { getSeed } from '../../data/seeds/seeds';

export interface Plot {
  tx: number; ty: number;
  watered: boolean;
  cropId?: string;
  daysGrown: number;
  harvestsLeft: number;
}

/** Lógica pura de fazenda (sem Phaser) — pronta para rodar também em servidor. */
export class FarmingSystem {
  plots = new Map<string, Plot>();
  static key(tx: number, ty: number) { return tx + ',' + ty; }
  static inFarm(tx: number, ty: number) {
    const f = CONFIG.farm; return tx >= f.x0 && tx <= f.x1 && ty >= f.y0 && ty <= f.y1;
  }
  get(tx: number, ty: number) { return this.plots.get(FarmingSystem.key(tx, ty)); }

  till(tx: number, ty: number): Plot | null {
    if (this.get(tx, ty)) return null;
    const p: Plot = { tx, ty, watered: false, daysGrown: 0, harvestsLeft: 0 };
    this.plots.set(FarmingSystem.key(tx, ty), p); return p;
  }
  plant(tx: number, ty: number, seedId: string): boolean {
    const p = this.get(tx, ty); if (!p || p.cropId) return false;
    p.cropId = seedId; p.daysGrown = 0; p.harvestsLeft = getSeed(seedId).harvests; return true;
  }
  water(tx: number, ty: number): boolean {
    const p = this.get(tx, ty); if (!p || p.watered) return false; p.watered = true; return true;
  }
  /** 0..2 = crescendo, 3 = pronta. -1 = sem planta. */
  stage(p: Plot): number {
    if (!p.cropId) return -1;
    const g = getSeed(p.cropId).growDays;
    if (p.daysGrown >= g) return 3;
    return Math.min(2, Math.floor((p.daysGrown / g) * 3));
  }
  harvest(tx: number, ty: number): { cropId: string; xp: number } | null {
    const p = this.get(tx, ty); if (!p || !p.cropId || this.stage(p) !== 3) return null;
    const s = getSeed(p.cropId);
    p.harvestsLeft--;
    if (p.harvestsLeft > 0) p.daysGrown = Math.max(0, s.growDays - CONFIG.cropRegrowDays);
    else { p.cropId = undefined; p.daysGrown = 0; }
    return { cropId: s.id, xp: s.xp };
  }
  /** A planta só cresce se foi regada no dia. A terra seca de novo todo dia. */
  advanceDay() {
    for (const p of this.plots.values()) {
      if (p.cropId && p.watered && this.stage(p) !== 3) p.daysGrown++;
      p.watered = false;
    }
  }
  serialize(): Plot[] { return [...this.plots.values()].map((p) => ({ ...p })); }
  load(list: Plot[]) { this.plots.clear(); list.forEach((p) => this.plots.set(FarmingSystem.key(p.tx, p.ty), { ...p })); }
}
