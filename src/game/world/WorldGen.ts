import { CONFIG } from '../config';
import { EXPANSIONS } from '../../data/expansions';
import { GATE_TILES } from './Land';

export interface ObstacleDef { id: string; kind: 'tree' | 'rock'; tx: number; ty: number; solidBorder: boolean; }

function rng(seed: number) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** Área visual total do lago, incluindo margem, píer e vegetação. */
export function isPondArea(tx: number, ty: number) {
  const p = CONFIG.pond;
  return tx >= p.x0 && tx <= p.x1 && ty >= p.y0 && ty <= p.y1;
}

/** Máscara aproximada da água: margem irregular e píer oeste ficam caminháveis. */
export function isPond(tx: number, ty: number) {
  const p = CONFIG.pond;
  const cx = (p.x0 + p.x1 + 1) / 2;
  const cy = (p.y0 + p.y1 + 1) / 2;
  const rx = (p.x1 - p.x0 + 1) * 0.47;
  const ry = (p.y1 - p.y0 + 1) * 0.39;
  const nx = (tx + 0.5 - cx) / rx;
  const ny = (ty + 0.5 - cy) / ry;
  const inside = nx * nx + ny * ny < 1.0;
  // O pequeno píer de madeira no lado oeste faz parte da área caminhável.
  const dock = tx <= p.x0 + 2 && ty >= p.y0 + 4 && ty <= p.y0 + 6;
  return inside && !dock;
}
/** Retângulos protegidos onde nada aleatório nasce. */
export function isPath(tx: number, ty: number) {
  if (tx >= 17 && tx <= 18 && ty >= 8 && ty <= 16) return true; // do portão até a praça
  return tx >= 16 && tx <= 36 && ty >= 8 && ty <= 13; // praça da cidade
}
const SIGNS = new Set(EXPANSIONS.map((e) => e.sign.tx + ',' + e.sign.ty));
function reserved(tx: number, ty: number) {
  if (tx >= 14 && tx <= 38 && ty >= 3 && ty <= 16) return true; // cidade
  if (SIGNS.has(tx + ',' + ty) || GATE_TILES.some((g) => g.tx === tx && g.ty === ty)) return true;
  const f = CONFIG.farm, h = CONFIG.house, p = CONFIG.pond;
  if (tx >= f.x0 - 2 && tx <= f.x1 + 2 && ty >= f.y0 - 2 && ty <= f.y1 + 2) return true;
  if (tx >= h.x - 2 && tx <= h.x + 8 && ty >= h.y - 1 && ty <= h.y + 7) return true;
  // Corredor de acesso entre a cidade e o portão da fazenda: não gerar árvores/pedras nele.
  if (tx >= 17 && tx <= 18 && ty >= 8 && ty <= 17) return true;
  if (tx >= p.x0 - 1 && tx <= p.x1 + 1 && ty >= p.y0 - 1 && ty <= p.y1 + 1) return true;
  return false;
}
export function generateObstacles(): ObstacleDef[] {
  const r = rng(1337); const out: ObstacleDef[] = [];
  for (let ty = 0; ty < CONFIG.mapH; ty++) for (let tx = 0; tx < CONFIG.mapW; tx++) {
    const border = tx < 2 || ty < 2 || tx >= CONFIG.mapW - 2 || ty >= CONFIG.mapH - 2;
    if (border) { if ((tx + ty) % 1 === 0) out.push({ id: `tree:${tx},${ty}`, kind: 'tree', tx, ty, solidBorder: true }); continue; }
    if (reserved(tx, ty)) continue;
    const v = r();
    if (v < 0.07) out.push({ id: `tree:${tx},${ty}`, kind: 'tree', tx, ty, solidBorder: false });
    else if (v < 0.095) out.push({ id: `rock:${tx},${ty}`, kind: 'rock', tx, ty, solidBorder: false });
  }
  return out;
}
