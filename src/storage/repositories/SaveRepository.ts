import type { Plot } from '../../game/farming/FarmingSystem';
import type { InventorySave } from '../../game/inventory/Inventory';

export interface BuildingInst { id: string; tx: number; ty: number; }
export interface SaveData {
  version: 3;
  savedAt: number;
  player: { x: number; y: number; facing: string };
  money: number;
  level: number;
  xp: number;
  inventory: InventorySave;
  plots: Plot[];
  time: { day: number; minutes: number };
  /** Obstáculos já removidos (árvores/pedras cortadas). */
  removed: string[];
  expansions: string[];
  toolLevels: Record<string, number>;
  buildings: BuildingInst[];
  questIndex: number;
  animals: { id: number; type: string; age: number }[];
  /** Nível visual da casa do jogador (1 a 4). */
  houseLevel: number;
}

/** Contrato de persistência. Trocar por uma API Node/PostgreSQL = nova implementação desta interface. */
export interface SaveRepository {
  load(): Promise<SaveData | null>;
  save(data: SaveData): Promise<void>;
  clear(): Promise<void>;
}
