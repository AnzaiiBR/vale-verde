import Phaser from 'phaser';
import { CONFIG } from '../config';
import { Player, DIR_VEC, type Dir } from '../entities/Player';
import { FarmingSystem } from '../farming/FarmingSystem';
import { GameState } from '../GameState';
import { generateObstacles, isPond, isPondArea, isPath, type ObstacleDef } from '../world/WorldGen';
import { EXPANSIONS } from '../../data/expansions';
import { NPCS } from '../../data/npcs';
import { getSeed } from '../../data/seeds/seeds';
import { getBuilding } from '../../data/buildings/buildings';
import { itemInfo } from '../../data/items/items';
import { LINE_LENGTH } from '../../data/shop';
import { getAnimal } from '../../data/animals';
import { NPC_FEET, NPC_SCALE } from '../entities/Npc';
import { animalIdleFrame } from '../entities/Animal';
import { DECOR_CELLS } from './BootScene';
import { Hud } from '../../ui/Hud';
import { Modal } from '../../ui/components/Modal';
import type { ScreenCtx } from '../../ui/screens/context';
import { openShop } from '../../ui/screens/ShopScreen';
import { openExpansions } from '../../ui/screens/ExpansionScreen';
import { openInventory } from '../../ui/screens/InventoryScreen';
import { openSettings } from '../../ui/screens/SettingsScreen';
import { openCredits } from '../../ui/screens/CreditsScreen';
import { openQuest } from '../../ui/screens/QuestScreen';
import { openHouseScreen } from '../../ui/screens/HouseScreen';
import { settings } from '../settings';
import { playSfx } from '../audio/Sfx';
import { saveRepository } from '../../storage';
import { normalizeSave } from '../../storage/saveFormat';
import type { SaveData } from '../../storage/repositories/SaveRepository';

const T = CONFIG.tile;
interface Obs { def: ObstacleDef; sprite: Phaser.GameObjects.Image; collider: Phaser.GameObjects.Image; hp: number; }
interface PlotView { soil: Phaser.GameObjects.Image; crop?: Phaser.GameObjects.Image; }
interface Inter { x: number; y: number; label: string; run(): void; }
type Img = Phaser.GameObjects.Image;

export class GameScene extends Phaser.Scene {
  private state = new GameState();
  private player!: Player;
  private colliders!: Phaser.Physics.Arcade.StaticGroup;
  private obstacles = new Map<string, Obs>();
  private obsByTile = new Map<string, Obs>();
  private plotViews = new Map<string, PlotView>();
  private buildingViews = new Map<string, Img>();
  private houseView!: Img;
  private fenceObjs: { img: Img; col: Img }[] = [];
  private signObjs: { img: Img; col: Img }[] = [];
  private npcSprites = new Map<string, Phaser.GameObjects.Sprite>();
  private animalViews = new Map<number, { sprite: Phaser.GameObjects.Sprite; type: string; dir: Dir }>();
  private hud!: Hud;
  private modal!: Modal;
  private ctx!: ScreenCtx;
  private cursor!: Phaser.GameObjects.Rectangle;
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private paused = false;
  private sleeping = false;
  private devMenu?: Phaser.GameObjects.Container;
  private devMenuOpen = false;
  private devTimePaused = false;
  private devMoneyText?: Phaser.GameObjects.Text;
  private devXpText?: Phaser.GameObjects.Text;
  private devTimeText?: Phaser.GameObjects.Text;
  private devTimeButton?: Phaser.GameObjects.Text;
  private lastHud = 0;
  // Porta central da casa. O corredor leste (x=17..18) permanece livre
  // para ligar a praça à entrada da fazenda.
  private doorTile = { tx: CONFIG.house.x + 3, ty: CONFIG.house.y + 5 };
  // Baú de vendas deslocado para fora do corredor de entrada.
  private binTile = { tx: 21, ty: 14 };
  private onKey = (e: KeyboardEvent) => this.handleKey(e);

  constructor() { super('Game'); }

