import type { SaveData } from './repositories/SaveRepository';
/** Valida e migra saves antigos (v1/v2) ou importados para o formato atual (v3). */
export function normalizeSave(raw: any): SaveData | null {
  if (!raw || typeof raw !== 'object' || ![1, 2, 3].includes(raw.version)) return null;
  if (!raw.player || !raw.inventory || !Array.isArray(raw.plots) || !raw.time || typeof raw.money !== 'number') return null;
  const houseLevel = Number.isInteger(raw.houseLevel) ? Math.max(1, Math.min(4, raw.houseLevel)) : 1;
  return {
    ...raw, version: 3, houseLevel,
    removed: raw.removed ?? [], expansions: raw.expansions ?? [], buildings: raw.buildings ?? [], questIndex: raw.questIndex ?? 0, animals: raw.animals ?? [],
    toolLevels: { hoe: 1, can: 1, axe: 1, pickaxe: 1, ...(raw.toolLevels ?? {}) },
  } as SaveData;
}
