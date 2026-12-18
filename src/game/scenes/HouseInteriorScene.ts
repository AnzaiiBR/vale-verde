import Phaser from 'phaser';
import { Player } from '../entities/Player';
import { CONFIG } from '../config';
import { settings } from '../settings';

type InteriorData = { houseLevel: number; state: any };
type Interactable = { x: number; y: number; label: string; action: string };

/**
 * Cena interna da casa. O GameScene fica pausado, preservando o estado e
 * todas as entidades do mapa externo. A saída devolve o jogador à porta.
 */
export class HouseInteriorScene extends Phaser.Scene {
  private player!: Player;
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private colliders!: Phaser.Physics.Arcade.StaticGroup;
  private furnitureColliders!: Phaser.Physics.Arcade.StaticGroup;
  private furnitureObjects: Phaser.GameObjects.GameObject[] = [];
  private hint!: Phaser.GameObjects.Text;
  private houseLevel = 1;
  private stateRef: any;
  private exitBusy = false;
  private onLevelUpdated = (level: number) => this.setHouseLevel(level);

  constructor() { super('HouseInterior'); }

  create(data: InteriorData) {
    this.houseLevel = Math.max(1, Math.min(4, data?.houseLevel ?? 1));
    this.stateRef = data?.state;
    this.exitBusy = false;

    const bg = this.add.image(0, 0, `house_interior_${this.houseLevel}`).setOrigin(0);
    bg.setDepth(0);
    // Paredes com abertura inferior para a porta. O corpo do jogador
    // permanece dentro da sala e não atravessa a moldura.
    this.physics.world.setBounds(20, 88, 440, 212);
    this.colliders = this.physics.add.staticGroup();
    this.addCollider(240, 88, 440, 18);       // parede superior
    this.addCollider(20, 194, 18, 212);       // parede esquerda
    this.addCollider(460, 194, 18, 212);      // parede direita
    this.addCollider(110, 300, 180, 18);      // parede inferior esquerda
    this.addCollider(370, 300, 180, 18);      // parede inferior direita

    this.furnitureColliders = this.physics.add.staticGroup();
    this.buildFurniture();

    this.player = new Player(this, 240, 270);
    this.player.setDepth(this.player.y + 1);
    this.physics.add.collider(this.player, this.colliders);
    this.physics.add.collider(this.player, this.furnitureColliders);

    // Fundo preto em toda a área visível. Sem limites de câmera: como o
    // interior é menor que a tela, os limites antigos prendiam a câmera no
    // canto superior esquerdo em monitores grandes.
    this.cameras.main.setBackgroundColor('#000000');
    this.layoutInterior();
    this.scale.on('resize', this.layoutInterior, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.layoutInterior, this));
    this.cameras.main.fadeIn(350);

    this.keys = this.input.keyboard!.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,E') as Record<string, Phaser.Input.Keyboard.Key>;
    this.hint = this.add.text(this.scale.width / 2, this.scale.height - 22, 'E — Sair pela porta', {
      fontFamily: 'monospace', fontSize: '14px', color: '#fff4d6',
      backgroundColor: '#39261ddd', padding: { x: 10, y: 7 },
    }).setOrigin(0.5, 1).setScrollFactor(0).setDepth(10000);

