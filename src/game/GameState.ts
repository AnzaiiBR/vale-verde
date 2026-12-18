import { CONFIG } from './config';
import { FarmingSystem } from './farming/FarmingSystem';
import { Inventory } from './inventory/Inventory';
import { Progression } from './progression/Progression';
import { TimeSystem } from './time/TimeSystem';
import { Land } from './world/Land';
import { getSeed, SEEDS } from '../data/seeds/seeds';
import { itemInfo } from '../data/items/items';
import { EXPANSIONS } from '../data/expansions';
import { TOOL_UPGRADES, BACKPACKS } from '../data/shop';
import { BUILDINGS, getBuilding } from '../data/buildings/buildings';
import { QUESTS } from '../data/quests';
import { ANIMALS, ANIMAL_CAPACITY, getAnimal } from '../data/animals';
import { HOUSE_UPGRADES } from '../data/house';
import type { SaveData, BuildingInst } from '../storage/repositories/SaveRepository';

export interface Result { ok: boolean; msg: string; }
const no = (msg: string): Result => ({ ok: false, msg });
const yes = (msg: string): Result => ({ ok: true, msg });

/**
 * Estado completo do jogo e regras de economia. Não depende do Phaser nem do navegador:
 * pode ser reaproveitado por um servidor Node.js no futuro multiplayer.
 */
export class GameState {
  money = CONFIG.startMoney;
  prog = new Progression();
  inv = Inventory.starter();
  farming = new FarmingSystem();
  time = new TimeSystem();
  land = new Land();
  toolLevels: Record<string, number> = { hoe: 1, can: 1, axe: 1, pickaxe: 1 };
  buildings: BuildingInst[] = [];
  removed = new Set<string>();
  questIndex = 0;
  animals: { id: number; type: string; age: number }[] = [];
  houseLevel = 1;
  /** Mensagens (ex.: subiu de nível) para a interface exibir. */
  messages: string[] = [];

  gainXp(n: number) {
    for (const l of this.prog.addXp(n)) {
      const names = SEEDS.filter((s) => s.minLevel === l).map((s) => s.name);
      this.messages.push(`⭐ Nível ${l}!` + (names.length ? ' Liberou: ' + names.join(', ') : ''));
    }
  }

  // ----- loja
  buySeed(id: string, qty: number): Result {
    const s = getSeed(id);
    if (this.prog.level < s.minLevel) return no(`Exige nível ${s.minLevel}.`);
    const cost = s.buyPrice * qty;
    if (this.money < cost) return no('Moedas insuficientes.');
    if (!this.inv.add('seed', id, qty)) return no('Inventário cheio.');
    this.money -= cost; return yes(`Comprou ${qty}x sementes de ${s.name}.`);
  }
  toolUpgrade(tool: string) { return TOOL_UPGRADES[tool][this.toolLevels[tool] - 1] ?? null; }
  buyToolUpgrade(tool: string): Result {
    const up = this.toolUpgrade(tool); if (!up) return no('Já está no nível máximo.');
    if (this.prog.level < up.minLevel) return no(`Exige nível ${up.minLevel}.`);
    if (this.money < up.price) return no('Moedas insuficientes.');
    this.money -= up.price; this.toolLevels[tool]++; return yes(`${up.name} adquirida!`);
  }
  nextBackpack() { return BACKPACKS.find((b) => b.slots > this.inv.capacity) ?? null; }
  buyBackpack(): Result {
    const b = this.nextBackpack(); if (!b) return no('Mochila já está no máximo.');
    if (this.prog.level < b.minLevel) return no(`Exige nível ${b.minLevel}.`);
    if (this.money < b.price) return no('Moedas insuficientes.');
    this.money -= b.price; this.inv.setCapacity(b.slots); return yes(`Mochila ampliada para ${b.slots} slots!`);
  }
  buyBuilding(id: string): Result {
    const b = getBuilding(id);
    if (this.prog.level < b.minLevel) return no(`Exige nível ${b.minLevel}.`);
    if (this.money < b.price) return no('Moedas insuficientes.');
    for (const [m, q] of Object.entries(b.materials)) if (this.inv.count('material', m) < q!) return no(`Faltam materiais: ${q} ${itemInfo('material', m).name}.`);
    if (this.inv.room('building', id) < 1) return no('Inventário cheio.');
    for (const [m, q] of Object.entries(b.materials)) this.inv.removeItems('material', m, q!);
    this.money -= b.price; this.inv.add('building', id, 1); return yes(`${b.name} comprado! Use no mapa.`);
  }
  sellSlot(index: number, qty?: number): Result {
    const s = this.inv.slots[index];
    if (!s || (s.kind !== 'crop' && s.kind !== 'material')) return no('Esse item não pode ser vendido.');
    const n = Math.min(qty ?? s.qty, s.qty); const total = itemInfo(s.kind, s.id).sell * n;
    this.inv.consume(index, n); this.money += total; return yes(`Vendeu ${n} por 🪙 ${total}.`);
  }
  sellAll(): Result & { total: number } {
    let total = 0, count = 0;
    this.inv.slots.forEach((s, i) => {
      if (s && (s.kind === 'crop' || s.kind === 'material')) { total += itemInfo(s.kind, s.id).sell * s.qty; count += s.qty; this.inv.slots[i] = null; }
    });
    this.money += total;
    return { ok: count > 0, msg: count ? `Vendeu ${count} itens por 🪙 ${total}.` : 'Você não tem nada para vender.', total };
  }

