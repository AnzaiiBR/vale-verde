import { CONFIG } from '../config';
import { EXPANSIONS } from '../../data/expansions';

export const GATE_TILES = [{ tx: 17, ty: 16 }, { tx: 18, ty: 16 }];

/** Controla quais terrenos pertencem ao jogador. */
export class Land {
  owned = new Set<string>();
  static inRect(r: { x0: number; y0: number; x1: number; y1: number }, tx: number, ty: number) {
    return tx >= r.x0 && tx <= r.x1 && ty >= r.y0 && ty <= r.y1;
  }
  isOwned(tx: number, ty: number): boolean {
    if (Land.inRect(CONFIG.farm, tx, ty)) return true;
    return EXPANSIONS.some((e) => this.owned.has(e.id) && Land.inRect(e.rect, tx, ty));
  }
  has(id: string) { return this.owned.has(id); }
  own(id: string) { this.owned.add(id); }
  /** Tiles de cerca: vizinhos (8 direções) das terras suas que não são suas. */
  ring(): { tx: number; ty: number }[] {
    const out: { tx: number; ty: number }[] = [];
    const signs = new Set(EXPANSIONS.filter((e) => !this.owned.has(e.id)).map((e) => e.sign.tx + ',' + e.sign.ty));
    for (let ty = 12; ty < CONFIG.mapH - 2; ty++) for (let tx = 4; tx < CONFIG.mapW - 2; tx++) {
      if (this.isOwned(tx, ty)) continue;
      if (GATE_TILES.some((g) => g.tx === tx && g.ty === ty) || signs.has(tx + ',' + ty)) continue;
      let near = false;
      for (let dy = -1; dy <= 1 && !near; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && this.isOwned(tx + dx, ty + dy)) { near = true; break; }
      if (near) out.push({ tx, ty });
    }
    return out;
  }
}