    this.events.on('house-level-updated', this.onLevelUpdated);
    this.events.once('shutdown', () => this.events.off('house-level-updated', this.onLevelUpdated));
  }

  /**
   * Mantém o interior inteiro centralizado e dimensionado para a janela.
   * O pequeno espaço restante ao redor fica preto, como se a câmera
   * mostrasse somente o interior da casa.
   */
  private layoutInterior = () => {
    if (!this.cameras?.main) return;
    const width = this.scale.width;
    const height = this.scale.height;
    const zoom = Math.min((width - 64) / 480, (height - 96) / 320);
    this.cameras.main.setZoom(Math.max(0.8, zoom));
    this.cameras.main.centerOn(240, 160);
    if (this.hint) this.hint.setPosition(width / 2, height - 22);
  };

  private setHouseLevel(level: number) {
    this.houseLevel = Math.max(1, Math.min(4, level));
    const bg = this.children.list.find((o) => o instanceof Phaser.GameObjects.Image && o.texture.key.startsWith('house_interior_')) as Phaser.GameObjects.Image | undefined;
    bg?.setTexture(`house_interior_${this.houseLevel}`);
    this.buildFurniture();
  }

  private addCollider(x: number, y: number, w: number, h: number) {
    const c = this.colliders.create(x, y, 'px') as Phaser.Physics.Arcade.Image;
    c.setVisible(false).setDisplaySize(w, h).refreshBody();
  }

  private addFurniture(key: string, x: number, y: number, width?: number, height?: number) {
    const obj = this.add.image(x, y, key).setOrigin(0, 0).setScale(2);
    if (width && height) obj.setDisplaySize(width, height);
    const frameHeight = obj.displayHeight;
    obj.setDepth(y + frameHeight);
    this.furnitureObjects.push(obj);
    return obj;
  }

  private addFurnitureCollider(x: number, y: number, w: number, h: number) {
    const c = this.furnitureColliders.create(x, y, 'px') as Phaser.Physics.Arcade.Image;
    c.setVisible(false).setDisplaySize(w, h).refreshBody();
  }

  private buildFurniture() {
    this.furnitureObjects.forEach((o) => o.destroy());
    this.furnitureObjects = [];
    this.furnitureColliders.clear(true, true);

    // Tapete, cama, armário e sala: todos usam os sprites originais do Cozy Interiors.
    const rug = this.addFurniture('cozy_rug', 100, 218);
    rug.setDepth(1); // Tapete fica no chão, atrás de todos os móveis.
    this.addFurniture('cozy_wardrobe', 28, 22);
    this.addFurniture('cozy_window', 116, 26);
    this.addFurniture('cozy_painting', 270, 25);
    this.addFurniture('cozy_bookshelf', 412, 20);
    this.addFurniture('cozy_bed', 350, 112);
    this.addFurniture('cozy_sofa', 34, 210);
    this.addFurniture('cozy_table', 202, 183);
    this.addFurniture('cozy_chair', 166, 185);
    this.addFurniture('cozy_chest', 374, 218);
    this.addFurniture('cozy_plant', 100, 128);
    this.addFurniture('cozy_clock', 354, 30);
    const door = this.addFurniture('cozy_door', 224, 242);
    door.setDepth(250);

    const fireplace = this.add.sprite(158, 28, 'cozy_fireplace', 0).setOrigin(0, 0).setScale(2).setDepth(130);
    this.furnitureObjects.push(fireplace);
    if (!this.anims.exists('cozy_fire_anim')) {
      this.anims.create({ key: 'cozy_fire_anim', frames: this.anims.generateFrameNumbers('cozy_fireplace', { start: 0, end: 5 }), frameRate: 6, repeat: -1 });
    }
    fireplace.play('cozy_fire_anim');

    const lantern = this.add.sprite(320, 32, 'cozy_lantern', 0).setOrigin(0, 0).setScale(2).setDepth(110);
    this.furnitureObjects.push(lantern);
    if (!this.anims.exists('cozy_lantern_anim')) {
      this.anims.create({ key: 'cozy_lantern_anim', frames: this.anims.generateFrameNumbers('cozy_lantern', { start: 0, end: 3 }), frameRate: 3, repeat: -1 });
    }
    lantern.play('cozy_lantern_anim');

    // Colisões ajustadas às áreas sólidas dos móveis (não bloqueiam os corredores).
    this.addFurnitureCollider(60, 76, 54, 22);    // armário
    this.addFurnitureCollider(206, 112, 88, 20);  // lareira
    this.addFurnitureCollider(444, 92, 56, 30);   // estante
    this.addFurnitureCollider(382, 164, 58, 24);  // cama
    this.addFurnitureCollider(66, 252, 56, 22);   // sofá
    this.addFurnitureCollider(250, 226, 88, 20);  // mesa
    this.addFurnitureCollider(180, 210, 24, 18);  // cadeira
    this.addFurnitureCollider(390, 242, 26, 18);  // baú

    // A partir do nível 2, a casa ganha mais personalidade e móveis extras.
    if (this.houseLevel >= 2) {
      const stove = this.add.sprite(28, 122, 'cozy_stove', 0).setOrigin(0, 0).setScale(2).setDepth(190);
      this.furnitureObjects.push(stove);
      if (!this.anims.exists('cozy_stove_anim')) {
        this.anims.create({ key: 'cozy_stove_anim', frames: this.anims.generateFrameNumbers('cozy_stove', { start: 0, end: 3 }), frameRate: 4, repeat: -1 });
      }
      stove.play('cozy_stove_anim');
      this.addFurnitureCollider(60, 176, 54, 18);
    }
    if (this.houseLevel >= 3) {
      this.addFurniture('cozy_plant', 300, 210);
    }
    if (this.houseLevel >= 4) {
      this.addFurniture('cozy_chair', 310, 225);
      this.addFurnitureCollider(326, 252, 24, 18);
    }
  }

  private nearest(): Interactable | null {
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    const options: Interactable[] = [
      { x: 240, y: 292, label: 'E — Sair para a fazenda', action: 'exit' },
      { x: 382, y: 190, label: 'E — Dormir / melhorias da casa', action: 'bed' },
      { x: 390, y: 258, label: 'E — Abrir baú / inventário', action: 'chest' },
    ];
    let best: Interactable | null = null, distance = 58;
    for (const item of options) {
      const d = Math.hypot(body.center.x - item.x, body.center.y - item.y);
      if (d < distance) { distance = d; best = item; }
    }
    return best;
  }

  private interact() {
    const item = this.nearest();
    if (!item) return;
    const game = this.scene.get('Game');
    if (item.action === 'exit') {
      if (this.exitBusy) return;
      this.exitBusy = true;
      this.cameras.main.fadeOut(300);
      this.cameras.main.once('camerafadeoutcomplete', () => game.events.emit('house:exit'));
    } else if (item.action === 'bed') {
      this.scene.pause();
      game.events.emit('house:bed');
    } else if (item.action === 'chest') {
      this.scene.pause();
      game.events.emit('house:chest');
    }
  }

  update(_time: number, dt: number) {
    if (!this.player || this.exitBusy) return;
    const k = this.keys;
    const ix = (k.D.isDown || k.RIGHT.isDown ? 1 : 0) - (k.A.isDown || k.LEFT.isDown ? 1 : 0);
    const iy = (k.S.isDown || k.DOWN.isDown ? 1 : 0) - (k.W.isDown || k.UP.isDown ? 1 : 0);
    this.player.drive(ix, iy);
    this.player.setDepth(this.player.y + 1);
    if (Phaser.Input.Keyboard.JustDown(k.E)) this.interact();

    const nearest = this.nearest();
    this.hint.setText(nearest?.label ?? 'WASD / Setas — Andar');
    this.hint.setVisible(true);

    // O relógio continua avançando enquanto o jogador está dentro de casa.
    if (this.stateRef?.time?.tick?.(dt, settings.timeSpeed)) {
      this.scene.get('Game').events.emit('house:bed');
    }
  }
}
