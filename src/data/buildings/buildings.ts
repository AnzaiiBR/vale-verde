export interface BuildingDef {
  id: string; name: string; icon: string; desc: string; price: number; minLevel: number;
  /** Raio de rega automática (1 = 3x3, 2 = 5x5). */
  radius: number; materials: { wood?: number; stone?: number };
}
export const BUILDINGS: BuildingDef[] = [
  { id: 'sprinkler',  name: 'Aspersor',        icon: '💦', desc: 'Rega sozinho os 8 tiles ao redor toda manhã', price: 120, minLevel: 3, radius: 1, materials: { wood: 6 } },
  { id: 'sprinkler2', name: 'Aspersor Grande', icon: '⛲', desc: 'Rega sozinho uma área 5x5 toda manhã',        price: 600, minLevel: 9, radius: 2, materials: { wood: 10, stone: 8 } },
];
export const getBuilding = (id: string) => BUILDINGS.find((b) => b.id === id)!;
