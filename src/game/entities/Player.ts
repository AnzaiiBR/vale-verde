import Phaser from 'phaser';
import { CONFIG } from '../config';

export type Dir = 'down' | 'left' | 'right' | 'up';
export const DIR_VEC: Record<Dir, [number, number]> = { down: [0, 1], left: [-1, 0], right: [1, 0], up: [0, -1] };

// Farm & Ranch Life: 6 colunas x 4 linhas, frames 16x32.
// Cada linha: 4 passos de caminhada + 2 frames de idle.
const ROW: Record<Dir, number> = { down: 0, up: 1, right: 2, left: 3 };
const ACTIONS = ['hoe', 'water', 'chop', 'mine', 'harvest', 'plant_seeds'] as const;
type Action = typeof ACTIONS[number];

export class Player extends Phaser.Physics.Arcade.Sprite {
  facing: Dir = 'down';
  acting = false;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'player_farm', 0);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setOrigin(0.5, 1).setScale(2);
    // Corpo de colisão compacto alinhado aos pés do sprite 16x32 ampliado 2x.
    this.setSize(8, 5).setOffset(4, 26).setCollideWorldBounds(true);
    this.anims.play('idle_down');
  }

  static createAnims(scene: Phaser.Scene) {
    (Object.keys(ROW) as Dir[]).forEach((dir) => {
      const row = ROW[dir] * 6;
      scene.anims.create({
        key: `idle_${dir}`,
        frames: [row + 4, row + 5].map((frame) => ({ key: 'player_farm', frame })),
        frameRate: 2,
        repeat: -1,
      });
      scene.anims.create({
        key: `walk_${dir}`,
        frames: [0, 1, 2, 3].map((i) => ({ key: 'player_farm', frame: row + i })),
        frameRate: 8,
        repeat: -1,
      });
    });

    // Cada ação é uma spritesheet própria, com 4 linhas (baixo, cima, direita, esquerda).
    const actionRow: Record<Dir, number> = { down: 0, up: 1, right: 2, left: 3 };
    ACTIONS.forEach((action: Action) => {
      (Object.keys(actionRow) as Dir[]).forEach((dir) => {
        const start = actionRow[dir] * 4;
        scene.anims.create({
          key: `action_${action}_${dir}`,
          frames: Array.from({ length: 4 }, (_, i) => ({ key: `player_action_${action}`, frame: start + i })),
          frameRate: 10,
          repeat: 0,
        });
      });
    });
  }

  /** Tile alvo à frente do personagem. */
  targetTile(): { tx: number; ty: number } {
    const b = this.body as Phaser.Physics.Arcade.Body;
    const [dx, dy] = DIR_VEC[this.facing];
    return {
      tx: Math.floor((b.center.x + dx * 24) / CONFIG.tile),
      ty: Math.floor((b.center.y + dy * 24) / CONFIG.tile),
    };
  }

  /** Toca a animação específica da ferramenta/ação e volta ao personagem base. */
  playAction(tool: string) {
    if (this.acting) return;
    const action: Action | undefined =
      tool === 'can' ? 'water' :
      tool === 'axe' ? 'chop' :
      tool === 'pickaxe' ? 'mine' :
      (ACTIONS as readonly string[]).includes(tool) ? tool as Action : undefined;

    if (!action) return;
    this.acting = true;
    this.setVelocity(0, 0);
    this.anims.play(`action_${action}_${this.facing}`, true);

    let finished = false;
    const end = () => {
      if (finished) return;
      finished = true;
      this.acting = false;
      this.setFlipX(false);
      this.anims.play(`idle_${this.facing}`, true);
    };
    this.once(Phaser.Animations.Events.ANIMATION_COMPLETE, end);
    this.scene.time.delayedCall(650, end);
  }

  drive(ix: number, iy: number) {
    if (this.acting) {
      this.setVelocity(0, 0);
      return;
    }
    const len = Math.hypot(ix, iy);
    if (len === 0) {
      this.setVelocity(0, 0);
      this.anims.play(`idle_${this.facing}`, true);
      return;
    }
    this.setVelocity((ix / len) * CONFIG.playerSpeed, (iy / len) * CONFIG.playerSpeed);
    if (Math.abs(ix) >= Math.abs(iy)) this.facing = ix < 0 ? 'left' : 'right';
    else this.facing = iy < 0 ? 'up' : 'down';
    this.anims.play(`walk_${this.facing}`, true);
  }
}
