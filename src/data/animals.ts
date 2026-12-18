export type AnimalType = 'chick' | 'chicken' | 'cow';
export interface AnimalDef {
  id: AnimalType; name: string; icon: string; desc: string; price: number; minLevel: number;
  /** Produto diário (id de material). */
  product?: 'egg' | 'milk';
  /** Dias até crescer e virar outro animal. */
  growDays?: number; growsInto?: AnimalType;
}
export const ANIMALS: AnimalDef[] = [
  { id: 'chick',   name: 'Pintinho', icon: '🐤', desc: 'Vira galinha após 3 dias', price: 80,   minLevel: 2, growDays: 3, growsInto: 'chicken' },
  { id: 'chicken', name: 'Galinha',  icon: '🐔', desc: 'Põe 1 ovo por dia',         price: 200,  minLevel: 2, product: 'egg' },
  { id: 'cow',     name: 'Vaca',     icon: '🐄', desc: 'Dá 1 leite por dia',        price: 1200, minLevel: 5, product: 'milk' },
];
export const getAnimal = (id: string) => ANIMALS.find((a) => a.id === id)!;
/** Capacidade: base + bônus por terreno comprado. */
export const ANIMAL_CAPACITY = { base: 3, perExpansion: 3 };
