export interface SeedDef {
  id: string;
  name: string;
  icon: string;
  buyPrice: number;
  minLevel: number;
  growDays: number;
  /** Quantidade de colheitas antes de a planta acabar. */
  harvests: number;
  sellPrice: number;
  xp: number;
  /** Cor do fruto no sprite gerado. */
  color: string;
}

/** Valores iniciais — todos configuráveis. */
export const SEEDS: SeedDef[] = [
  { id: 'turnip',   name: 'Nabo',    icon: '🧅', buyPrice: 10,  minLevel: 1,  growDays: 2,  harvests: 1, sellPrice: 20,   xp: 8,   color: '#e8d4f0' },
  { id: 'potato',   name: 'Batata',  icon: '🥔', buyPrice: 20,  minLevel: 2,  growDays: 3,  harvests: 1, sellPrice: 40,   xp: 14,  color: '#c99a5b' },
  { id: 'carrot',   name: 'Cenoura', icon: '🥕', buyPrice: 35,  minLevel: 3,  growDays: 4,  harvests: 1, sellPrice: 70,   xp: 22,  color: '#ff8c1a' },
  { id: 'wheat',    name: 'Trigo',   icon: '🌾', buyPrice: 40,  minLevel: 4,  growDays: 4,  harvests: 1, sellPrice: 80,   xp: 26,  color: '#e6c34a' },
  { id: 'tomato',   name: 'Tomate',  icon: '🍅', buyPrice: 60,  minLevel: 5,  growDays: 6,  harvests: 3, sellPrice: 90,   xp: 34,  color: '#e0301e' },
  { id: 'strawberry', name: 'Morango', icon: '🍓', buyPrice: 90, minLevel: 7, growDays: 8,  harvests: 4, sellPrice: 120,  xp: 50,  color: '#f03a5f' },
  { id: 'corn',     name: 'Milho',   icon: '🌽', buyPrice: 150, minLevel: 10, growDays: 10, harvests: 2, sellPrice: 300,  xp: 90,  color: '#ffd93b' },
  { id: 'pumpkin',  name: 'Abóbora', icon: '🎃', buyPrice: 300, minLevel: 15, growDays: 12, harvests: 1, sellPrice: 900,  xp: 200, color: '#f57c00' },
];
export const getSeed = (id: string): SeedDef => {
  const s = SEEDS.find((x) => x.id === id);
  if (!s) throw new Error('Semente desconhecida: ' + id);
  return s;
};
