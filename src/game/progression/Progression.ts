import { CONFIG } from '../config';
export class Progression {
  level = 1; xp = 0;
  xpToNext() { return CONFIG.xp.toNext(this.level); }
  /** Retorna os níveis alcançados. */
  addXp(n: number): number[] {
    const gained: number[] = [];
    if (this.level >= CONFIG.xp.maxLevel) return gained;
    this.xp += n;
    while (this.level < CONFIG.xp.maxLevel && this.xp >= this.xpToNext()) {
      this.xp -= this.xpToNext(); this.level++; gained.push(this.level);
    }
    return gained;
  }
}
