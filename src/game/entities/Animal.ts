import Phaser from 'phaser';
import type { Dir } from './Player';
import type { AnimalType } from '../../data/animals';

/**
 * Farm & Ranch Life: spritesheets 4x12.
 * Linhas 0-3: walk down/up/right/left; 4-6: idle down/right/left.
 */
const WALK_ROW: Record<Dir, number> = { down: 0, up: 1, right: 2, left: 3 };
const IDLE_ROW: Partial<Record<Dir, number>> = { down: 4, right: 5, left: 6 };
const FRAMES_PER_DIR: Record<AnimalType, number> = { chicken: 4, chick: 4, cow: 4 };
const textureKey = (type: AnimalType) => `farm_${type}`;

export const animalIdleFrame = (type: AnimalType, dir: Dir) => {
  const row = IDLE_ROW[dir] ?? WALK_ROW[dir];
  return row * 4;
};

export function createAnimalAnims(scene: Phaser.Scene) {
  (['chicken', 'chick', 'cow'] as AnimalType[]).forEach((type) => {
    (['down', 'up', 'right', 'left'] as Dir[]).forEach((dir) => {
      const row = WALK_ROW[dir] * 4;
      scene.anims.create({
        key: `farm_${type}_${dir}`,
        frames: Array.from({ length: FRAMES_PER_DIR[type] }, (_, i) => ({ key: textureKey(type), frame: row + i })),
        frameRate: type === 'cow' ? 6 : 7,
        repeat: -1,
      });
    });
  });
}