  create() {
    this.state = new GameState(); this.obstacles.clear(); this.obsByTile.clear(); this.plotViews.clear(); this.buildingViews.clear();
    this.fenceObjs = []; this.signObjs = []; this.npcSprites.clear(); this.animalViews.clear(); this.paused = false; this.sleeping = false; this.devMenuOpen = false; this.devTimePaused = false; this.devMenu?.destroy(); this.devMenu = undefined;
    const save = this.registry.get('save') as SaveData | null;
    if (save) this.state.load(save);

    this.physics.world.setBounds(0, 0, CONFIG.mapW * T, CONFIG.mapH * T);
    this.colliders = this.physics.add.staticGroup();
    this.buildGround(); this.buildObstacles(); this.buildDecor(); this.buildHouse(); this.buildTown(); this.rebuildFence(); this.rebuildSigns();

    const sx = save ? save.player.x : (this.doorTile.tx + 0.5) * T;
    const sy = save ? save.player.y : (this.doorTile.ty + 1.5) * T;
    this.player = new Player(this, sx, sy); if (save) this.player.facing = save.player.facing as Dir;
    this.physics.add.collider(this.player, this.colliders);

    this.cursor = this.add.rectangle(0, 0, T, T).setStrokeStyle(2, 0xffee58).setFillStyle(0xffee58, 0.12).setOrigin(0).setDepth(100000);
    this.cameras.main.setBounds(0, 0, CONFIG.mapW * T, CONFIG.mapH * T).startFollow(this.player, true, 0.15, 0.15).setRoundPixels(true);
    this.applyZoom(); this.scale.on('resize', () => this.applyZoom());

    this.keys = this.input.keyboard!.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,SPACE,J,E') as Record<string, Phaser.Input.Keyboard.Key>;
    document.addEventListener('keydown', this.onKey);
    this.events.once('shutdown', () => document.removeEventListener('keydown', this.onKey));
    // Captura cliques em coordenadas da tela; não depende do hit-test dos filhos do Container.
    this.input.on('pointerdown', this.handleDevMenuPointer, this);
    this.events.once('shutdown', () => this.input.off('pointerdown', this.handleDevMenuPointer, this));

    const root = document.getElementById('ui')!;
    this.hud = new Hud(root, {
      onSelect: (i) => { this.state.inv.selected = i; this.refreshHotbar(); },
      onSave: () => this.saveGame(true),
      onResume: () => this.setPaused(false),
      onReset: async () => { await saveRepository.clear(); location.reload(); },
      onInventory: () => this.toggleInventory(),
      onSettings: () => { this.setPaused(false); openSettings(this.ctx, () => this.onSettingsChanged()); },
      onExport: () => this.exportSave(),
      onImport: (f) => this.importSave(f),
      onCredits: () => { this.setPaused(false); openCredits(this.ctx); },
    });
    this.modal = new Modal(root);
    this.ctx = { state: this.state, modal: this.modal, toast: (m) => this.hud.toast(m), changed: () => { this.refreshAll(); this.syncAnimals(); }, sfx: (n) => playSfx(n) };
    this.events.off('house:exit', this.exitHouse, this);
    this.events.off('house:bed', this.openHouseBed, this);
    this.events.off('house:chest', this.openHouseChest, this);
    this.events.on('house:exit', this.exitHouse, this);
    this.events.on('house:bed', this.openHouseBed, this);
    this.events.on('house:chest', this.openHouseChest, this);
    this.onSettingsChanged();

    this.state.farming.plots.forEach((p) => this.syncPlot(p.tx, p.ty));
    this.state.buildings.forEach((b) => this.syncBuilding(b.tx, b.ty, b.id));
    this.syncAnimals(); this.refreshAll(); this.refreshClock();
    this.time.addEvent({ delay: 3000, loop: true, callback: () => this.wanderAnimals() });
    this.time.addEvent({ delay: 20000, loop: true, callback: () => this.spawnPondFish() });
    this.time.addEvent({ delay: CONFIG.autosaveSeconds * 1000, loop: true, callback: () => this.saveGame(false) });
    this.cameras.main.fadeIn(400);
    this.hud.toast(save ? 'Jogo carregado — bem-vindo de volta!' : 'Bem-vindo ao Vale Verde! Use a enxada (1) para preparar a terra.');
  }

  // ---------------------------------------------------------------- mundo
  private buildGround() {
    // Primeiro desenha o terreno normal. O lago é uma composição pixel art
    // própria do FarmRanchLife, posicionada por cima do gramado.
    for (let ty = 0; ty < CONFIG.mapH; ty++) for (let tx = 0; tx < CONFIG.mapW; tx++) {
      const pathVariant = (tx + ty) % 2 === 0 ? 'farm_path_a' : 'farm_path_b';
      const key = isPath(tx, ty) ? pathVariant : ((tx * 7 + ty * 13) % 5 === 0 ? 'grass2' : 'grass1');
      this.add.image(tx * T, ty * T, key).setOrigin(0).setDepth(0);
    }

    const p = CONFIG.pond;
    const pondWater = this.add.sprite(p.x0 * T, p.y0 * T, 'pond_scene', 0)
      .setOrigin(0).setScale(2).setDepth(2);
    pondWater.play('pond_water_anim');

    // Colisão por tile, seguindo a forma oval/irregular da água. A margem
    // e o píer de madeira ficam livres para caminhar.
    for (let ty = p.y0; ty <= p.y1; ty++) {
      for (let tx = p.x0; tx <= p.x1; tx++) {
        if (isPond(tx, ty)) this.addCollider(tx * T + T / 2, ty * T + T / 2, T, T);
      }
    }
  }

