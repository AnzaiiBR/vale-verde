/** Configurações centralizadas de balanceamento. Altere aqui para ajustar o jogo. */
export const CONFIG = {
  tile: 32,
  mapW: 64,
  mapH: 44,
  playerSpeed: 150,
  startMoney: 100,
  /** Minutos de jogo por segundo real (10 => um dia de 06:00 a 24:00 dura ~108 s). */
  minutesPerSecond: 10,
  dayStartMinutes: 6 * 60,
  dayEndMinutes: 24 * 60,
  daysPerSeason: 28,
  autosaveSeconds: 30,
  inventorySlots: 20,
  hotbarSlots: 10,
  maxStack: 99,
  cropRegrowDays: 2,
  /** Área cultivável (coordenadas de tile, inclusivas). */
  farm: { x0: 8, y0: 17, x1: 28, y1: 29 },
  house: { x: 10, y: 5 },
  pond: { x0: 38, y0: 6, x1: 50, y1: 15 },
  xp: {
    plant: 3,
    water: 1,
    /** XP necessária para sair do nível n. */
    toNext: (level: number) => Math.floor(40 * Math.pow(level, 1.6)),
    maxLevel: 50,
  },
  tools: { treeHits: 3, rockHits: 3 },
  materials: {
    wood: { sell: 4, drop: 2 },
    stone: { sell: 6, drop: 1 },
    egg: { sell: 20, drop: 0 },
    milk: { sell: 60, drop: 0 },
  },
};
export const SEASONS = ['Primavera', 'Verão', 'Outono', 'Inverno'];
