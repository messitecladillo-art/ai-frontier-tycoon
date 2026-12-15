import { TILE_SIZE, type TileKind, type WorldMap2D } from '../tilemapTypes';

const COLS = 50;
const ROWS = 35;

function buildTownTiles(): TileKind[] {
  const tiles: TileKind[] = new Array<TileKind>(COLS * ROWS).fill('grass');

  const fillRect = (c0: number, r0: number, c1: number, r1: number, kind: TileKind) => {
    for (let r = Math.max(0, r0); r <= Math.min(ROWS - 1, r1); r++) {
      for (let c = Math.max(0, c0); c <= Math.min(COLS - 1, c1); c++) {
        tiles[r * COLS + c] = kind;
      }
    }
  };

  // 1. Lush blooming wildflower meadow patches across all four town quadrants
  fillRect(2, 2, 14, 14, 'flower_grass');
  fillRect(16, 2, 33, 11, 'flower_grass');
  fillRect(35, 2, 47, 13, 'flower_grass');
  fillRect(2, 16, 13, 21, 'flower_grass');
  fillRect(36, 15, 47, 21, 'flower_grass');
  fillRect(2, 26, 16, 33, 'flower_grass');
  fillRect(17, 26, 23, 28, 'flower_grass');
  fillRect(27, 26, 34, 28, 'flower_grass');
  fillRect(43, 26, 47, 33, 'flower_grass');

  // 2. Central Limestone Fountain Plaza (chamfered octagonal grand town square!)
  fillRect(16, 13, 33, 21, 'plaza_stone');
  // Chamfer outer 4 corner tiles back to wildflower garden corners so plaza has organic Stardew shape
  tiles[13 * COLS + 16] = 'flower_grass';
  tiles[13 * COLS + 33] = 'flower_grass';
  tiles[21 * COLS + 16] = 'flower_grass';
  tiles[21 * COLS + 33] = 'flower_grass';
  // Grand north & south plaza entrance aprons
  fillRect(22, 11, 27, 12, 'plaza_stone');
  fillRect(23, 22, 26, 22, 'plaza_stone');

  // 3. Cobblestone Neighborhood Streets & Scenic Waterfront Promenades
  // North East-West Avenue (Home <-> North Sakura Park <-> Starlight Cafe)
  fillRect(7, 10, 42, 11, 'cobble');
  // Home front courtyard apron
  fillRect(6, 9, 12, 12, 'cobble');
  // Starlight Cafe front apron + warm limestone outdoor bistro patio!
  fillRect(35, 9, 43, 11, 'cobble');
  fillRect(35, 11, 43, 15, 'plaza_stone');
  tiles[15 * COLS + 35] = 'flower_grass';
  tiles[15 * COLS + 43] = 'flower_grass';
  // West vertical lane (Home -> West Canal Bridge -> Huaqiangbei GPU Stall)
  fillRect(10, 11, 12, 31, 'cobble');
  // Central vertical grand boulevard (North Park -> Central Plaza -> Central Bridge -> Exchange)
  fillRect(24, 10, 26, 13, 'cobble');
  fillRect(24, 21, 26, 31, 'cobble');
  // East vertical lane (Cafe Patio -> Plaza East -> Waterfront Pier)
  fillRect(38, 11, 40, 22, 'cobble');
  // West-East plaza connector lanes
  fillRect(12, 16, 16, 18, 'cobble');
  fillRect(33, 16, 39, 18, 'cobble');
  // Scenic North & South Canal Cobble Promenades (leaving grassy wildflower overlooks between!)
  fillRect(10, 22, 27, 22, 'cobble');
  fillRect(29, 22, 40, 22, 'cobble');
  fillRect(10, 25, 40, 25, 'cobble');
  // Sandy pebble beach cove flanking the east observation pier
  fillRect(41, 21, 44, 22, 'sand');
  // South Waterfront Boulevard (GPU Stall <-> Global Exchange <-> Maglev Station)
  fillRect(7, 29, 43, 31, 'cobble');
  // Station grand limestone forecourt
  fillRect(35, 28, 42, 32, 'plaza_stone');
  tiles[28 * COLS + 35] = 'flower_grass';
  tiles[28 * COLS + 42] = 'flower_grass';
  // Exchange grand limestone forecourt
  fillRect(21, 29, 28, 32, 'plaza_stone');
  // Huaqiangbei GPU Stall cobblestone market courtyard
  fillRect(7, 28, 15, 31, 'cobble');

  // 4. Shimmering East-West Town Canal (rows 23..24) with TWO Carved Arch Bridges!
  fillRect(1, 23, COLS - 2, 24, 'canal_water');
  // West Bridge (cols 10..12)
  fillRect(10, 23, 12, 24, 'wood_bridge');
  // Central Grand Bridge (cols 24..26)
  fillRect(24, 23, 26, 24, 'wood_bridge');
  // East Wooden Observation Pier jutting over the canal
  fillRect(38, 22, 40, 23, 'wood_dock');

  // 5. Lush Manicured Blooming Garden Hedge Perimeter
  fillRect(0, 0, COLS - 1, 0, 'hedge');
  fillRect(0, ROWS - 1, COLS - 1, ROWS - 1, 'hedge');
  fillRect(0, 0, 0, ROWS - 1, 'hedge');
  fillRect(COLS - 1, 0, COLS - 1, ROWS - 1, 'hedge');

  return tiles;
}

