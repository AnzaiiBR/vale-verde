import Phaser from 'phaser';
import { Player } from '../entities/Player';
import { SEEDS } from '../../data/seeds/seeds';
import { saveRepository } from '../../storage';
import { normalizeSave } from '../../storage/saveFormat';
import { createAnimalAnims } from '../entities/Animal';
import { createNpcAnims } from '../entities/Npc';
import grassUrl from '../../assets/tilesets/tileset_grass.png';
import soilUrl from '../../assets/tilesets/tileset_soil.png';
import tilledSoilUrl from '../../assets/tilesets/tilled_soil_autotile.png';
import cropsUrl from '../../assets/crops/spring-crops.png';
import houseLevel1Url from '../../assets/houses/casa_nivel_1_azul.png';
import houseLevel2Url from '../../assets/houses/casa_nivel_2_vermelha.png';
import houseLevel3Url from '../../assets/houses/casa_nivel_3_verde.png';
import houseLevel4Url from '../../assets/houses/casa_nivel_4_pedra.png';
import houseInterior1Url from '../../assets/interiors/house_interior_1.png';
import houseInterior2Url from '../../assets/interiors/house_interior_2.png';
import houseInterior3Url from '../../assets/interiors/house_interior_3.png';
import houseInterior4Url from '../../assets/interiors/house_interior_4.png';
import cozyBedUrl from '../../assets/cozy/bed.png';
import cozyWardrobeUrl from '../../assets/cozy/wardrobe.png';
import cozyChestUrl from '../../assets/cozy/chest.png';
import cozySofaUrl from '../../assets/cozy/sofa.png';
import cozyTableUrl from '../../assets/cozy/table.png';
import cozyChairUrl from '../../assets/cozy/chair.png';
import cozyBookshelfUrl from '../../assets/cozy/bookshelf.png';
import cozyFireplaceUrl from '../../assets/cozy/fireplace.png';
import cozyRugUrl from '../../assets/cozy/rug.png';
import cozyLanternUrl from '../../assets/cozy/lantern.png';
import cozyPaintingUrl from '../../assets/cozy/painting.png';
import cozyPlantUrl from '../../assets/cozy/plant.png';
import cozyWindowUrl from '../../assets/cozy/window.png';
import cozyDoorUrl from '../../assets/cozy/door.png';
import cozyClockUrl from '../../assets/cozy/clock.png';
import cozyStoveUrl from '../../assets/cozy/stove.png';


// Assets do pacote Farm & Ranch Life. Mantemos os arquivos originais e carregamos
// somente os sprites realmente utilizados nesta versão.
const farmUrls = import.meta.glob('../../assets/FarmRanchLife/**/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const farmAsset = (path: string) => {
  const key = `../../assets/FarmRanchLife/${path}`;
  const url = farmUrls[key];
  if (!url) throw new Error(`Asset FarmRanchLife não encontrado: ${path}`);
  return url;
};

/** Frames (coluna) de cada estágio nas plantas do pack: [semente, brotando, crescendo, madura]. Linha 0=nabo, 1=batata, 2=morango. */
const PACK_CROPS: Record<string, { row: number; cols: number[] }> = {
  potato: { row: 1, cols: [0, 2, 4, 5] },
  strawberry: { row: 2, cols: [0, 1, 3, 5] },
};
/** Decorações (coluna, linha) de células 16x16 do tileset de grama: flores, cogumelos, tufos. */
export const DECOR_CELLS: [number, number][] = [[9, 12], [10, 12], [11, 12], [9, 13], [10, 13], [11, 13], [9, 14], [10, 14], [11, 14], [2, 15], [3, 15], [6, 15], [7, 15]];

type Ctx = CanvasRenderingContext2D;
function tex(scene: Phaser.Scene, key: string, w: number, h: number, draw: (c: Ctx) => void) {
  const t = scene.textures.createCanvas(key, w, h)!; const c = t.getContext(); c.imageSmoothingEnabled = false; draw(c); t.refresh(); return t;
}
const rect = (c: Ctx, col: string, x: number, y: number, w: number, h: number) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
function speckle(c: Ctx, base: string, cols: string[], seed: number, n = 40) {
  rect(c, base, 0, 0, 32, 32); let s = seed;
  const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < n; i++) rect(c, cols[Math.floor(r() * cols.length)], Math.floor(r() * 30), Math.floor(r() * 30), 2, 2);
}

