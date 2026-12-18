import Phaser from 'phaser';

/** IDs lógicos do jogo associados aos personagens do pacote Farm & Ranch Life. */
export const NPC_IDS = ['bento', 'rita', 'zeca'] as const;
export const NPC_FEET = 1;
export const NPC_SCALE = 2;

const WALK_ROWS = { down: 0, up: 1, side: 2 };
const NPC_SHEETS: Record<(typeof NPC_IDS)[number], string> = {
  bento: 'farm_npc_bento', // seed seller
  rita: 'farm_npc_rita',   // rancher
  zeca: 'farm_npc_zeca',   // grandpa farmer
};

export function createNpcAnims(scene: Phaser.Scene) {
  for (const id of NPC_IDS) {
    const sheet = NPC_SHEETS[id];
    // Folha 6x4: quatro quadros de caminhada e dois de idle em cada direção.
    scene.anims.create({
      key: `${id}_idle`,
      frames: [4, 5].map((frame) => ({ key: sheet, frame })),
      frameRate: 2,
      repeat: -1,
    });
    for (const [name, row] of Object.entries(WALK_ROWS)) {
      scene.anims.create({
        key: `${id}_walk_${name}`,
        frames: [0, 1, 2, 3].map((i) => ({ key: sheet, frame: row * 6 + i })),
        frameRate: 7,
        repeat: -1,
      });
    }
  }
}