export const TOWN_HUB_MAP: WorldMap2D = {
  id: 'town_hub',
  title: '星屿智算中心镇',
  subtitle: '推门漫游 · 喷泉广场 · 咖啡馆 · 二手卡夜市 · 环城快轨',
  accent: '#38bdf8',
  cols: COLS,
  rows: ROWS,
  width: COLS * TILE_SIZE,
  height: ROWS * TILE_SIZE,
  tiles: buildTownTiles(),
  defaultSpawn: { x: 288, y: 344 },
  spawns: {
    default: { x: 288, y: 344 },
    home: { x: 288, y: 344 },
    starlight_cafe: { x: 1216, y: 346 },
    festival_plaza: { x: 800, y: 632 },
    street_west: { x: 1232, y: 992 },
    street_east: { x: 1232, y: 992 },
    street_frontier: { x: 1232, y: 992 },
  },
  extraColliders: [],
  buildings: [
    // 1. Player's Home Apartment (auto-upgrades to Unicorn HQ sprite at Lv3!)
    {
      id: 'bldg_home',
      artId: 'bldg_home_lv1',
      upgradedArtId: 'bldg_home_lv3',
      x: 288,
      footY: 300,
      drawW: 152,
      drawH: 152,
      collider: { x: 220, y: 236, w: 136, h: 62 },
      occlusionZone: { x: 204, y: 142, w: 168, h: 98 },
      plaque: {
        text: '温馨创业小窝',
        offsetY: -158,
        accent: '#38bdf8',
        hotspotId: 'enter_home',
      },
      nightLights: [
        { dx: -16, dy: -66, radius: 34, color: 'rgba(253, 224, 71, 0.45)' },
        { dx: 24, dy: -26, radius: 36, color: 'rgba(251, 191, 36, 0.42)' },
      ],
    },
    // 2. Starlight AI Coffee House (Northeast Corner)
    {
      id: 'bldg_cafe',
      artId: 'bldg_cafe',
      x: 1232,
      footY: 304,
      drawW: 158,
      drawH: 154,
      collider: { x: 1160, y: 240, w: 144, h: 62 },
      occlusionZone: { x: 1146, y: 146, w: 172, h: 98 },
      plaque: {
        text: '星光 AI 咖啡馆',
        offsetY: -160,
        accent: '#f59e0b',
        hotspotId: 'enter_cafe',
      },
      nightLights: [
        { dx: -26, dy: -32, radius: 42, color: 'rgba(251, 191, 36, 0.5)' },
        { dx: 30, dy: -32, radius: 42, color: 'rgba(251, 146, 60, 0.46)' },
      ],
    },
    // 3. Central Plaza Tiered Stone Fountain
    {
      id: 'bldg_fountain',
      artId: 'bldg_fountain',
      x: 800,
      footY: 590,
      drawW: 128,
      drawH: 112,
      collider: { x: 744, y: 528, w: 112, h: 58 },
      plaque: {
        text: '智算喷泉庆典广场',
        offsetY: -116,
        accent: '#34d399',
        hotspotId: 'town_festival',
      },
      nightLights: [{ dx: 0, dy: -40, radius: 52, color: 'rgba(56, 189, 248, 0.35)' }],
    },
    // 4. Huaqiangbei Secondhand GPU Street Market Stall (Southwest Waterfront)
    {
      id: 'bldg_gpu_stall',
      artId: 'bldg_gpu_stall',
      x: 352,
      footY: 944,
      drawW: 138,
      drawH: 116,
      collider: { x: 290, y: 888, w: 124, h: 52 },
      occlusionZone: { x: 278, y: 822, w: 148, h: 68 },
      plaque: {
        text: '华强北二手显卡摊',
        offsetY: -122,
        accent: '#fb923c',
        hotspotId: 'town_gpu_stall',
      },
      nightLights: [{ dx: 0, dy: -56, radius: 54, color: 'rgba(251, 146, 60, 0.5)' }],
    },
    // 5. Global Compute Exchange Clocktower (South-Center Waterfront)
    {
      id: 'bldg_exchange',
      artId: 'bldg_exchange',
      x: 784,
      footY: 958,
      drawW: 156,
      drawH: 168,
      collider: { x: 714, y: 892, w: 140, h: 64 },
      occlusionZone: { x: 702, y: 786, w: 164, h: 108 },
      plaque: {
        text: '全球智算交易所',
        offsetY: -174,
        accent: '#22d3ee',
        hotspotId: 'enter_market',
      },
      nightLights: [
        { dx: 0, dy: -32, radius: 46, color: 'rgba(253, 224, 71, 0.46)' },
        { dx: 0, dy: -116, radius: 36, color: 'rgba(52, 211, 153, 0.42)' },
      ],
    },
    // 6. Tri-District Maglev Express Station (Southeast Waterfront)
    {
      id: 'bldg_station',
      artId: 'bldg_station',
      x: 1232,
      footY: 958,
      drawW: 164,
      drawH: 150,
      collider: { x: 1156, y: 894, w: 152, h: 62 },
      occlusionZone: { x: 1144, y: 804, w: 176, h: 92 },
      plaque: {
        text: '三区跨海快轨总站',
        offsetY: -156,
        accent: '#38bdf8',
        hotspotId: 'enter_station',
      },
      nightLights: [
        { dx: 0, dy: -28, radius: 54, color: 'rgba(34, 211, 238, 0.48)' },
        { dx: 0, dy: -82, radius: 46, color: 'rgba(125, 211, 252, 0.35)' },
      ],
    },

    // Lush Sakura & Park Trees framing every neighborhood & filling open meadow expanses!
    ...[
      // Core landmark framing trees
      { id: 't_s1', artId: 'prop_sakura_tree' as const, x: 144, footY: 224 },
      { id: 't_s2', artId: 'prop_sakura_tree' as const, x: 560, footY: 232 },
      { id: 't_s3', artId: 'prop_sakura_tree' as const, x: 1036, footY: 236 },
      { id: 't_s4', artId: 'prop_sakura_tree' as const, x: 1424, footY: 288 },
      { id: 't_s5', artId: 'prop_sakura_tree' as const, x: 468, footY: 668 },
      { id: 't_s6', artId: 'prop_sakura_tree' as const, x: 1132, footY: 668 },
      { id: 't_p1', artId: 'prop_park_tree' as const, x: 160, footY: 500 },
      { id: 't_p2', artId: 'prop_park_tree' as const, x: 668, footY: 214 },
      { id: 't_p3', artId: 'prop_park_tree' as const, x: 924, footY: 214 },
      { id: 't_p4', artId: 'prop_park_tree' as const, x: 1416, footY: 560 },
      { id: 't_p5', artId: 'prop_park_tree' as const, x: 164, footY: 944 },
      { id: 't_p6', artId: 'prop_park_tree' as const, x: 584, footY: 960 },
      { id: 't_p7', artId: 'prop_park_tree' as const, x: 1004, footY: 960 },
      { id: 't_p8', artId: 'prop_park_tree' as const, x: 1444, footY: 944 },

      // Extended cozy Stardew meadow groves (NW / North Park / NE / Canal Banks / South Corners)
      { id: 't_s7', artId: 'prop_sakura_tree' as const, x: 446, footY: 212 },
      { id: 't_s8', artId: 'prop_sakura_tree' as const, x: 724, footY: 188 },
      { id: 't_s9', artId: 'prop_sakura_tree' as const, x: 876, footY: 188 },
      { id: 't_s10', artId: 'prop_sakura_tree' as const, x: 236, footY: 456 },
      { id: 't_s11', artId: 'prop_sakura_tree' as const, x: 106, footY: 672 },
      { id: 't_s12', artId: 'prop_sakura_tree' as const, x: 1480, footY: 444 },
      { id: 't_s13', artId: 'prop_sakura_tree' as const, x: 1376, footY: 684 },
      { id: 't_s14', artId: 'prop_sakura_tree' as const, x: 94, footY: 868 },
      { id: 't_s15', artId: 'prop_sakura_tree' as const, x: 478, footY: 858 },
      { id: 't_s16', artId: 'prop_sakura_tree' as const, x: 1118, footY: 858 },
      { id: 't_s17', artId: 'prop_sakura_tree' as const, x: 144, footY: 1048 },
      { id: 't_s18', artId: 'prop_sakura_tree' as const, x: 1476, footY: 1046 },
      { id: 't_p9', artId: 'prop_park_tree' as const, x: 90, footY: 344 },
      { id: 't_p10', artId: 'prop_park_tree' as const, x: 484, footY: 152 },
      { id: 't_p11', artId: 'prop_park_tree' as const, x: 1088, footY: 152 },
      { id: 't_p12', artId: 'prop_park_tree' as const, x: 1474, footY: 184 },
      { id: 't_p13', artId: 'prop_park_tree' as const, x: 92, footY: 540 },
      { id: 't_p14', artId: 'prop_park_tree' as const, x: 228, footY: 636 },
      { id: 't_p15', artId: 'prop_park_tree' as const, x: 1480, footY: 696 },
      { id: 't_p16', artId: 'prop_park_tree' as const, x: 236, footY: 842 },
      { id: 't_p17', artId: 'prop_park_tree' as const, x: 1476, footY: 856 },
      { id: 't_p18', artId: 'prop_park_tree' as const, x: 544, footY: 1054 },
      { id: 't_p19', artId: 'prop_park_tree' as const, x: 1034, footY: 1054 },
    ].map((t) => ({
      id: t.id,
      artId: t.artId,
      x: t.x,
      footY: t.footY,
      drawW: 96,
      drawH: 102,
      collider: { x: t.x - 14, y: t.footY - 14, w: 28, h: 16 },
      occlusionZone: { x: t.x - 44, y: t.footY - 96, w: 88, h: 80 },
    })),
  ],
  props: [
    // =========================================================================
    // 1. HOME COURTYARD — White-oak garden fences, flowerbeds, lamps & lawn bench
    // =========================================================================
    { id: 'fence_home_w1', kind: 'fence', x: 130, footY: 254, variant: 1 },
    { id: 'fence_home_w2', kind: 'fence', x: 130, footY: 286, variant: 1 },
    { id: 'fence_home_l1', kind: 'fence', x: 146, footY: 314, variant: 0 },
    { id: 'fence_home_l2', kind: 'fence', x: 178, footY: 314, variant: 0 },
    { id: 'fence_home_l3', kind: 'fence', x: 210, footY: 314, variant: 2 },
    { id: 'fence_home_r1', kind: 'fence', x: 366, footY: 314, variant: 2 },
    { id: 'fence_home_r2', kind: 'fence', x: 398, footY: 314, variant: 0 },
    { id: 'fb_home_l', kind: 'flowerbed', x: 196, footY: 298, variant: 0 },
    { id: 'fb_home_r', kind: 'flowerbed', x: 380, footY: 298, variant: 1 },
    { id: 'lamp_home_l', kind: 'lamp', x: 232, footY: 316 },
    { id: 'lamp_home_r', kind: 'lamp', x: 344, footY: 316 },
    { id: 'lamp_1', kind: 'lamp', x: 424, footY: 318 },
    { id: 'bench_home_lawn', kind: 'bench', x: 178, footY: 410 },
    { id: 'fb_home_lawn', kind: 'flowerbed', x: 178, footY: 432, variant: 2 },
    { id: 'sign_home', kind: 'signpost', x: 432, footY: 364 },

    // =========================================================================
    // 2. NORTH SAKURA PARK — Picket backdrop, flowerbeds & sakura rest bench
    // =========================================================================
    { id: 'fence_park_0', kind: 'fence', x: 688, footY: 148, variant: 2 },
    { id: 'fence_park_1', kind: 'fence', x: 720, footY: 148, variant: 0 },
    { id: 'fence_park_2', kind: 'fence', x: 752, footY: 148, variant: 0 },
    { id: 'fence_park_3', kind: 'fence', x: 784, footY: 148, variant: 0 },
    { id: 'fence_park_4', kind: 'fence', x: 816, footY: 148, variant: 0 },
    { id: 'fence_park_5', kind: 'fence', x: 848, footY: 148, variant: 0 },
    { id: 'fence_park_6', kind: 'fence', x: 880, footY: 148, variant: 0 },
    { id: 'fence_park_7', kind: 'fence', x: 912, footY: 148, variant: 2 },
    {
      id: 'bench_park',
      kind: 'bench',
      x: 800,
      footY: 274,
      label: '★ 樱花长椅小憩',
      accent: '#f9a8d4',
      collider: { x: 780, y: 264, w: 40, h: 12 },
    },
    { id: 'fb_park_l', kind: 'flowerbed', x: 736, footY: 274, variant: 1 },
    { id: 'fb_park_r', kind: 'flowerbed', x: 864, footY: 274, variant: 2 },
    { id: 'fb_avenue_w', kind: 'flowerbed', x: 636, footY: 310, variant: 0 },
    { id: 'fb_avenue_e', kind: 'flowerbed', x: 964, footY: 310, variant: 1 },
    { id: 'lamp_2', kind: 'lamp', x: 744, footY: 318 },
    { id: 'lamp_3', kind: 'lamp', x: 856, footY: 318 },

    // =========================================================================
    // 3. STARLIGHT CAFE PATIO — 3 Outdoor Umbrella Tables, Flowerbeds & Vending
    // =========================================================================
    { id: 'lamp_4', kind: 'lamp', x: 1112, footY: 318 },
    { id: 'fb_cafe_nw', kind: 'flowerbed', x: 1136, footY: 336, variant: 0 },
    { id: 'fb_cafe_ne', kind: 'flowerbed', x: 1326, footY: 336, variant: 2 },
    {
      id: 'vend_cafe',
      kind: 'vending',
      x: 1354,
      footY: 304,
      variant: 0,
      collider: { x: 1341, y: 290, w: 26, h: 16 },
    },
    { id: 'fence_cafe_1', kind: 'fence', x: 1388, footY: 306, variant: 0 },
    { id: 'fence_cafe_2', kind: 'fence', x: 1420, footY: 306, variant: 2 },
    {
      id: 'cafe_tbl_1',
      kind: 'cafe_table',
      x: 1142,
      footY: 416,
      variant: 0,
      collider: { x: 1124, y: 404, w: 36, h: 14 },
    },
    {
      id: 'cafe_tbl_2',
      kind: 'cafe_table',
      x: 1314,
      footY: 404,
      variant: 1,
      collider: { x: 1296, y: 392, w: 36, h: 14 },
    },
    {
      id: 'cafe_tbl_3',
      kind: 'cafe_table',
      x: 1324,
      footY: 466,
      variant: 0,
      collider: { x: 1306, y: 454, w: 36, h: 14 },
    },
    { id: 'fb_cafe_sw', kind: 'flowerbed', x: 1142, footY: 472, variant: 1 },
    { id: 'lamp_cafe_e1', kind: 'lamp', x: 1368, footY: 358 },
    { id: 'lamp_cafe_e2', kind: 'lamp', x: 1368, footY: 474 },

    // =========================================================================
    // 4. CENTRAL FOUNTAIN PLAZA — Symmetrical Flowerbeds, Benches, Lamps & Kiosks
    // (Keeps phone booth at (924, 618) & spawn (800, 632) completely unobstructed!)
    // =========================================================================
    { id: 'fb_plaza_nw', kind: 'flowerbed', x: 556, footY: 452, variant: 0 },
    { id: 'fb_plaza_ne', kind: 'flowerbed', x: 1044, footY: 452, variant: 1 },
    { id: 'fb_plaza_sw', kind: 'flowerbed', x: 556, footY: 682, variant: 2 },
    { id: 'fb_plaza_se', kind: 'flowerbed', x: 1044, footY: 682, variant: 0 },
    { id: 'fb_plaza_n1', kind: 'flowerbed', x: 696, footY: 438, variant: 1 },
    { id: 'fb_plaza_n2', kind: 'flowerbed', x: 904, footY: 438, variant: 2 },
    { id: 'fb_plaza_s1', kind: 'flowerbed', x: 696, footY: 686, variant: 0 },
    { id: 'fb_plaza_s2', kind: 'flowerbed', x: 904, footY: 686, variant: 1 },
    { id: 'lamp_5', kind: 'lamp', x: 544, footY: 468 },
    { id: 'lamp_6', kind: 'lamp', x: 1056, footY: 468 },
    { id: 'lamp_7', kind: 'lamp', x: 544, footY: 668 },
    { id: 'lamp_8', kind: 'lamp', x: 1056, footY: 668 },
    { id: 'bench_plaza_n1', kind: 'bench', x: 644, footY: 456 },
    { id: 'bench_plaza_n2', kind: 'bench', x: 956, footY: 456 },
    { id: 'bench_plaza_w', kind: 'bench', x: 632, footY: 616 },
    {
      id: 'town_bulletin',
      kind: 'bulletin',
      x: 604,
      footY: 536,
      label: '◆ 悬赏公告栏',
      accent: '#fbbf24',
      collider: { x: 586, y: 522, w: 36, h: 16 },
    },
    {
      id: 'town_arena',
      kind: 'arena_board',
      x: 996,
      footY: 536,
      label: '★ 盲测擂台赛',
      accent: '#38bdf8',
      collider: { x: 978, y: 522, w: 36, h: 16 },
    },

    // =========================================================================
    // 5. CANAL PROMENADE & OBSERVATION PIER — Benches, Flowerbeds & Bridge Lamps
    // (Keeps (592, 724) canal bank sliding corridor & bridge decks 100% open!)
    // =========================================================================
    { id: 'fb_canal_w1', kind: 'flowerbed', x: 214, footY: 718, variant: 0 },
    { id: 'fb_canal_w2', kind: 'flowerbed', x: 272, footY: 718, variant: 2 },
    { id: 'lamp_9', kind: 'lamp', x: 314, footY: 730 },
    { id: 'lamp_bridge_we', kind: 'lamp', x: 422, footY: 730 },
    {
      id: 'bench_canal_w',
      kind: 'bench',
      x: 468,
      footY: 718,
      collider: { x: 448, y: 708, w: 40, h: 12 },
    },
    {
      id: 'bench_canal',
      kind: 'bench',
      x: 640,
      footY: 716,
      label: '★ 河畔长椅听风',
      accent: '#38bdf8',
      collider: { x: 620, y: 706, w: 40, h: 12 },
    },
    { id: 'lamp_10', kind: 'lamp', x: 760, footY: 730 },
    { id: 'lamp_11', kind: 'lamp', x: 872, footY: 730 },
    { id: 'sign_bridge', kind: 'signpost', x: 896, footY: 718 },
    {
      id: 'bench_canal_e',
      kind: 'bench',
      x: 976,
      footY: 716,
      collider: { x: 956, y: 706, w: 40, h: 12 },
    },
    { id: 'fb_canal_e1', kind: 'flowerbed', x: 1088, footY: 718, variant: 1 },
    // East Wooden Observation Pier lanterns & lookout bench
    { id: 'lamp_pier_l', kind: 'lamp', x: 1222, footY: 722 },
    { id: 'lamp_pier_r', kind: 'lamp', x: 1306, footY: 722 },
    { id: 'bench_pier', kind: 'bench', x: 1264, footY: 720 },
    // South canal embankment lamps, flowerbeds & overlook benches
    { id: 'lamp_bridge_sw1', kind: 'lamp', x: 314, footY: 818 },
    { id: 'lamp_bridge_sw2', kind: 'lamp', x: 422, footY: 818 },
    {
      id: 'bench_canal_sw',
      kind: 'bench',
      x: 556,
      footY: 830,
      collider: { x: 536, y: 820, w: 40, h: 12 },
    },
    { id: 'fb_canal_s1', kind: 'flowerbed', x: 694, footY: 828, variant: 0 },
    { id: 'lamp_bridge_se1', kind: 'lamp', x: 760, footY: 818 },
    { id: 'lamp_bridge_se2', kind: 'lamp', x: 872, footY: 818 },
    { id: 'fb_canal_s2', kind: 'flowerbed', x: 938, footY: 828, variant: 2 },
    {
      id: 'bench_canal_se',
      kind: 'bench',
      x: 1036,
      footY: 830,
      collider: { x: 1016, y: 820, w: 40, h: 12 },
    },

    // =========================================================================
    // 6. HUAQIANGBEI GPU STALL, GLOBAL EXCHANGE & MAGLEV STATION FORECOURTS
    // =========================================================================
    // Huaqiangbei Stall hardware crates, cyber vending & warm market lamps
    { id: 'lamp_gpu_l', kind: 'lamp', x: 244, footY: 906 },
    { id: 'lamp_gpu_r', kind: 'lamp', x: 466, footY: 906 },
    {
      id: 'crates_gpu_1',
      kind: 'crates',
      x: 258,
      footY: 924,
      variant: 0,
      collider: { x: 241, y: 910, w: 34, h: 14 },
    },
    {
      id: 'crates_gpu_2',
      kind: 'crates',
      x: 266,
      footY: 954,
      variant: 1,
      collider: { x: 249, y: 940, w: 34, h: 14 },
    },
    {
      id: 'crates_gpu_3',
      kind: 'crates',
      x: 444,
      footY: 926,
      variant: 1,
      collider: { x: 427, y: 912, w: 34, h: 14 },
    },
    {
      id: 'crates_gpu_4',
      kind: 'crates',
      x: 454,
      footY: 954,
      variant: 0,
      collider: { x: 437, y: 940, w: 34, h: 14 },
    },
    {
      id: 'vend_gpu',
      kind: 'vending',
      x: 494,
      footY: 922,
      variant: 1,
      collider: { x: 481, y: 908, w: 26, h: 16 },
    },
    { id: 'sign_gpu', kind: 'signpost', x: 470, footY: 1004 },

    // Global Compute Exchange forecourt dressing
    { id: 'fb_exch_l', kind: 'flowerbed', x: 684, footY: 952, variant: 0 },
    { id: 'fb_exch_r', kind: 'flowerbed', x: 884, footY: 952, variant: 1 },
    { id: 'lamp_exch_l', kind: 'lamp', x: 664, footY: 964 },
    { id: 'lamp_exch_r', kind: 'lamp', x: 904, footY: 964 },
    { id: 'bench_exch', kind: 'bench', x: 650, footY: 1024 },

    // Tri-District Maglev Station forecourt dressing (keeps (1232, 980..992) wide open!)
    {
      id: 'vend_station',
      kind: 'vending',
      x: 1112,
      footY: 940,
      variant: 0,
      collider: { x: 1099, y: 926, w: 26, h: 16 },
    },
    { id: 'lamp_12', kind: 'lamp', x: 1126, footY: 984 },
    { id: 'lamp_sta_r', kind: 'lamp', x: 1354, footY: 952 },
    { id: 'sign_station', kind: 'signpost', x: 1342, footY: 964 },
    { id: 'bench_station', kind: 'bench', x: 1358, footY: 1004 },
    { id: 'fb_sta_l', kind: 'flowerbed', x: 1116, footY: 1024, variant: 2 },
    { id: 'fb_sta_r', kind: 'flowerbed', x: 1348, footY: 1024, variant: 0 },
  ],
  roamers: [
    {
      id: 'roam_vc',
      spriteId: 'client_ceo',
      name: '小镇创投人',
      accent: '#38bdf8',
      speedPxPerSec: 26,
      waypoints: [
        { x: 560, y: 486 },
        { x: 1030, y: 486 },
        { x: 1030, y: 650 },
        { x: 560, y: 650 },
      ],
      quotes: [
        '往南过石桥就是全球智算交易所和三区快轨站！',
        '西南角华强北二手显卡摊每周都有便宜算力配件可淘~',
      ],
    },
    {
      id: 'roam_jensen',
      spriteId: 'npc_jensen',
      name: '皮衣老黄',
      accent: '#84cc16',
      speedPxPerSec: 22,
      waypoints: [
        { x: 356, y: 356 },
        { x: 356, y: 840 },
        { x: 356, y: 970 },
        { x: 500, y: 970 },
        { x: 356, y: 970 },
        { x: 356, y: 600 },
      ],
      quotes: [
        '来华强北二手摊逛一圈，看看 4090 的行情有没有松动！',
        '算力就像电力，过桥去交易所就能实时盯盘。',
      ],
    },
    {
      id: 'roam_liang',
      spriteId: 'npc_deepseek',
      name: '量化梁总',
      accent: '#60a5fa',
      speedPxPerSec: 20,
      waypoints: [
        { x: 800, y: 344 },
        { x: 1180, y: 344 },
        { x: 1240, y: 540 },
        { x: 880, y: 540 },
      ],
      quotes: [
        '星光咖啡馆的手冲配河畔微风，最适合琢磨稀疏架构。',
        '草丛和运河边偶尔能捡到大家落下的算力芯片与笔记哦。',
      ],
    },
  ],
  pickups: [
    {
      id: 'hub_north_chip',
      x: 612,
      y: 256,
      kind: 'chip',
      title: 'FP8 算力残片',
      rewardCredits: 25,
      rewardStamina: 0,
      tip: '在樱花树下捡到一枚高精度 FP8 算力芯片（+25⚡）！',
    },
    {
      id: 'hub_cafe_bean',
      x: 1384,
      y: 416,
      kind: 'coffee_bean',
      title: '特调咖啡豆',
      rewardCredits: 10,
      rewardStamina: 15,
      tip: '在咖啡馆侧院拾到一袋香醇咖啡豆（+15 精力 & +10⚡）！',
    },
    {
      id: 'hub_canal_paper',
      x: 520,
      y: 702,
      kind: 'paper',
      title: 'Attention 手稿残页',
      rewardCredits: 30,
      rewardStamina: 0,
      tip: '在运河岸石阶旁读到一页珍贵论文手稿（+30⚡）！',
    },
    {
      id: 'hub_alley_gpu',
      x: 224,
      y: 992,
      kind: 'gpu_scrap',
      title: '二手显卡散热硅脂',
      rewardCredits: 20,
      rewardStamina: 8,
      tip: '在华强北夜市墙角淘到全新导热硅脂（+20⚡ & +8 精力）！',
    },
  ],
  portals: [
    {
      id: 'enter_home',
      x: 288,
      y: 306,
      rx: 34,
      ry: 20,
      clickBox: { left: 228, right: 348, top: 158, bottom: 302 },
      maxAutoTriggerDist: 140,
      label: '🏠 推门回到 温馨创业小窝',
      accent: '#38bdf8',
      kind: 'scene',
      targetScene: 'home',
    },
    {
      id: 'enter_cafe',
      x: 1216,
      y: 310,
      rx: 36,
      ry: 20,
      clickBox: { left: 1164, right: 1300, top: 160, bottom: 306 },
      maxAutoTriggerDist: 140,
      label: '☕ 推门进入 星光 AI 咖啡馆（全员夜谈 / 礼物）',
      accent: '#f59e0b',
      kind: 'scene',
      targetScene: 'starlight_cafe',
    },
    {
      id: 'town_festival',
      x: 800,
      y: 604,
      rx: 56,
      ry: 24,
      clickBox: { left: 742, right: 858, top: 484, bottom: 590 },
      maxAutoTriggerDist: 150,
      label: '⛲ 查看 智算喷泉庆典广场（季度节日津贴）',
      accent: '#34d399',
      kind: 'festival',
    },
    {
      id: 'town_bulletin',
      x: 604,
      y: 548,
      rx: 30,
      ry: 20,
      clickBox: { left: 576, right: 632, top: 486, bottom: 540 },
      maxAutoTriggerDist: 140,
      label: '📋 查看 智算小镇悬赏公告栏',
      accent: '#fbbf24',
      kind: 'bulletin',
    },
    {
      id: 'town_arena',
      x: 996,
      y: 548,
      rx: 30,
      ry: 20,
      clickBox: { left: 968, right: 1024, top: 486, bottom: 540 },
      maxAutoTriggerDist: 140,
      label: '⚔️ 进入 智算盲测擂台赛',
      accent: '#38bdf8',
      kind: 'arena',
    },
    {
      id: 'town_gpu_stall',
      x: 352,
      y: 954,
      rx: 42,
      ry: 22,
      clickBox: { left: 292, right: 412, top: 834, bottom: 946 },
      maxAutoTriggerDist: 140,
      label: '🛠️ 逛逛 华强北二手显卡摊（淘特价硬件与算力券）',
      accent: '#fb923c',
      kind: 'gpu_stall',
    },
    {
      id: 'enter_market',
      x: 784,
      y: 966,
      rx: 42,
      ry: 22,
      clickBox: { left: 716, right: 852, top: 794, bottom: 958 },
      maxAutoTriggerDist: 150,
      label: '📈 走进 全球智算交易所（多空股票 / GPU 期货 / IPO）',
      accent: '#22d3ee',
      kind: 'market',
    },
    {
      id: 'enter_station',
      x: 1232,
      y: 966,
      rx: 46,
      ry: 22,
      clickBox: { left: 1160, right: 1304, top: 812, bottom: 958 },
      maxAutoTriggerDist: 150,
      label: '🚄 进入 三区跨海快轨总站（打开全球智算群岛大地图）',
      accent: '#38bdf8',
      kind: 'map',
    },
    {
      id: 'bench_park',
      x: 800,
      y: 286,
      rx: 28,
      ry: 16,
      clickBox: { left: 778, right: 822, top: 256, bottom: 280 },
      maxAutoTriggerDist: 110,
      label: '🌸 在樱花长椅小憩一下（恢复少量精力）',
      accent: '#f9a8d4',
      kind: 'bench_chat',
    },
    {
      id: 'bench_canal',
      x: 640,
      y: 724,
      rx: 28,
      ry: 16,
      clickBox: { left: 618, right: 662, top: 698, bottom: 722 },
      maxAutoTriggerDist: 110,
      label: '🌊 在运河长椅吹吹风（触发 AI 灵感顿悟）',
      accent: '#38bdf8',
      kind: 'bench_chat',
    },
    {
      id: 'town_dungeon_rift',
      x: 1264,
      y: 560,
      rx: 38,
      ry: 24,
      clickBox: { left: 1222, right: 1306, top: 472, bottom: 568 },
      maxAutoTriggerDist: 145,
      label: '⚔️ 踏入 算力裂隙地下城（4大职业 / 14大厂神装 / 阵营战）',
      accent: '#c084fc',
      kind: 'dungeon',
    },
  ],
};