export class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }
  preload() {
    this.load.image('pk_grass', grassUrl); this.load.image('pk_soil', soilUrl); this.load.image('pk_crops', cropsUrl);
    this.load.spritesheet('tilled_soil', tilledSoilUrl, { frameWidth: 32, frameHeight: 32 });
    // Casas evolutivas fornecidas para o Vale Verde (sprites PNG com transparência).
    this.load.image('house_level_1', houseLevel1Url);
    this.load.image('house_level_2', houseLevel2Url);
    this.load.image('house_level_3', houseLevel3Url);
    this.load.image('house_level_4', houseLevel4Url);
    this.load.image('house_interior_1', houseInterior1Url);
    this.load.image('house_interior_2', houseInterior2Url);
    this.load.image('house_interior_3', houseInterior3Url);
    this.load.image('house_interior_4', houseInterior4Url);
    // Móveis e decoração do pacote Cozy Interiors (sprites individuais).
    this.load.image('cozy_bed', cozyBedUrl);
    this.load.image('cozy_wardrobe', cozyWardrobeUrl);
    this.load.image('cozy_chest', cozyChestUrl);
    this.load.image('cozy_sofa', cozySofaUrl);
    this.load.image('cozy_table', cozyTableUrl);
    this.load.image('cozy_chair', cozyChairUrl);
    this.load.image('cozy_bookshelf', cozyBookshelfUrl);
    this.load.spritesheet('cozy_fireplace', cozyFireplaceUrl, { frameWidth: 48, frameHeight: 48 });
    this.load.image('cozy_rug', cozyRugUrl);
    this.load.spritesheet('cozy_lantern', cozyLanternUrl, { frameWidth: 16, frameHeight: 16 });
    this.load.image('cozy_painting', cozyPaintingUrl);
    this.load.image('cozy_plant', cozyPlantUrl);
    this.load.image('cozy_window', cozyWindowUrl);
    this.load.image('cozy_door', cozyDoorUrl);
    this.load.image('cozy_clock', cozyClockUrl);
    this.load.spritesheet('cozy_stove', cozyStoveUrl, { frameWidth: 32, frameHeight: 32 });

    // Personagem principal: 6 colunas x 4 direções, cada frame 16x32.
    this.load.spritesheet('player_farm', farmAsset('06_Characters_Tools/Outfits/player/player_overalls_walk_idle_sheet.png'), { frameWidth: 16, frameHeight: 32 });
    // Ações agrícolas: 4 colunas x 4 direções, cada frame 32x32.
    const actions = ['hoe', 'water', 'chop', 'mine', 'harvest', 'plant_seeds'];
    for (const action of actions) {
      this.load.spritesheet(`player_action_${action}`, farmAsset(`06_Characters_Tools/Actions/player_overalls/player_overalls_${action}_4dir_4f.png`), { frameWidth: 32, frameHeight: 32 });
    }

    // NPCs do mesmo pacote visual (Seu Bento, Dona Rita e Zeca).
    this.load.spritesheet('farm_npc_bento', farmAsset('07_NPCs/seed_seller_walk_idle_sheet.png'), { frameWidth: 16, frameHeight: 32 });
    this.load.spritesheet('farm_npc_rita', farmAsset('07_NPCs/travelling_merchant_walk_idle_sheet.png'), { frameWidth: 16, frameHeight: 32 });
    this.load.spritesheet('farm_npc_zeca', farmAsset('07_NPCs/grandpa_farmer_walk_idle_sheet.png'), { frameWidth: 16, frameHeight: 32 });

    // Animais: folhas 4x12 com frames no tamanho original (16 ou 32 px).
    this.load.spritesheet('farm_chicken', farmAsset('04_Ranch_Animals/chicken/chicken_buff_sheet.png'), { frameWidth: 16, frameHeight: 16 });
    this.load.spritesheet('farm_chick', farmAsset('04_Ranch_Animals/chicken/chicken_buff_chick_sheet.png'), { frameWidth: 16, frameHeight: 16 });
    this.load.spritesheet('farm_cow', farmAsset('04_Ranch_Animals/cow/cow_jersey_sheet.png'), { frameWidth: 32, frameHeight: 32 });

    // Cenário, caminhos, cercas, árvores e construções.
    this.load.image('farm_path_sheet', farmAsset('01_Farm_Terrain/Path_Autotiles/full_tiles/gravel_full_2v.png'));
    this.load.spritesheet('farm_fence', farmAsset('01_Farm_Terrain/Fences/fence_log_4bit.png'), { frameWidth: 16, frameHeight: 16 });
    this.load.image('farm_tree_apple_sheet', farmAsset('03_Fruit_Trees/apple/apple_tree_states_32x48_7f.png'));
    this.load.image('farm_tree_cherry_sheet', farmAsset('03_Fruit_Trees/cherry/cherry_tree_states_32x48_7f.png'));
    this.load.spritesheet('farm_barn', farmAsset('05_Buildings_Machines/Buildings/barn_level1_door_closed_open_2f.png'), { frameWidth: 64, frameHeight: 64 });
    this.load.spritesheet('farm_coop', farmAsset('05_Buildings_Machines/Buildings/coop_level1_door_closed_open_2f.png'), { frameWidth: 48, frameHeight: 48 });
    this.load.spritesheet('farm_shed', farmAsset('05_Buildings_Machines/Buildings/artisan_shed_door_closed_open_2f.png'), { frameWidth: 48, frameHeight: 48 });
    this.load.spritesheet('farm_market', farmAsset('05_Buildings_Machines/Ranch_Props/market_stall_veg.png'), { frameWidth: 48, frameHeight: 48 });
    this.load.spritesheet('farm_bin', farmAsset('05_Buildings_Machines/Buildings/shipping_bin_lid_open_4f.png'), { frameWidth: 32, frameHeight: 24 });

    // Duas culturas novas do pack substituem os sprites provisórios mais próximos.
    this.load.image('farm_crop_parsnip', farmAsset('02_Crops/spring/parsnip_stages_8f.png'));
    this.load.image('farm_crop_radish', farmAsset('02_Crops/spring/radish_stages_8f.png'));
    // Peixe saltando sobre o lago: 4 quadros de 32x16 do pacote original.
    this.load.spritesheet('pond_fish_jump', farmAsset('10_Effects/fish_jump_32x16_4f.png'), { frameWidth: 32, frameHeight: 16 });
    this.load.spritesheet('pond_scene', farmAsset('Example_Scenes/vale_verde_pond_animated.png'), { frameWidth: 200, frameHeight: 144 });
  }
  async create() {
    this.makeTextures();
    this.makeFarmRanchTextures();
    Player.createAnims(this); createAnimalAnims(this); createNpcAnims(this);
    if (!this.anims.exists('pond_fish_jump_anim')) {
      this.anims.create({ key: 'pond_fish_jump_anim', frames: this.anims.generateFrameNumbers('pond_fish_jump', { start: 0, end: 3 }), frameRate: 8, repeat: 0 });
    }
    // Água do lago: 4 quadros extraídos da animação original FarmRanchLife.
    if (!this.anims.exists('pond_water_anim')) {
      this.anims.create({ key: 'pond_water_anim', frames: this.anims.generateFrameNumbers('pond_scene', { start: 0, end: 3 }), frameRate: 2.5, repeat: -1 });
    }
    try { this.registry.set('save', normalizeSave(await saveRepository.load())); } catch (e) { console.warn('Sem acesso ao IndexedDB', e); }
    this.scene.start('Game');
  }

  private makeTextures() {
    tex(this, 'px', 1, 1, (c) => rect(c, '#fff', 0, 0, 1, 1));

    // ---- sprites do Pixel Farming Base Pack (16px ampliados 2x para casar com tiles de 32px)
    const pk = (key: string, src: string, sx: number, sy: number, sw: number, sh: number, scale = 2) => {
      const img = this.textures.get(src).getSourceImage() as HTMLImageElement;
      tex(this, key, sw * scale, sh * scale, (c) => { c.imageSmoothingEnabled = false; c.drawImage(img, sx, sy, sw, sh, 0, 0, sw * scale, sh * scale); });
    };
    pk('grass1', 'pk_grass', 9 * 16, 2 * 16, 16, 16);
    pk('grass2', 'pk_grass', 10 * 16, 2 * 16, 16, 16);
    this.textures.get('grass2').getSourceImage(); // variação sutil
    { const c = (this.textures.get('grass2') as Phaser.Textures.CanvasTexture).getContext(); rect(c, '#7fcb57', 6, 10, 2, 2); rect(c, '#7fcb57', 22, 20, 2, 2); rect(c, '#a6e87d', 14, 4, 2, 2); (this.textures.get('grass2') as Phaser.Textures.CanvasTexture).refresh(); }
    pk('soil', 'pk_soil', 9 * 16, 2 * 16, 16, 16);
    pk('soil_wet', 'pk_soil', 9 * 16, 6 * 16, 16, 16);
    pk('path', 'pk_grass', 10 * 16, 9 * 16, 16, 16);
    pk('tree', 'pk_grass', 64, 208, 32, 32);
    pk('tree_big', 'pk_grass', 96, 192, 32, 48);
    DECOR_CELLS.forEach(([cx, cy], i) => pk('decor_' + i, 'pk_grass', cx * 16, cy * 16, 16, 16));
    tex(this, 'water', 32, 32, (c) => { rect(c, '#3a7bd5', 0, 0, 32, 32); rect(c, '#5b9bf0', 4, 8, 10, 2); rect(c, '#5b9bf0', 18, 22, 10, 2); rect(c, '#2f68b8', 20, 6, 8, 2); });
    tex(this, 'rock', 32, 32, (c) => { rect(c, '#8a8f98', 5, 12, 22, 16); rect(c, '#a7acb5', 8, 8, 14, 8); rect(c, '#6b7078', 5, 22, 22, 6); rect(c, '#c4c9d1', 10, 10, 4, 3); });
    tex(this, 'fence', 32, 32, (c) => { rect(c, '#8d6236', 0, 14, 32, 4); rect(c, '#8d6236', 0, 22, 32, 3); rect(c, '#6b4a26', 4, 8, 5, 22); rect(c, '#6b4a26', 23, 8, 5, 22); });
    tex(this, 'bin', 32, 32, (c) => { rect(c, '#7b4a1f', 3, 10, 26, 19); rect(c, '#a8672c', 2, 6, 28, 6); rect(c, '#5a3414', 3, 22, 26, 2); rect(c, '#ffd54a', 14, 14, 4, 4); });
    tex(this, 'house', 96, 96, (c) => {
      rect(c, '#dcb98a', 4, 40, 88, 56); rect(c, '#c49a66', 4, 88, 88, 8);
      rect(c, '#b3402e', 0, 12, 96, 32); rect(c, '#8f2d1e', 0, 36, 96, 8); rect(c, '#c9533c', 14, 4, 68, 12);
      rect(c, '#5a3414', 38, 56, 20, 40); rect(c, '#ffd54a', 52, 76, 3, 3);
      rect(c, '#8fd0f0', 10, 54, 18, 16); rect(c, '#8fd0f0', 68, 54, 18, 16); rect(c, '#5a3414', 18, 54, 2, 16); rect(c, '#5a3414', 76, 54, 2, 16);
    });

    tex(this, 'sign', 32, 32, (c) => { rect(c, '#6b4a26', 14, 12, 4, 20); rect(c, '#6b4a26', 3, 3, 26, 16); rect(c, '#e8d5a0', 5, 5, 22, 12); rect(c, '#c0392b', 8, 8, 16, 3); rect(c, '#555', 8, 13, 12, 2); });
    const building = (key: string, roof: string, roofDark: string, wall: string) => tex(this, key, 96, 96, (c) => {
      rect(c, wall, 4, 40, 88, 56); rect(c, '#00000022', 4, 88, 88, 8);
      rect(c, roof, 0, 12, 96, 32); rect(c, roofDark, 0, 36, 96, 8);
      rect(c, '#5a3414', 38, 56, 20, 40); rect(c, '#ffd54a', 52, 76, 3, 3);
      rect(c, '#8fd0f0', 10, 54, 18, 16); rect(c, '#8fd0f0', 68, 54, 18, 16); rect(c, '#5a3414', 18, 54, 2, 16); rect(c, '#5a3414', 76, 54, 2, 16);
    });
    building('house2', '#3b6bb3', '#2a4f87', '#d9d2c0');
    building('house3', '#6b8f3a', '#4d6e26', '#e3c9a0');
    tex(this, 'shop', 96, 96, (c) => {
      rect(c, '#e8d0a0', 4, 40, 88, 56); rect(c, '#2e7d6b', 0, 10, 96, 30); rect(c, '#1f5c4e', 0, 34, 96, 6);
      for (let i = 0; i < 8; i++) rect(c, i % 2 ? '#fff' : '#d84a3a', 4 + i * 11, 40, 11, 8);
      rect(c, '#5a3414', 38, 56, 20, 40); rect(c, '#ffd54a', 52, 76, 3, 3);
      rect(c, '#8fd0f0', 10, 56, 20, 16); rect(c, '#8fd0f0', 66, 56, 20, 16);
      rect(c, '#ffd54a', 28, 16, 40, 14); rect(c, '#6b4a26', 28, 16, 40, 2); rect(c, '#6b4a26', 28, 28, 40, 2);
      c.fillStyle = '#5a3414'; c.font = 'bold 11px monospace'; c.fillText('LOJA', 36, 27);
    });
    tex(this, 'sprinkler_1', 32, 32, (c) => { rect(c, '#7d8a96', 13, 18, 6, 10); rect(c, '#3a8fd5', 11, 13, 10, 6); rect(c, '#9fd6ff', 8, 10, 2, 2); rect(c, '#9fd6ff', 22, 10, 2, 2); rect(c, '#9fd6ff', 15, 8, 2, 2); });
    tex(this, 'sprinkler_2', 32, 32, (c) => { rect(c, '#c9a432', 12, 16, 8, 12); rect(c, '#3a8fd5', 9, 11, 14, 7); rect(c, '#9fd6ff', 5, 8, 2, 2); rect(c, '#9fd6ff', 25, 8, 2, 2); rect(c, '#9fd6ff', 15, 5, 2, 2); rect(c, '#9fd6ff', 8, 4, 2, 2); rect(c, '#9fd6ff', 22, 4, 2, 2); });
    SEEDS.forEach((s) => {
      const pc = PACK_CROPS[s.id];
      if (pc) { for (let st = 0; st < 4; st++) pk(`crop_${s.id}_${st}`, 'pk_crops', pc.cols[st] * 16, pc.row * 16, 16, 16); return; }
      for (let st = 0; st < 4; st++) tex(this, `crop_${s.id}_${st}`, 32, 32, (c) => {
        if (st === 0) { rect(c, '#5e3d22', 11, 24, 10, 4); rect(c, '#9be564', 15, 21, 2, 3); return; }
        const h = [0, 8, 14, 20][st];
        rect(c, '#3f8f2a', 15, 28 - h, 3, h);
        rect(c, '#4fae2e', 10, 28 - h, 6, 4); rect(c, '#4fae2e', 17, 26 - h + 4, 6, 4);
        if (st >= 2) rect(c, '#6fd14a', 12, 22 - h + 6, 8, 4);
        if (st === 3) { rect(c, s.color, 9, 15, 6, 6); rect(c, s.color, 18, 18, 6, 6); rect(c, s.color, 13, 10, 6, 6); rect(c, '#fff8', 10, 16, 2, 2); }
      });
    });
  }

  /** Cria variantes 2x sem suavização a partir dos sprites 16x16/32x32 do pacote. */
  private makeFarmRanchTextures() {
    const copy = (key: string, source: string, sx: number, sy: number, sw: number, sh: number, scale = 2) => {
      if (this.textures.exists(key)) this.textures.remove(key);
      const img = this.textures.get(source).getSourceImage() as HTMLImageElement;
      const texture = this.textures.createCanvas(key, sw * scale, sh * scale)!;
      const c = texture.getContext(); c.imageSmoothingEnabled = false;
      c.drawImage(img, sx, sy, sw, sh, 0, 0, sw * scale, sh * scale);
      texture.refresh();
    };

    // Caminho de cascalho com duas variações.
    copy('farm_path_a', 'farm_path_sheet', 0, 0, 16, 16);
    copy('farm_path_b', 'farm_path_sheet', 16, 0, 16, 16);

    // Árvores maduras (frame 1 de cada tira de estados).
    copy('farm_tree', 'farm_tree_apple_sheet', 32, 0, 32, 48);
    copy('farm_tree_big', 'farm_tree_cherry_sheet', 32, 0, 32, 48);

    // Usa estágios do pacote novo para nabo e cenoura. Os outros cultivos
    // mantêm os sprites já existentes até termos equivalentes no pack.
    const cropFrames = [0, 2, 4, 6];
    cropFrames.forEach((frame, stage) => {
      copy(`crop_turnip_${stage}`, 'farm_crop_parsnip', frame * 16, 0, 16, 16);
      copy(`crop_carrot_${stage}`, 'farm_crop_radish', frame * 16, 0, 16, 16);
    });
  }

}
