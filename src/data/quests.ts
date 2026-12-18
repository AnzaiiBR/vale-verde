export interface QuestDef { id: string; cropId: string; qty: number; money: number; xp: number; }
/** Missões do Zeca, em sequência. */
export const QUESTS: QuestDef[] = [
  { id: 'q1', cropId: 'turnip',     qty: 3, money: 40,   xp: 40 },
  { id: 'q2', cropId: 'potato',     qty: 3, money: 90,   xp: 70 },
  { id: 'q3', cropId: 'carrot',     qty: 4, money: 200,  xp: 110 },
  { id: 'q4', cropId: 'wheat',      qty: 5, money: 350,  xp: 160 },
  { id: 'q5', cropId: 'tomato',     qty: 6, money: 600,  xp: 240 },
  { id: 'q6', cropId: 'strawberry', qty: 6, money: 900,  xp: 350 },
  { id: 'q7', cropId: 'corn',       qty: 8, money: 2500, xp: 600 },
  { id: 'q8', cropId: 'pumpkin',    qty: 4, money: 5000, xp: 1200 },
];
