export interface ToolUpgrade { name: string; desc: string; price: number; minLevel: number; }
/** Índice 0 = melhoria do nível 1 → 2, índice 1 = nível 2 → 3. */
export const TOOL_UPGRADES: Record<string, ToolUpgrade[]> = {
  hoe:     [{ name: 'Enxada de Cobre', desc: 'Ara 3 tiles em linha', price: 300, minLevel: 3 }, { name: 'Enxada de Ferro', desc: 'Ara 5 tiles em linha', price: 1200, minLevel: 7 }],
  can:     [{ name: 'Regador de Cobre', desc: 'Rega 3 tiles em linha', price: 300, minLevel: 3 }, { name: 'Regador de Ferro', desc: 'Rega 5 tiles em linha', price: 1200, minLevel: 7 }],
  axe:     [{ name: 'Machado de Cobre', desc: 'Derruba árvores em 2 golpes', price: 250, minLevel: 3 }, { name: 'Machado de Ferro', desc: 'Derruba árvores em 1 golpe', price: 900, minLevel: 7 }],
  pickaxe: [{ name: 'Picareta de Cobre', desc: 'Quebra pedras em 2 golpes', price: 250, minLevel: 3 }, { name: 'Picareta de Ferro', desc: 'Quebra pedras em 1 golpe', price: 900, minLevel: 7 }],
};
/** Tiles afetados em linha por nível da ferramenta (enxada/regador). */
export const LINE_LENGTH = [1, 3, 5];
export const BACKPACKS = [
  { slots: 30, price: 300, minLevel: 2 },
  { slots: 40, price: 1000, minLevel: 6 },
  { slots: 50, price: 3000, minLevel: 10 },
];
