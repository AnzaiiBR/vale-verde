import { SEEDS } from '../seeds/seeds';
import { CONFIG } from '../../game/config';
import { BUILDINGS } from '../buildings/buildings';

export type ItemKind = 'tool' | 'seed' | 'crop' | 'material' | 'building';
export interface ItemInfo { icon: string; name: string; sell: number; }

export const TOOLS = [
  { id: 'hoe', name: 'Enxada', icon: '⛏️' },
  { id: 'can', name: 'Regador', icon: '🚿' },
  { id: 'axe', name: 'Machado', icon: '🪓' },
  { id: 'pickaxe', name: 'Picareta', icon: '🔨' },
];

export function itemInfo(kind: ItemKind, id: string): ItemInfo {
  if (kind === 'tool') { const t = TOOLS.find((x) => x.id === id)!; return { icon: t.icon, name: t.name, sell: 0 }; }
  if (kind === 'seed') { const s = SEEDS.find((x) => x.id === id)!; return { icon: '🌱', name: 'Sementes de ' + s.name, sell: 0 }; }
  if (kind === 'crop') { const s = SEEDS.find((x) => x.id === id)!; return { icon: s.icon, name: s.name, sell: s.sellPrice }; }
  if (kind === 'building') { const b = BUILDINGS.find((x) => x.id === id)!; return { icon: b.icon, name: b.name, sell: 0 }; }
  if (id === 'wood') return { icon: '🪵', name: 'Madeira', sell: CONFIG.materials.wood.sell };
  if (id === 'egg') return { icon: '🥚', name: 'Ovo', sell: CONFIG.materials.egg.sell };
  if (id === 'milk') return { icon: '🥛', name: 'Leite', sell: CONFIG.materials.milk.sell };
  return { icon: '🪨', name: 'Pedra', sell: CONFIG.materials.stone.sell };
}