  // ----- animais
  maxAnimals() { return ANIMAL_CAPACITY.base + ANIMAL_CAPACITY.perExpansion * this.land.owned.size; }
  buyAnimal(type: string): Result {
    const a = getAnimal(type);
    if (this.prog.level < a.minLevel) return no(`Exige nível ${a.minLevel}.`);
    if (this.money < a.price) return no('Moedas insuficientes.');
    if (this.animals.length >= this.maxAnimals()) return no('Sem espaço! Compre mais terras para criar mais animais.');
    this.money -= a.price;
    this.animals.push({ id: Math.max(0, ...this.animals.map((x) => x.id)) + 1, type, age: 0 });
    return yes(`${a.name} comprado! Ele já está na sua fazenda.`);
  }
  /** Produção diária dos animais e crescimento dos filhotes. */
  private animalsDay() {
    const made: Record<string, number> = {}; let lost = 0;
    for (const an of this.animals) {
      const d = getAnimal(an.type); an.age++;
      if (d.growDays && d.growsInto && an.age >= d.growDays) { an.type = d.growsInto; an.age = 0; this.messages.push(`🐔 Um pintinho cresceu e virou galinha!`); }
      else if (d.product) { if (this.inv.add('material', d.product, 1)) made[d.product] = (made[d.product] ?? 0) + 1; else lost++; }
    }
    for (const [m, n] of Object.entries(made)) this.messages.push(`${itemInfo('material', m).icon} +${n} ${itemInfo('material', m).name}`);
    if (lost) this.messages.push('Inventário cheio: alguns produtos dos animais se perderam.');
  }

  // ----- casa do jogador
  nextHouseUpgrade() { return HOUSE_UPGRADES.find((h) => h.level === this.houseLevel + 1) ?? null; }
  buyHouseUpgrade(): Result {
    const next = this.nextHouseUpgrade();
    if (!next) return no('Sua casa já está no nível máximo.');
    if (this.money < next.price) return no(`Você precisa de 🪙 ${next.price} para melhorar a casa.`);
    this.money -= next.price;
    this.houseLevel = next.level;
    return yes(`Casa melhorada para o nível ${next.level}: ${next.name}!`);
  }

  // ----- terras
  expansionStatus(id: string): 'owned' | 'available' | 'locked' {
    if (this.land.has(id)) return 'owned';
    const i = EXPANSIONS.findIndex((e) => e.id === id);
    return i === 0 || this.land.has(EXPANSIONS[i - 1].id) ? 'available' : 'locked';
  }
  buyExpansion(id: string): Result {
    const e = EXPANSIONS.find((x) => x.id === id)!;
    const st = this.expansionStatus(id);
    if (st === 'owned') return no('Você já possui este terreno.');
    if (st === 'locked') return no('Compre os terrenos anteriores primeiro.');
    if (this.prog.level < e.minLevel) return no(`Exige nível de agricultura ${e.minLevel}.`);
    if (this.money < e.price) return no('Moedas insuficientes.');
    this.money -= e.price; this.land.own(id); this.gainXp(e.xp);
    return yes(`${e.name} agora é seu!`);
  }

  // ----- missões
  currentQuest() { return QUESTS[this.questIndex] ?? null; }
  deliverQuest(): Result {
    const q = this.currentQuest(); if (!q) return no('Sem missões no momento.');
    if (this.inv.count('crop', q.cropId) < q.qty) return no('Você ainda não tem tudo.');
    this.inv.removeItems('crop', q.cropId, q.qty); this.money += q.money; this.gainXp(q.xp); this.questIndex++;
    return yes(`Missão cumprida! +🪙 ${q.money} +${q.xp} XP`);
  }

  // ----- tempo
  /** Aspersores regam e depois as plantas crescem. */
  advanceDay() {
    for (const b of this.buildings) {
      const r = getBuilding(b.id).radius;
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) this.farming.water(b.tx + dx, b.ty + dy);
    }
    this.farming.advanceDay(); this.animalsDay(); this.time.nextDay();
  }
  buildingAt(tx: number, ty: number) { return this.buildings.find((b) => b.tx === tx && b.ty === ty); }

  // ----- persistência
  serialize(player: { x: number; y: number; facing: string }): SaveData {
    return {
      version: 3, savedAt: Date.now(), player, money: this.money, level: this.prog.level, xp: this.prog.xp,
      inventory: this.inv.serialize(), plots: this.farming.serialize(), time: { day: this.time.day, minutes: this.time.minutes },
      removed: [...this.removed], expansions: [...this.land.owned], toolLevels: { ...this.toolLevels },
      buildings: this.buildings.map((b) => ({ ...b })), questIndex: this.questIndex, animals: this.animals.map((a) => ({ ...a })), houseLevel: this.houseLevel,
    };
  }
  load(s: SaveData) {
    this.money = s.money; this.prog.level = s.level; this.prog.xp = s.xp; this.inv.load(s.inventory); this.farming.load(s.plots);
    this.time.day = s.time.day; this.time.minutes = s.time.minutes; this.removed = new Set(s.removed);
    this.land.owned = new Set(s.expansions); this.toolLevels = { ...this.toolLevels, ...s.toolLevels };
    this.buildings = s.buildings.map((b) => ({ ...b })); this.questIndex = s.questIndex; this.animals = (s.animals ?? []).map((a) => ({ ...a })); this.houseLevel = Math.max(1, Math.min(4, s.houseLevel ?? 1));
  }
}
export { BUILDINGS, ANIMALS };
