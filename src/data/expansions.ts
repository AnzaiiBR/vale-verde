export interface ExpansionDef {
  id: string; name: string; price: number; minLevel: number; xp: number;
  rect: { x0: number; y0: number; x1: number; y1: number };
  /** Tile da placa "À venda" (fica na cerca, ao lado de uma terra já sua). */
  sign: { tx: number; ty: number };
}
/** Devem ser compradas em ordem. Preços e níveis configuráveis. */
export const EXPANSIONS: ExpansionDef[] = [
  { id: 'e1', name: 'Campo Sul',        price: 500,   minLevel: 1,  xp: 100, rect: { x0: 8,  y0: 30, x1: 28, y1: 38 }, sign: { tx: 14, ty: 30 } },
  { id: 'e2', name: 'Prado Leste',      price: 1500,  minLevel: 3,  xp: 200, rect: { x0: 29, y0: 17, x1: 39, y1: 29 }, sign: { tx: 29, ty: 23 } },
  { id: 'e3', name: 'Várzea Sudeste',   price: 4000,  minLevel: 5,  xp: 300, rect: { x0: 29, y0: 30, x1: 39, y1: 38 }, sign: { tx: 29, ty: 34 } },
  { id: 'e4', name: 'Planalto Grande',  price: 10000, minLevel: 8,  xp: 500, rect: { x0: 40, y0: 17, x1: 55, y1: 29 }, sign: { tx: 40, ty: 23 } },
  { id: 'e5', name: 'Vale do Rio',      price: 25000, minLevel: 12, xp: 800, rect: { x0: 40, y0: 30, x1: 55, y1: 41 }, sign: { tx: 45, ty: 30 } },
];