  private spawnPondFish() {
    const p = CONFIG.pond;
    const candidates: { tx: number; ty: number }[] = [];
    for (let ty = p.y0; ty <= p.y1; ty++) for (let tx = p.x0; tx <= p.x1; tx++) {
      if (isPond(tx, ty)) candidates.push({ tx, ty });
    }
    if (!candidates.length || !this.textures.exists('pond_fish_jump')) return;
    const spot = candidates[Math.floor(Math.random() * candidates.length)];
    const fish = this.add.sprite((spot.tx + 0.5) * T, (spot.ty + 0.5) * T, 'pond_fish_jump')
      .setScale(2).setDepth((spot.ty + 0.8) * T);
    fish.play('pond_fish_jump_anim');
    fish.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => fish.destroy());
  }
  private addCollider(cx: number, cy: number, w: number, h: number): Img {
    const c = this.colliders.create(cx, cy, 'px') as Phaser.Physics.Arcade.Image;
    c.setVisible(false).setDisplaySize(w, h).refreshBody(); return c as unknown as Img;
  }
  private buildObstacles() {
    for (const def of generateObstacles()) {
      if (this.state.removed.has(def.id)) continue;
      const cx = def.tx * T + T / 2;
      const sprite = def.kind === 'tree'
        ? this.add.image(cx, (def.ty + 1) * T, (def.tx * 31 + def.ty * 17) % 5 === 0 ? 'farm_tree_big' : 'farm_tree').setOrigin(0.5, 1).setDepth((def.ty + 1) * T)
        : this.add.image(def.tx * T, def.ty * T, 'rock').setOrigin(0).setDepth(def.ty * T + 20);
      const collider = this.addCollider(cx, def.ty * T + T / 2, T, T);
      const o: Obs = { def, sprite, collider, hp: 3 };
      this.obstacles.set(def.id, o); this.obsByTile.set(FarmingSystem.key(def.tx, def.ty), o);
    }
  }
  /** Flores, cogumelos e tufos espalhados pela grama (só visual). */
  private buildDecor() {
    let seed = 777; const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let ty = 2; ty < CONFIG.mapH - 2; ty++) for (let tx = 2; tx < CONFIG.mapW - 2; tx++) {
      if (r() > 0.05 || isPondArea(tx, ty) || isPath(tx, ty) || this.obsByTile.has(FarmingSystem.key(tx, ty))) continue;
      if (tx >= CONFIG.house.x - 1 && tx <= CONFIG.house.x + 7 && ty >= CONFIG.house.y && ty <= CONFIG.house.y + 7) continue;
      if (tx >= 17 && tx <= 18 && ty >= 8 && ty <= 17) continue;
      this.add.image(tx * T, ty * T, 'decor_' + Math.floor(r() * DECOR_CELLS.length)).setOrigin(0).setDepth(0.5);
    }
  }
  /** Cerca ao redor das terras compradas (refeita a cada compra). */
  private rebuildFence() {
    this.fenceObjs.forEach((f) => { f.img.destroy(); f.col.destroy(); }); this.fenceObjs = [];
    const ring = this.state.land.ring().filter(({ tx, ty }) => !this.obsByTile.has(FarmingSystem.key(tx, ty)));
    const fenceSet = new Set(ring.map(({ tx, ty }) => FarmingSystem.key(tx, ty)));
    for (const { tx, ty } of ring) {
      // Índice 4-bit do pacote: N*8 + E*4 + S*2 + W.
      const has = (x: number, y: number) => fenceSet.has(FarmingSystem.key(x, y));
      const frame = (has(tx, ty - 1) ? 8 : 0) + (has(tx + 1, ty) ? 4 : 0) +
        (has(tx, ty + 1) ? 2 : 0) + (has(tx - 1, ty) ? 1 : 0);
      const img = this.add.image(tx * T, ty * T, 'farm_fence', frame).setOrigin(0).setScale(2).setDepth(ty * T + 16);
      this.fenceObjs.push({ img, col: this.addCollider(tx * T + T / 2, ty * T + T / 2, T, T) });
    }
  }
  private rebuildSigns() {
    this.signObjs.forEach((f) => { f.img.destroy(); f.col.destroy(); }); this.signObjs = [];
    for (const e of EXPANSIONS) {
      if (this.state.land.has(e.id)) continue;
      const { tx, ty } = e.sign;
      this.signObjs.push({ img: this.add.image(tx * T, ty * T, 'sign').setOrigin(0).setDepth(ty * T + 20), col: this.addCollider(tx * T + T / 2, ty * T + T / 2, T, T) });
    }
  }
  private placeBuildingSprite(key: string, tx: number, ty: number, widthTiles = 3, heightTiles = 3, doorX = 1, doorY = heightTiles - 1) {
    this.add.image(tx * T, ty * T, key, 0).setOrigin(0).setScale(2).setDepth((ty + heightTiles) * T - 4);
    for (let dy = 0; dy < heightTiles; dy++) for (let dx = 0; dx < widthTiles; dx++) {
      if (dx === doorX && (dy === doorY || dy === doorY + 1)) continue;
      this.addCollider((tx + dx) * T + T / 2, (ty + dy) * T + T / 2, T, T);
    }
  }
  private buildHouse() {
    const h = CONFIG.house;
    this.syncHouseSprite();

    // Paredes e laterais da casa. Mantemos livre o tile da porta para o jogador
    // conseguir chegar à entrada e interagir com a casa.
    for (let ty = h.y + 3; ty <= h.y + 5; ty++) {
      for (let tx = h.x - 1; tx <= h.x + 6; tx++) {
        // Abertura mais larga que um tile para a entrada e escadaria.
        if (ty >= this.doorTile.ty && Math.abs(tx - this.doorTile.tx) <= 1) continue;
        this.addCollider(tx * T + T / 2, ty * T + T / 2, T, T);
      }
    }

    // O baú fica a leste da trilha, nunca sobre a passagem x=17..18.
    this.add.image(this.binTile.tx * T, this.binTile.ty * T, 'farm_bin', 0)
      .setOrigin(0).setScale(2).setDepth((this.binTile.ty + 1.5) * T);
    this.addCollider(this.binTile.tx * T + T, this.binTile.ty * T + T * 0.75, T * 2, T * 1.5);
  }

  /** Atualiza somente o sprite da casa, sem recriar o mundo ou mexer nas mecânicas. */
  private syncHouseSprite() {
    const h = CONFIG.house;
    const key = `house_level_${this.state.houseLevel}`;
    const source = this.textures.get(key).getSourceImage() as HTMLImageElement;
    const displayHeight = T * 7;
    const displayWidth = displayHeight * (source.width / source.height);
    if (this.houseView?.active) {
      this.houseView.setTexture(key).setDisplaySize(displayWidth, displayHeight);
    } else {
      this.houseView = this.add.image((h.x + 3) * T, (h.y + 7) * T, key)
        .setOrigin(0.5, 1)
        .setDisplaySize(displayWidth, displayHeight);
    }
    this.houseView.setPosition((h.x + 3) * T, (h.y + 7) * T)
      .setDepth((h.y + 6) * T + 8);
  }
  private buildTown() {
    this.placeBuildingSprite('farm_market', 22, 5, 3, 3, 1, 2);
    this.placeBuildingSprite('farm_coop', 17, 5, 3, 3, 1, 2);
    this.placeBuildingSprite('farm_shed', 28, 5, 3, 3, 1, 2);
    for (const n of NPCS) {
      const s = this.add.sprite((n.tx + 0.5) * T, (n.ty + 1) * T, `farm_npc_${n.id}`, 4).setOrigin(0.5, NPC_FEET).setScale(NPC_SCALE).setDepth((n.ty + 1) * T);
      s.play(`${n.id}_idle`); this.npcSprites.set(n.id, s);
      if (n.id !== 'zeca') this.addCollider((n.tx + 0.5) * T, (n.ty + 0.5) * T, T * 0.6, T * 0.6);
    }
    const z = this.npcSprites.get('zeca')!;
    this.time.addEvent({ delay: 3500, loop: true, callback: () => {
      const tx = Phaser.Math.Between(19, 34), ty = Phaser.Math.Between(9, 12);
      const nx = (tx + 0.5) * T, ny = (ty + 1) * T, dx = nx - z.x, dy = ny - z.y;
      const side = Math.abs(dx) > Math.abs(dy);
      z.setFlipX(side && dx < 0).play(`zeca_walk_${side ? 'side' : dy < 0 ? 'up' : 'down'}`);
      this.tweens.add({ targets: z, x: nx, y: ny, duration: Math.max(600, Math.hypot(dx, dy) * 22), ease: 'Linear',
        onUpdate: () => z.setDepth(z.y), onComplete: () => { z.setFlipX(false).play('zeca_idle'); } });
    } });
  }

  // ---------------------------------------------------------------- loop
  private get blocked() { return this.paused || this.sleeping || this.modal.isOpen; }
  update(_t: number, dt: number) {
    if (this.blocked) { this.player.setVelocity(0, 0); return; }
    const k = this.keys;
    if (this.devMenuOpen) {
      this.player.setVelocity(0, 0);
    } else {
      const ix = (k.D.isDown || k.RIGHT.isDown ? 1 : 0) - (k.A.isDown || k.LEFT.isDown ? 1 : 0);
      const iy = (k.S.isDown || k.DOWN.isDown ? 1 : 0) - (k.W.isDown || k.UP.isDown ? 1 : 0);
      this.player.drive(ix, iy); this.player.setDepth(this.player.y);
      if (Phaser.Input.Keyboard.JustDown(k.SPACE) || Phaser.Input.Keyboard.JustDown(k.J)) this.useTool();
      if (Phaser.Input.Keyboard.JustDown(k.E)) this.nearestInteractable()?.run();
    }

    const { tx, ty } = this.player.targetTile();
    this.cursor.setPosition(tx * T, ty * T);

    if (!this.devTimePaused && this.state.time.tick(dt, settings.timeSpeed)) { this.hud.toast('Já é meia-noite... você desmaiou de cansaço!'); this.sleep(); }
    this.lastHud += dt;
    if (this.lastHud > 100) {
      this.lastHud = 0; this.refreshClock(); this.hud.setHint(this.nearestInteractable()?.label ?? null);
      while (this.state.messages.length) { this.hud.toast(this.state.messages.shift()!); playSfx('level'); this.refreshAll(); }
    }
  }

  // ---------------------------------------------------------------- casa / interior
  private enterHouse() {
    if (this.modal.isOpen || this.paused) return;
    this.player.setVelocity(0, 0);
    void this.saveGame(false);
    this.scene.pause('Game');
    this.scene.launch('HouseInterior', { houseLevel: this.state.houseLevel, state: this.state });
  }

  private exitHouse() {
    this.scene.stop('HouseInterior');
    this.scene.resume('Game');
    this.player.setPosition((this.doorTile.tx + 0.5) * T, (this.doorTile.ty + 1.5) * T);
    this.player.setVelocity(0, 0);
    this.player.facing = 'up';
    this.cameras.main.fadeIn(350);
    this.refreshClock();
    void this.saveGame(false);
  }

  private openHouseBed() {
    openHouseScreen(
      this.ctx,
      () => {
        this.syncHouseSprite();
        this.scene.get('HouseInterior').events.emit('house-level-updated', this.state.houseLevel);
        void this.saveGame(false);
      },
      () => {
        this.modal.close();
        this.scene.stop('HouseInterior');
        this.scene.resume('Game');
        this.sleep();
      },
      () => this.scene.resume('HouseInterior'),
    );
  }

  private openHouseChest() {
    openInventory(this.ctx, () => this.scene.resume('HouseInterior'));
  }

  // ---------------------------------------------------------------- interação
  private interactables(): Inter[] {
    const c = (t: { tx: number; ty: number }) => ({ x: (t.tx + 0.5) * T, y: (t.ty + 0.5) * T });
    const list: Inter[] = [
      { ...c(this.doorTile), label: 'E: Entrar em casa', run: () => this.enterHouse() },
      { ...c(this.binTile), label: 'E: Vender colheitas e materiais', run: () => {
        const r = this.state.sellAll(); this.hud.toast(r.msg); if (r.ok) { playSfx('coin'); this.refreshAll(); } else playSfx('error');
      } },
    ];
    for (const n of NPCS) {
      const s = this.npcSprites.get(n.id)!;
      const run = () => {
        this.player.setVelocity(0, 0);
        if (n.id === 'bento') openShop(this.ctx, n.greeting);
        else if (n.id === 'rita') openExpansions(this.ctx, n.greeting, undefined, () => this.onExpansionBought());
        else openQuest(this.ctx, n.greeting);
      };
      list.push({ x: s.x, y: s.y - 16, label: `E: Falar com ${n.name} (${n.role})`, run });
    }
    for (const [id, v] of this.animalViews) {
      const an = this.state.animals.find((a) => a.id === id); if (!an) continue; const d = getAnimal(an.type);
      list.push({ x: v.sprite.x, y: v.sprite.y - 8, label: `E: Fazer carinho no(a) ${d.name}`, run: () => this.hud.toast(an.type === 'cow' ? '🐄 Muuu!' : an.type === 'chick' ? '🐤 Piu piu!' : '🐔 Có có có!') });
    }
    for (const e of EXPANSIONS) if (!this.state.land.has(e.id)) list.push({ ...c(e.sign), label: `E: Terreno à venda — ${e.name}`, run: () => openExpansions(this.ctx, 'Este terreno está à venda. Interessado?', e.id, () => this.onExpansionBought()) });
    return list;
  }
  private nearestInteractable(): Inter | null {
    const b = this.player.body as Phaser.Physics.Arcade.Body; let best: Inter | null = null, bd = 56;
    for (const i of this.interactables()) { const d = Math.hypot(b.center.x - i.x, b.center.y - i.y); if (d < bd) { bd = d; best = i; } }
    return best;
  }
  // ---------------------------------------------------------------- animais
  private freeOwnedTile(): { tx: number; ty: number } | null {
    for (let i = 0; i < 80; i++) {
      const tx = Phaser.Math.Between(4, CONFIG.mapW - 5), ty = Phaser.Math.Between(14, CONFIG.mapH - 4);
      if (this.isFreeOwned(tx, ty)) return { tx, ty };
    }
    return null;
  }
  private isFreeOwned(tx: number, ty: number) {
    const k = FarmingSystem.key(tx, ty);
    return this.state.land.isOwned(tx, ty) && !this.obsByTile.has(k) && !this.state.farming.get(tx, ty) && !this.state.buildingAt(tx, ty);
  }
  /** Cria/remove sprites para refletir state.animals. */
  private syncAnimals() {
    const ids = new Set(this.state.animals.map((a) => a.id));
    for (const [id, v] of this.animalViews) if (!ids.has(id)) { v.sprite.destroy(); this.animalViews.delete(id); }
    for (const an of this.state.animals) {
      const cur = this.animalViews.get(an.id); if (cur && cur.type === an.type) continue;
      let x: number, y: number;
      if (cur) { x = cur.sprite.x; y = cur.sprite.y; cur.sprite.destroy(); } else {
        const t = this.freeOwnedTile(); if (!t) continue; x = (t.tx + 0.5) * T; y = (t.ty + 1) * T;
      }
      const sprite = this.add.sprite(x, y, `farm_${an.type}`, animalIdleFrame(an.type as any, 'down')).setOrigin(0.5, 1).setScale(2).setDepth(y);
      this.animalViews.set(an.id, { sprite, type: an.type, dir: 'down' });
    }
  }
  private wanderAnimals() {
    if (this.blocked) return;
    for (const v of this.animalViews.values()) {
      if (Math.random() < 0.45 || this.tweens.isTweening(v.sprite)) continue;
      const tx = Math.floor(v.sprite.x / T) + Phaser.Math.Between(-3, 3), ty = Math.floor((v.sprite.y - 1) / T) + Phaser.Math.Between(-3, 3);
      if (!this.isFreeOwned(tx, ty)) continue;
      const nx = (tx + 0.5) * T, ny = (ty + 1) * T, dx = nx - v.sprite.x, dy = ny - v.sprite.y;
      v.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
      v.sprite.play(`farm_${v.type}_${v.dir}`);
      this.tweens.add({ targets: v.sprite, x: nx, y: ny, duration: Math.hypot(dx, dy) * (v.type === 'cow' ? 35 : 28), ease: 'Linear',
        onUpdate: () => v.sprite.setDepth(v.sprite.y),
        onComplete: () => { v.sprite.anims.stop(); v.sprite.setFrame(animalIdleFrame(v.type as any, v.dir)); } });
    }
  }
  private onExpansionBought() { this.rebuildFence(); this.rebuildSigns(); }

  // ---------------------------------------------------------------- ações com ferramentas
  private lineTiles(n: number) {
    const { tx, ty } = this.player.targetTile(); const [dx, dy] = DIR_VEC[this.player.facing];
    return Array.from({ length: n }, (_, i) => ({ tx: tx + dx * i, ty: ty + dy * i }));
  }
  private useTool() {
    if (this.player.acting) return;
    const st = this.state; const { tx, ty } = this.player.targetTile(); const slot = st.inv.current();
    const plot = st.farming.get(tx, ty);
    if (plot && st.farming.stage(plot) === 3) return this.harvest(tx, ty);
    if (!slot) return;
    if (slot.kind === 'tool') {
      this.player.playAction(slot.id);
      if (slot.id === 'hoe') return this.each('hoe', (t) => this.till(t.tx, t.ty), 'till');
      if (slot.id === 'can') return this.each('can', (t) => this.waterTile(t.tx, t.ty), 'water');
      return this.hitObstacle(tx, ty, slot.id);
    }
    if (slot.kind === 'seed') return this.plant(tx, ty, slot.id);
    if (slot.kind === 'building') return this.placeBuilding(tx, ty);
  }
  private each(tool: string, fn: (t: { tx: number; ty: number }) => boolean, sfx: 'till' | 'water') {
    let any = false; for (const t of this.lineTiles(LINE_LENGTH[this.state.toolLevels[tool] - 1])) any = fn(t) || any;
    if (any) playSfx(sfx);
  }
  private till(tx: number, ty: number): boolean {
    if (!this.state.land.isOwned(tx, ty)) { this.hud.toast('Esta terra não é sua. Compre-a com a Dona Rita ou numa placa.'); return false; }
    if (this.obsByTile.has(FarmingSystem.key(tx, ty)) || this.state.buildingAt(tx, ty)) return false;
    if (this.state.farming.till(tx, ty)) {
      this.syncPlot(tx, ty);
      this.syncPlot(tx, ty - 1); this.syncPlot(tx + 1, ty);
      this.syncPlot(tx, ty + 1); this.syncPlot(tx - 1, ty);
      return true;
    }
    return false;
  }
  private waterTile(tx: number, ty: number): boolean {
    if (!this.state.farming.get(tx, ty) || !this.state.farming.water(tx, ty)) return false;
    this.syncPlot(tx, ty); this.state.gainXp(CONFIG.xp.water); this.refreshStats(); return true;
  }
  private plant(tx: number, ty: number, seedId: string) {
    const st = this.state; const seed = getSeed(seedId);
    if (!st.farming.get(tx, ty)) return this.hud.toast('Prepare a terra com a enxada primeiro.');
    if (st.prog.level < seed.minLevel) { playSfx('error'); return this.hud.toast(`${seed.name} exige nível ${seed.minLevel}.`); }
    if (!st.farming.plant(tx, ty, seedId)) return;
    this.player.playAction('plant_seeds');
    st.inv.consume(st.inv.selected); this.syncPlot(tx, ty); st.gainXp(CONFIG.xp.plant); playSfx('plant'); this.refreshAll();
  }
  private harvest(tx: number, ty: number) {
    const st = this.state; const r = st.farming.harvest(tx, ty); if (!r) return;
    this.player.playAction('harvest');
    if (!st.inv.add('crop', r.cropId, 1)) this.hud.toast('Inventário cheio! Colheita perdida.'); else this.hud.toast(`+1 ${getSeed(r.cropId).name}`);
    this.syncPlot(tx, ty); st.gainXp(r.xp); playSfx('harvest'); this.refreshAll();
  }
  private hitObstacle(tx: number, ty: number, tool: string) {
    const st = this.state;
    const b = st.buildingAt(tx, ty);
    if (b && tool === 'pickaxe') {
      if (!st.inv.add('building', b.id, 1)) return this.hud.toast('Inventário cheio!');
      st.buildings = st.buildings.filter((x) => x !== b); this.buildingViews.get(FarmingSystem.key(tx, ty))?.destroy(); this.buildingViews.delete(FarmingSystem.key(tx, ty));
      this.hud.toast(`${getBuilding(b.id).name} recolhido.`); return this.refreshAll();
    }
    const o = this.obsByTile.get(FarmingSystem.key(tx, ty)); if (!o) return;
    const need = o.def.kind === 'tree' ? 'axe' : 'pickaxe';
    if (tool !== need) return this.hud.toast(need === 'axe' ? 'Use o machado nas árvores.' : 'Use a picareta nas pedras.');
    if (o.def.solidBorder) return this.hud.toast('Esta floresta é densa demais para cortar.');
    o.hp -= st.toolLevels[tool]; playSfx('hit');
    this.tweens.add({ targets: o.sprite, x: o.sprite.x + 2, yoyo: true, duration: 50, repeat: 2 });
    if (o.hp > 0) return;
    const mat = o.def.kind === 'tree' ? 'wood' : 'stone';
    if (!st.inv.add('material', mat, CONFIG.materials[mat].drop)) this.hud.toast('Inventário cheio!');
    else this.hud.toast(`+${CONFIG.materials[mat].drop} ${itemInfo('material', mat).name}`);
    o.sprite.destroy(); o.collider.destroy();
    this.obstacles.delete(o.def.id); this.obsByTile.delete(FarmingSystem.key(o.def.tx, o.def.ty)); st.removed.add(o.def.id);
    this.rebuildFence(); this.refreshAll();
  }
  private placeBuilding(tx: number, ty: number) {
    const st = this.state; const slot = st.inv.current()!;
    if (!st.land.isOwned(tx, ty)) return this.hud.toast('Só dá para construir nas suas terras.');
    if (this.obsByTile.has(FarmingSystem.key(tx, ty)) || st.farming.get(tx, ty) || st.buildingAt(tx, ty)) return this.hud.toast('Tile ocupado.');
    st.buildings.push({ id: slot.id, tx, ty }); st.inv.consume(st.inv.selected);
    this.syncBuilding(tx, ty, slot.id); playSfx('plant'); this.refreshAll();
  }
  private sleep() {
    if (this.sleeping) return; this.sleeping = true; playSfx('sleep');
    this.cameras.main.fadeOut(700);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.state.advanceDay(); this.syncAnimals();
      this.state.farming.plots.forEach((p) => this.syncPlot(p.tx, p.ty));
      this.player.setPosition((this.doorTile.tx + 0.5) * T, (this.doorTile.ty + 1.5) * T);
      this.saveGame(false); this.refreshClock();
      this.cameras.main.fadeIn(700); this.sleeping = false;
      const t = this.state.time; this.hud.toast(`Dia ${t.dayOfSeason} de ${t.season} — as plantas regadas cresceram!`);
    });
  }

  // ---------------------------------------------------------------- visual
  private syncPlot(tx: number, ty: number) {
    const key = FarmingSystem.key(tx, ty); const p = this.state.farming.get(tx, ty); if (!p) return;
    let v = this.plotViews.get(key);
    if (!v) { v = { soil: this.add.image(tx * T, ty * T, 'tilled_soil', 0).setOrigin(0).setDepth(1) }; this.plotViews.set(key, v); }
    // Autotile de 4 lados: talhões vizinhos se unem sem formar um bloco quadrado chapado.
    const has = (x: number, y: number) => !!this.state.farming.get(x, y);
    const mask = (has(tx, ty - 1) ? 1 : 0) | (has(tx + 1, ty) ? 2 : 0) |
      (has(tx, ty + 1) ? 4 : 0) | (has(tx - 1, ty) ? 8 : 0);
    const variant = Math.abs((tx * 17 + ty * 31) % 2) * 16;
    v.soil.setTexture('tilled_soil', mask + variant + (p.watered ? 32 : 0));
    const st = this.state.farming.stage(p);
    if (st < 0) { v.crop?.destroy(); v.crop = undefined; return; }
    const tk = `crop_${p.cropId}_${st}`;
    if (!v.crop) v.crop = this.add.image(tx * T, ty * T, tk).setOrigin(0).setDepth(ty * T + 8); else v.crop.setTexture(tk);
  }
  private syncBuilding(tx: number, ty: number, id: string) {
    this.buildingViews.set(FarmingSystem.key(tx, ty), this.add.image(tx * T, ty * T, id === 'sprinkler' ? 'sprinkler_1' : 'sprinkler_2').setOrigin(0).setDepth(ty * T + 6));
  }
  private applyZoom() {
    const z = settings.zoom === 'auto' ? Math.max(1.5, Math.min(3, Math.round(this.scale.height / 360))) : settings.zoom;
    this.cameras.main.setZoom(z);
  }
  private onSettingsChanged() { this.applyZoom(); this.hud.showHelp(settings.showHelp); }

  // ---------------------------------------------------------------- menu de desenvolvedor (F2)
  private toggleDevMenu() {
    if (this.devMenuOpen) {
      this.devMenuOpen = false;
      this.devMenu?.setVisible(false);
      return;
    }
    if (!this.devMenu) this.createDevMenu();
    this.devMenuOpen = true;
    this.positionDevMenu();
    this.devMenu?.setVisible(true);
    this.player.setVelocity(0, 0);
    this.updateDevMenuLabels();
  }

  private createDevMenu() {
    const c = this.add.container(0, 0).setScrollFactor(0).setDepth(200000);
    this.devMenu = c;
    const panel = this.add.rectangle(0, 0, 310, 280, 0x18251c, 0.98)
      .setOrigin(0).setStrokeStyle(3, 0xd6ad63);
    c.add(panel);
    c.add(this.add.text(16, 12, 'MODO DESENVOLVEDOR', {
      fontFamily: 'monospace', fontSize: '16px', color: '#ffe5a6', fontStyle: 'bold',
    }));
    this.devMoneyText = this.add.text(16, 43, '', { fontFamily: 'monospace', fontSize: '13px', color: '#ffffff' });
    this.devXpText = this.add.text(16, 65, '', { fontFamily: 'monospace', fontSize: '13px', color: '#d6f0c5' });
    this.devTimeText = this.add.text(16, 87, '', { fontFamily: 'monospace', fontSize: '13px', color: '#bfe8ff' });
    c.add([this.devMoneyText, this.devXpText, this.devTimeText]);

    // Os botões são desenhados sem hit-area individual. O clique é tratado
    // pelo listener global da cena, evitando falhas de interação do Container.
    const button = (x: number, y: number, w: number, label: string, color = 0x72502f) => {
      const bg = this.add.rectangle(x, y, w, 30, color, 1).setOrigin(0).setStrokeStyle(1, 0xe2c28a);
      const tx = this.add.text(x + 9, y + 7, label, { fontFamily: 'monospace', fontSize: '12px', color: '#fff4dc' });
      c.add([bg, tx]);
    };
    button(16, 116, 130, '+ $1.000');
    button(160, 116, 130, '+ $10.000');
    button(16, 154, 130, '+100 XP', 0x42613c);
    button(160, 154, 130, '+1.000 XP', 0x42613c);
    const timeBg = this.add.rectangle(16, 196, 274, 38, 0x365b67, 1).setOrigin(0).setStrokeStyle(1, 0xe2c28a);
    this.devTimeText.setText(`Tempo: ${this.devTimePaused ? 'PAUSADO' : 'RODANDO'}`);
    const timeLabel = this.add.text(25, 208, this.devTimePaused ? 'RETOMAR TEMPO (F3)' : 'PAUSAR TEMPO (F3)', {
      fontFamily: 'monospace', fontSize: '12px', color: '#fff4dc',
    });
    this.devTimeButton = timeLabel;
    c.add([timeBg, timeLabel]);
    button(16, 240, 274, 'FECHAR  (F2)', 0x654333);
    this.devMenu.setVisible(false);
    this.scale.on('resize', this.positionDevMenu, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.positionDevMenu, this));
  }

  private handleDevMenuPointer(pointer: Phaser.Input.Pointer) {
    if (!this.devMenuOpen || !this.devMenu?.visible) return;
    const x = pointer.x - this.devMenu.x;
    const y = pointer.y - this.devMenu.y;
    if (x < 16 || x > 290) return;
    if (y >= 112 && y < 150) {
      if (x < 146) this.devAddMoney(1000);
      else if (x >= 160) this.devAddMoney(10000);
      return;
    }
    if (y >= 150 && y < 190) {
      if (x < 146) this.devAddXp(100);
      else if (x >= 160) this.devAddXp(1000);
      return;
    }
    if (y >= 190 && y < 238) { this.toggleDevTime(); return; }
    if (y >= 238 && y < 276) this.toggleDevMenu();
  }

  private positionDevMenu = () => {
    if (!this.devMenu) return;
    this.devMenu.setPosition(Math.round((this.scale.width - 310) / 2), Math.round((this.scale.height - 280) / 2));
  };

  private updateDevMenuLabels() {
    this.devMoneyText?.setText(`Dinheiro: $${this.state.money.toLocaleString('pt-BR')}`);
    this.devXpText?.setText(`Nível ${this.state.prog.level}  |  XP: ${this.state.prog.xp}/${this.state.prog.xpToNext()}`);
    this.devTimeText?.setText(`Tempo: ${this.devTimePaused ? 'PAUSADO' : 'RODANDO'}`);
  }

  private devAddMoney(amount: number) {
    this.state.money += amount;
    this.refreshStats();
    this.updateDevMenuLabels();
    void this.saveGame(false);
    this.hud.toast(`Modo dev: +$${amount.toLocaleString('pt-BR')}`);
  }

  private devAddXp(amount: number) {
    if (this.state.prog.level >= CONFIG.xp.maxLevel) {
      this.hud.toast('Você já atingiu o nível máximo!');
      return;
    }
    this.state.gainXp(amount);
    this.refreshStats();
    this.updateDevMenuLabels();
    void this.saveGame(false);
    this.hud.toast(`Modo dev: +${amount} XP`);
  }

  private toggleDevTime() {
    this.devTimePaused = !this.devTimePaused;
    this.devTimeButton?.setText(this.devTimePaused ? 'RETOMAR TEMPO (F3)' : 'PAUSAR TEMPO (F3)');
    this.updateDevMenuLabels();
    this.hud.toast(this.devTimePaused ? 'Tempo pausado no modo dev.' : 'Tempo retomado.');
  }

  // ---------------------------------------------------------------- UI / teclado
  private handleKey(e: KeyboardEvent) {
    if (this.scene.isPaused()) return;
    if (e.key === 'F2') { e.preventDefault(); this.toggleDevMenu(); return; }
    if (e.key === 'F3') { e.preventDefault(); this.toggleDevTime(); return; }
    if (e.key === 'F4' && this.devMenuOpen) { e.preventDefault(); this.devAddXp(100); return; }
    if (this.devMenuOpen) { if (e.key === 'Escape') this.toggleDevMenu(); return; }
    if (e.key === 'Escape') { if (this.modal.isOpen) this.modal.close(); else this.setPaused(!this.paused); return; }
    if (this.paused || this.sleeping) return;
    if (e.key === 'i' || e.key === 'I') return this.toggleInventory();
    if (this.modal.isOpen) return;
    const n = '1234567890'.indexOf(e.key);
    if (n >= 0 && n < CONFIG.hotbarSlots) { this.state.inv.selected = n; this.refreshHotbar(); }
  }
  private toggleInventory() { if (this.modal.isOpen) this.modal.close(); else { this.setPaused(false); openInventory(this.ctx); } }
  private setPaused(v: boolean) { this.paused = v; this.hud.showPause(v); }
  private refreshAll() { this.refreshHotbar(); this.refreshStats(); }
  private refreshHotbar() { this.hud.setHotbar(this.state.inv.slots, this.state.inv.selected); }
  private refreshStats() { const s = this.state; this.hud.setStats(s.money, s.prog.level, s.prog.xp, s.prog.xpToNext()); }
  private refreshClock() {
    const t = this.state.time;
    this.hud.setClock(t.label, `${t.dayOfSeason} de ${t.season} · Ano ${t.year}`, t.darkness);
  }

  // ---------------------------------------------------------------- salvamento / exportar / importar
  private snapshot(): SaveData { return this.state.serialize({ x: this.player.x, y: this.player.y, facing: this.player.facing }); }
  private async saveGame(manual: boolean) {
    try { await saveRepository.save(this.snapshot()); if (manual) this.hud.toast('💾 Jogo salvo!'); }
    catch (e) { console.error(e); this.hud.toast('Erro ao salvar o jogo.'); }
  }
  private exportSave() {
    const blob = new Blob([JSON.stringify(this.snapshot(), null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = `vale-verde-save-${new Date().toISOString().slice(0, 10)}.json`; a.click(); URL.revokeObjectURL(a.href);
    this.hud.toast('Progresso exportado.');
  }
  private async importSave(file: File) {
    try {
      const data = normalizeSave(JSON.parse(await file.text()));
      if (!data) return this.hud.toast('Arquivo de save inválido.');
      await saveRepository.save(data); this.hud.toast('Importado! Recarregando...'); setTimeout(() => location.reload(), 600);
    } catch { this.hud.toast('Não foi possível ler o arquivo.'); }
  }
}
