/**
 * Progressão visual da casa. O nível 1 é gratuito e já pertence ao jogador.
 * Os custos podem ser ajustados aqui sem alterar a lógica do jogo.
 */
export interface HouseUpgrade {
  level: number;
  name: string;
  description: string;
  price: number;
  sprite: string;
}

export const HOUSE_UPGRADES: HouseUpgrade[] = [
  { level: 1, name: 'Casa Azul', description: 'Sua primeira casa. Simples, acolhedora e pronta para começar.', price: 0, sprite: 'house_level_1' },
  { level: 2, name: 'Casa Vermelha', description: 'Uma casa maior, com telhado novo e mais espaço.', price: 1500, sprite: 'house_level_2' },
  { level: 3, name: 'Casa Verde', description: 'Uma residência ampla com varanda e acabamento melhorado.', price: 5000, sprite: 'house_level_3' },
  { level: 4, name: 'Casa de Pedra', description: 'A evolução máxima: uma grande casa de pedra e madeira.', price: 15000, sprite: 'house_level_4' },
];

export const getHouseUpgrade = (level: number) => HOUSE_UPGRADES.find((h) => h.level === level)!;
