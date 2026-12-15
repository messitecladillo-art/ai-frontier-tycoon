import type { CompanyId } from '@/engine/game/types';
import { COMPANY_SCENES } from '@/engine/game/worldData';
import {
  TILE_SIZE,
  type BuildingArtId,
  type DistrictMapId,
  type MapBuildingEntity,
  type MapPortalHotspot,
  type TileKind,
  type WorldMap2D,
  type WorldMapData,
} from '../tilemapTypes';

const COLS = 50;
const ROWS = 30;
const MAP_W = COLS * TILE_SIZE; // 1600
const MAP_H = ROWS * TILE_SIZE; // 960

function createTileBuilder() {
  const tiles: TileKind[] = new Array<TileKind>(COLS * ROWS).fill('grass');
  const fillRect = (c0: number, r0: number, c1: number, r1: number, kind: TileKind) => {
    for (let r = Math.max(0, r0); r <= Math.min(ROWS - 1, r1); r++) {
      for (let c = Math.max(0, c0); c <= Math.min(COLS - 1, c1); c++) {
        tiles[r * COLS + c] = kind;
      }
    }
  };
  const setTile = (c: number, r: number, kind: TileKind) => {
    if (c >= 0 && c < COLS && r >= 0 && r < ROWS) {
      tiles[r * COLS + c] = kind;
    }
  };
  const addPerimeterHedge = () => {
    fillRect(0, 0, COLS - 1, 0, 'hedge');
    fillRect(0, ROWS - 1, COLS - 1, ROWS - 1, 'hedge');
    fillRect(0, 0, 0, ROWS - 1, 'hedge');
    fillRect(COLS - 1, 0, COLS - 1, ROWS - 1, 'hedge');
  };
  return { tiles, fillRect, setTile, addPerimeterHedge };
}

interface HqSpec {
  companyId: CompanyId;
  artId: Extract<BuildingArtId, 'hq_silicon' | 'hq_jiangnan' | 'hq_frontier'>;
  x: number;
  footY: number;
  brandBadge: string;
  brandGlyph: string;
}

function buildHqEntityAndPortal(spec: HqSpec): {
  building: MapBuildingEntity;
  portal: MapPortalHotspot;
  spawn: { x: number; y: number };
} {
  const comp = COMPANY_SCENES[spec.companyId];
  const dims =
    spec.artId === 'hq_silicon'
      ? { drawW: 166, drawH: 152, colW: 148, occW: 168, occH: 94 }
      : spec.artId === 'hq_jiangnan'
        ? { drawW: 158, drawH: 156, colW: 140, occW: 160, occH: 98 }
        : { drawW: 162, drawH: 160, colW: 144, occW: 164, occH: 102 };

  const hotspotId = `enter_${spec.companyId}`;
  const halfColW = Math.round(dims.colW / 2);
  const halfOccW = Math.round(dims.occW / 2);

  const nightLights =
    spec.artId === 'hq_silicon'
      ? [
          { dx: -44, dy: -46, radius: 42, color: 'rgba(125, 211, 252, 0.36)' },
          { dx: 44, dy: -46, radius: 42, color: 'rgba(125, 211, 252, 0.36)' },
          { dx: 0, dy: -102, radius: 38, color: 'rgba(253, 224, 71, 0.28)' },
        ]
      : spec.artId === 'hq_jiangnan'
        ? [
            { dx: -54, dy: -34, radius: 34, color: 'rgba(251, 146, 60, 0.52)' },
            { dx: 54, dy: -34, radius: 34, color: 'rgba(251, 146, 60, 0.52)' },
            { dx: -36, dy: -82, radius: 30, color: 'rgba(253, 224, 71, 0.44)' },
            { dx: 36, dy: -82, radius: 30, color: 'rgba(253, 224, 71, 0.44)' },
          ]
        : [
            { dx: -24, dy: -26, radius: 34, color: 'rgba(253, 224, 71, 0.52)' },
            { dx: 24, dy: -26, radius: 34, color: 'rgba(253, 224, 71, 0.52)' },
            { dx: -44, dy: -66, radius: 34, color: 'rgba(251, 191, 36, 0.38)' },
            { dx: 44, dy: -66, radius: 34, color: 'rgba(251, 191, 36, 0.38)' },
            { dx: 0, dy: -130, radius: 42, color: 'rgba(192, 132, 252, 0.36)' },
          ];

  const building: MapBuildingEntity = {
    id: `bldg_${spec.companyId}`,
    artId: spec.artId,
    x: spec.x,
    footY: spec.footY,
    drawW: dims.drawW,
    drawH: dims.drawH,
    collider: {
      x: spec.x - halfColW,
      y: spec.footY - 62,
      w: dims.colW,
      h: 60,
    },
    occlusionZone: {
      x: spec.x - halfOccW,
      y: spec.footY - dims.drawH - 2,
      w: dims.occW,
      h: dims.occH,
    },
    brandBadge: spec.brandBadge,
    brandColor: comp.accentColor,
    brandGlyph: spec.brandGlyph,
    brandHotspotId: hotspotId,
    nightLights,
  };

  const portal: MapPortalHotspot = {
    id: hotspotId,
    x: spec.x,
    y: spec.footY + 16,
    rx: 38,
    ry: 20,
    clickBox: {
      left: spec.x - halfColW - 2,
      right: spec.x + halfColW + 2,
      top: spec.footY - dims.drawH + 2,
      bottom: spec.footY + 4,
    },
    maxAutoTriggerDist: 150,
    label: `🏢 推门拜访 ${comp.name}（${comp.npcName} · ${comp.shortName}）`,
    accent: comp.accentColor,
    kind: 'scene',
    targetScene: spec.companyId,
  };

  return {
    building,
    portal,
    spawn: { x: spec.x, y: spec.footY + 40 },
  };
}

function makeTreeEntities(
  trees: ReadonlyArray<{ id: string; artId: 'prop_sakura_tree' | 'prop_park_tree'; x: number; footY: number }>
): MapBuildingEntity[] {
  return trees.map((t) => ({
    id: t.id,
    artId: t.artId,
    x: t.x,
    footY: t.footY,
    drawW: 96,
    drawH: 102,
    collider: { x: t.x - 14, y: t.footY - 14, w: 28, h: 16 },
    occlusionZone: { x: t.x - 44, y: t.footY - 96, w: 88, h: 80 },
  }));
}

// =============================================================================
// 1. WEST DISTRICT — 西区 · 硅谷算力半岛 (`street_west`, 50x30 = 1600x960)
// =============================================================================
function buildWestDistrictTiles(): TileKind[] {
  const { tiles, fillRect, setTile, addPerimeterHedge } = createTileBuilder();

  // Sunlit California meadow lawns across all four campus quadrants
  fillRect(2, 2, 47, 8, 'flower_grass');
  fillRect(2, 12, 17, 15, 'flower_grass');
  fillRect(32, 12, 47, 15, 'flower_grass');
  fillRect(2, 21, 13, 27, 'flower_grass');
  fillRect(36, 21, 47, 27, 'flower_grass');

  // North Sunlit Silicon Boulevard (NVIDIA <-> OpenAI <-> Anthropic)
  fillRect(4, 9, 45, 11, 'cobble');
  // Grand limestone entrance aprons beneath the 3 north HQs
  fillRect(10, 8, 15, 10, 'plaza_stone');
  fillRect(22, 8, 27, 10, 'plaza_stone');
  fillRect(34, 8, 39, 10, 'plaza_stone');

  // West Maglev Express Forecourt + North-South West Connector Lane
  fillRect(3, 17, 11, 20, 'plaza_stone');
  setTile(3, 17, 'flower_grass');
  setTile(11, 17, 'flower_grass');
  fillRect(5, 10, 7, 26, 'cobble');

  // Central California Tech Quad & Fountain Square (chamfered octagonal stone quad)
  fillRect(18, 13, 31, 20, 'plaza_stone');
  setTile(18, 13, 'flower_grass');
  setTile(31, 13, 'flower_grass');
  setTile(18, 20, 'flower_grass');
  setTile(31, 20, 'flower_grass');
  // North-South & East-West campus walkways radiating from the Central Tech Quad
  fillRect(24, 10, 25, 26, 'cobble');
  fillRect(8, 17, 45, 18, 'cobble');

  // East Outdoor Compute Dungeon Rift Stone Terrace
  fillRect(41, 15, 46, 20, 'plaza_stone');
  setTile(41, 15, 'flower_grass');
  setTile(46, 15, 'flower_grass');
  setTile(41, 20, 'flower_grass');
  setTile(46, 20, 'flower_grass');

  // South Campus Row Promenade (DeepMind <-> Meta × HF) + Vertical Connectors
  fillRect(5, 25, 44, 27, 'cobble');
  fillRect(14, 25, 19, 27, 'plaza_stone');
  fillRect(30, 25, 35, 27, 'plaza_stone');
  fillRect(16, 18, 17, 25, 'cobble');
  fillRect(32, 18, 33, 25, 'cobble');
  fillRect(42, 19, 44, 26, 'cobble');

  addPerimeterHedge();
  return tiles;
}

const westNvidia = buildHqEntityAndPortal({
  companyId: 'nvidia',
  artId: 'hq_silicon',
  x: 416,
  footY: 264,
  brandBadge: 'NVIDIA · 绿厂算力',
  brandGlyph: 'GPU',
});
const westOpenai = buildHqEntityAndPortal({
  companyId: 'openai',
  artId: 'hq_silicon',
  x: 800,
  footY: 264,
  brandBadge: 'OpenAI · 星门大厦',
  brandGlyph: 'o3',
});
const westAnthropic = buildHqEntityAndPortal({
  companyId: 'anthropic',
  artId: 'hq_silicon',
  x: 1184,
  footY: 264,
  brandBadge: 'Anthropic · 宪章书房',
  brandGlyph: 'MCP',
});
const westDeepmind = buildHqEntityAndPortal({
  companyId: 'deepmind',
  artId: 'hq_silicon',
  x: 544,
  footY: 812,
  brandBadge: 'DeepMind · 深思双子塔',
  brandGlyph: 'GEM',
});
const westMeta = buildHqEntityAndPortal({
  companyId: 'meta_hf',
  artId: 'hq_silicon',
  x: 1056,
  footY: 812,
  brandBadge: 'Meta · 羊驼开源',
  brandGlyph: 'OSS',
});

export const WEST_DISTRICT_MAP: WorldMap2D = {
  id: 'street_west',
  regionalTheme: 'silicon',
  title: '西区 · 硅谷算力半岛',
  subtitle: '绿厂算力 · 星门大厦 · 宪章书房 · 深思双子塔 · 羊驼开源',
  accent: '#76b900',
  cols: COLS,
  rows: ROWS,
  width: MAP_W,
  height: MAP_H,
  tiles: buildWestDistrictTiles(),
  defaultSpawn: { x: 192, y: 616 },
  spawns: {
    default: { x: 192, y: 616 },
    maglev: { x: 192, y: 616 },
    town_hub: { x: 192, y: 616 },
    nvidia: westNvidia.spawn,
    openai: westOpenai.spawn,
    anthropic: westAnthropic.spawn,
    deepmind: westDeepmind.spawn,
    meta_hf: westMeta.spawn,
  },
  extraColliders: [],
  buildings: [
    westNvidia.building,
    westOpenai.building,
    westAnthropic.building,
    westDeepmind.building,
    westMeta.building,
    // West Maglev Return Station
    {
      id: 'bldg_west_station',
      artId: 'bldg_station',
      x: 192,
      footY: 560,
      drawW: 156,
      drawH: 144,
      collider: { x: 124, y: 500, w: 136, h: 58 },
      occlusionZone: { x: 114, y: 414, w: 156, h: 88 },
      plaque: {
        text: '硅谷快轨站 · 返回中心镇',
        offsetY: -150,
        accent: '#38bdf8',
        hotspotId: 'maglev_station',
      },
      nightLights: [
        { dx: 0, dy: -28, radius: 52, color: 'rgba(34, 211, 238, 0.46)' },
        { dx: 0, dy: -78, radius: 42, color: 'rgba(125, 211, 252, 0.34)' },
      ],
    },
    // Central California Tech Quad Fountain
    {
      id: 'bldg_west_fountain',
      artId: 'bldg_fountain',
      x: 800,
      footY: 568,
      drawW: 120,
      drawH: 104,
      collider: { x: 748, y: 516, w: 104, h: 50 },
      plaque: {
        text: '硅谷算力喷泉中庭',
        offsetY: -110,
        accent: '#76b900',
      },
      nightLights: [{ dx: 0, dy: -38, radius: 54, color: 'rgba(56, 189, 248, 0.38)' }],
    },
    // Lush California Park & Sakura Trees framing every HQ campus & lawn quad
    ...makeTreeEntities([
      { id: 'wt_p1', artId: 'prop_park_tree', x: 118, footY: 224 },
      { id: 'wt_s1', artId: 'prop_sakura_tree', x: 236, footY: 232 },
      { id: 'wt_p2', artId: 'prop_park_tree', x: 608, footY: 218 },
      { id: 'wt_s2', artId: 'prop_sakura_tree', x: 992, footY: 218 },
      { id: 'wt_p3', artId: 'prop_park_tree', x: 1388, footY: 232 },
      { id: 'wt_s3', artId: 'prop_sakura_tree', x: 1476, footY: 280 },
      { id: 'wt_p4', artId: 'prop_park_tree', x: 432, footY: 468 },
      { id: 'wt_s4', artId: 'prop_sakura_tree', x: 520, footY: 454 },
      { id: 'wt_s5', artId: 'prop_sakura_tree', x: 1084, footY: 454 },
      { id: 'wt_p5', artId: 'prop_park_tree', x: 1184, footY: 468 },
      { id: 'wt_p6', artId: 'prop_park_tree', x: 116, footY: 736 },
      { id: 'wt_s6', artId: 'prop_sakura_tree', x: 344, footY: 748 },
      { id: 'wt_p7', artId: 'prop_park_tree', x: 800, footY: 742 },
      { id: 'wt_s7', artId: 'prop_sakura_tree', x: 1240, footY: 748 },
      { id: 'wt_p8', artId: 'prop_park_tree', x: 1476, footY: 740 },
      { id: 'wt_s8', artId: 'prop_sakura_tree', x: 120, footY: 880 },
      { id: 'wt_p9', artId: 'prop_park_tree', x: 1480, footY: 876 },
    ]),
  ],
  props: [
    // Stacked GPU shipping crates flanking NVIDIA HQ
    {
      id: 'w_crates_nv1',
      kind: 'crates',
      x: 296,
      footY: 256,
      variant: 0,
      collider: { x: 279, y: 242, w: 34, h: 14 },
    },
    {
      id: 'w_crates_nv2',
      kind: 'crates',
      x: 316,
      footY: 276,
      variant: 1,
      collider: { x: 299, y: 262, w: 34, h: 14 },
    },
    {
      id: 'w_crates_nv3',
      kind: 'crates',
      x: 520,
      footY: 256,
      variant: 1,
      collider: { x: 503, y: 242, w: 34, h: 14 },
    },
    {
      id: 'w_crates_nv4',
      kind: 'crates',
      x: 540,
      footY: 276,
      variant: 0,
      collider: { x: 523, y: 262, w: 34, h: 14 },
    },
    // North boulevard architectural flowerbeds, lamps & vending machines
    { id: 'w_lamp_n1', kind: 'lamp', x: 332, footY: 296 },
    { id: 'w_lamp_n2', kind: 'lamp', x: 504, footY: 296 },
    { id: 'w_lamp_n3', kind: 'lamp', x: 704, footY: 296 },
    { id: 'w_lamp_n4', kind: 'lamp', x: 896, footY: 296 },
    { id: 'w_lamp_n5', kind: 'lamp', x: 1088, footY: 296 },
    { id: 'w_lamp_n6', kind: 'lamp', x: 1280, footY: 296 },
    { id: 'w_fb_n1', kind: 'flowerbed', x: 644, footY: 278, variant: 0 },
    { id: 'w_fb_n2', kind: 'flowerbed', x: 956, footY: 278, variant: 1 },
    { id: 'w_fb_n3', kind: 'flowerbed', x: 1326, footY: 278, variant: 2 },
    {
      id: 'w_vend_openai',
      kind: 'vending',
      x: 912,
      footY: 266,
      variant: 1,
      collider: { x: 899, y: 252, w: 26, h: 16 },
    },
    { id: 'w_fence_a1', kind: 'fence', x: 1296, footY: 264, variant: 0 },
    { id: 'w_fence_a2', kind: 'fence', x: 1328, footY: 264, variant: 2 },
    { id: 'w_sign_north', kind: 'signpost', x: 268, footY: 312 },

    // West Maglev Station forecourt & Interactive Map Switcher Terminal
    {
      id: 'map_terminal',
      kind: 'arena_board',
      x: 312,
      footY: 548,
      label: '🗺️ 三区快轨航图终端',
      accent: '#38bdf8',
      collider: { x: 294, y: 534, w: 36, h: 16 },
    },
    {
      id: 'w_vend_sta',
      kind: 'vending',
      x: 104,
      footY: 562,
      variant: 0,
      collider: { x: 91, y: 548, w: 26, h: 16 },
    },
    { id: 'w_lamp_sta_l', kind: 'lamp', x: 112, footY: 604 },
    { id: 'w_lamp_sta_r', kind: 'lamp', x: 276, footY: 604 },
    { id: 'w_fb_sta', kind: 'flowerbed', x: 114, footY: 648, variant: 1 },

    // Central California Fountain Tech Quad — 4 Cafe Umbrella Tables, Benches, Lamps & Flowerbeds
    { id: 'w_lamp_q1', kind: 'lamp', x: 620, footY: 446 },
    { id: 'w_lamp_q2', kind: 'lamp', x: 980, footY: 446 },
    { id: 'w_lamp_q3', kind: 'lamp', x: 620, footY: 644 },
    { id: 'w_lamp_q4', kind: 'lamp', x: 980, footY: 644 },
    { id: 'w_fb_q1', kind: 'flowerbed', x: 704, footY: 440, variant: 0 },
    { id: 'w_fb_q2', kind: 'flowerbed', x: 896, footY: 440, variant: 2 },
    { id: 'w_fb_q3', kind: 'flowerbed', x: 704, footY: 650, variant: 1 },
    { id: 'w_fb_q4', kind: 'flowerbed', x: 896, footY: 650, variant: 0 },
    {
      id: 'w_cafe_1',
      kind: 'cafe_table',
      x: 652,
      footY: 492,
      variant: 0,
      collider: { x: 634, y: 480, w: 36, h: 14 },
    },
    {
      id: 'w_cafe_2',
      kind: 'cafe_table',
      x: 948,
      footY: 492,
      variant: 1,
      collider: { x: 930, y: 480, w: 36, h: 14 },
    },
    {
      id: 'w_cafe_3',
      kind: 'cafe_table',
      x: 652,
      footY: 624,
      variant: 1,
      collider: { x: 634, y: 612, w: 36, h: 14 },
    },
    {
      id: 'w_cafe_4',
      kind: 'cafe_table',
      x: 948,
      footY: 624,
      variant: 0,
      collider: { x: 930, y: 612, w: 36, h: 14 },
    },
    {
      id: 'bench_silicon_quad',
      kind: 'bench',
      x: 800,
      footY: 454,
      label: '☕ 硅谷中庭阳光长椅',
      accent: '#76b900',
      collider: { x: 780, y: 444, w: 40, h: 12 },
    },

    // East Dungeon Rift Terrace Lamps & Server Crates
    { id: 'w_lamp_r1', kind: 'lamp', x: 1332, footY: 506 },
    { id: 'w_lamp_r2', kind: 'lamp', x: 1476, footY: 506 },
    { id: 'w_lamp_r3', kind: 'lamp', x: 1332, footY: 642 },
    { id: 'w_lamp_r4', kind: 'lamp', x: 1476, footY: 642 },
    {
      id: 'w_crates_r1',
      kind: 'crates',
      x: 1468,
      footY: 552,
      variant: 1,
      collider: { x: 1451, y: 538, w: 34, h: 14 },
    },

    // South Campus Promenade (DeepMind & Meta × HF) Lamps, Benches & Flowerbeds
    { id: 'w_lamp_s1', kind: 'lamp', x: 452, footY: 836 },
    { id: 'w_lamp_s2', kind: 'lamp', x: 636, footY: 836 },
    { id: 'w_lamp_s3', kind: 'lamp', x: 964, footY: 836 },
    { id: 'w_lamp_s4', kind: 'lamp', x: 1148, footY: 836 },
    { id: 'w_fb_s1', kind: 'flowerbed', x: 424, footY: 816, variant: 1 },
    { id: 'w_fb_s2', kind: 'flowerbed', x: 668, footY: 816, variant: 0 },
    { id: 'w_fb_s3', kind: 'flowerbed', x: 932, footY: 816, variant: 2 },
    { id: 'w_fb_s4', kind: 'flowerbed', x: 1176, footY: 816, variant: 1 },
    { id: 'w_bench_s', kind: 'bench', x: 800, footY: 822 },
  ],
  roamers: [
    {
      id: 'roam_west_jensen',
      spriteId: COMPANY_SCENES.nvidia.npcSprite,
      name: COMPANY_SCENES.nvidia.npcName,
      accent: COMPANY_SCENES.nvidia.accentColor,
      speedPxPerSec: 22,
      waypoints: [
        { x: 344, y: 326 },
        { x: 492, y: 326 },
        { x: 492, y: 360 },
        { x: 344, y: 360 },
      ],
      quotes: [
        '显卡买得越多，单位算力省得越多！进绿厂看看新卡吧~',
        '门外刚卸货一排液冷 GPU 机柜，带宽直接拉满！',
      ],
    },
    {
      id: 'roam_west_sam',
      spriteId: COMPANY_SCENES.openai.npcSprite,
      name: COMPANY_SCENES.openai.npcName,
      accent: COMPANY_SCENES.openai.accentColor,
      speedPxPerSec: 21,
      waypoints: [
        { x: 720, y: 326 },
        { x: 880, y: 326 },
        { x: 880, y: 360 },
        { x: 720, y: 360 },
      ],
      quotes: [
        '星门大厦刚放出一批开发者体验积分，别忘了推门来领！',
        '好的提示词架构，能让推理模型立刻脱胎换骨。',
      ],
    },
    {
      id: 'roam_west_dario',
      spriteId: COMPANY_SCENES.anthropic.npcSprite,
      name: COMPANY_SCENES.anthropic.npcName,
      accent: COMPANY_SCENES.anthropic.accentColor,
      speedPxPerSec: 20,
      waypoints: [
        { x: 1104, y: 326 },
        { x: 1264, y: 326 },
        { x: 1264, y: 360 },
        { x: 1104, y: 360 },
      ],
      quotes: [
        'MCP 工具协议像 USB-C 一样统一了外设，但安全护栏绝不能省。',
        '欢迎来宪章书房聊聊企业级防越狱对齐方案。',
      ],
    },
    {
      id: 'roam_west_demis',
      spriteId: COMPANY_SCENES.deepmind.npcSprite,
      name: COMPANY_SCENES.deepmind.npcName,
      accent: COMPANY_SCENES.deepmind.accentColor,
      speedPxPerSec: 20,
      waypoints: [
        { x: 464, y: 862 },
        { x: 624, y: 862 },
        { x: 624, y: 886 },
        { x: 464, y: 886 },
      ],
      quotes: [
        '从 Attention 论文到原生多模态，智能的边界还在不断扩展。',
        '中庭喷泉的阳光真不错，适合构思百万上下文新架构。',
      ],
    },
    {
      id: 'roam_west_zuck',
      spriteId: COMPANY_SCENES.meta_hf.npcSprite,
      name: COMPANY_SCENES.meta_hf.npcName,
      accent: COMPANY_SCENES.meta_hf.accentColor,
      speedPxPerSec: 23,
      waypoints: [
        { x: 976, y: 862 },
        { x: 1136, y: 862 },
        { x: 1136, y: 886 },
        { x: 976, y: 886 },
      ],
      quotes: [
        '开源权重免费开放下载，插上本地显卡就能告别 API 过路费！',
        '东边那道硅谷算力裂隙里藏着不少硬核芯片掉落哦。',
      ],
    },
  ],
  pickups: [
    {
      id: 'west_nv_chip',
      x: 336,
      y: 344,
      kind: 'chip',
      title: 'H200 显存硅片',
      rewardCredits: 30,
      rewardStamina: 0,
      tip: '在绿厂算力大道拾到一枚高带宽显存硅片（+30⚡）！',
    },
    {
      id: 'west_quad_bean',
      x: 716,
      y: 564,
      kind: 'coffee_bean',
      title: '帕洛阿尔托手冲豆',
      rewardCredits: 12,
      rewardStamina: 15,
      tip: '在硅谷中庭咖啡座拾到一包精品咖啡豆（+15 精力 & +12⚡）！',
    },
    {
      id: 'west_dm_paper',
      x: 688,
      y: 864,
      kind: 'paper',
      title: 'Attention 原始影印稿',
      rewardCredits: 32,
      rewardStamina: 0,
      tip: '在深思双子塔前读到珍贵注意力机制手稿（+32⚡）！',
    },
    {
      id: 'west_rift_scrap',
      x: 1320,
      y: 576,
      kind: 'gpu_scrap',
      title: '液冷超频散热模组',
      rewardCredits: 25,
      rewardStamina: 8,
      tip: '在硅谷算力裂隙外侧捡到崭新液冷模组（+25⚡ & +8 精力）！',
    },
  ],
  portals: [
    westNvidia.portal,
    westOpenai.portal,
    westAnthropic.portal,
    westDeepmind.portal,
    westMeta.portal,
    {
      id: 'maglev_station',
      x: 192,
      y: 578,
      rx: 44,
      ry: 22,
      clickBox: { left: 122, right: 262, top: 416, bottom: 562 },
      maxAutoTriggerDist: 150,
      label: '🚄 返回星屿中心镇（西区硅谷快轨站）',
      accent: '#38bdf8',
      kind: 'scene',
      targetScene: 'town_hub',
    },
    {
      id: 'map_terminal',
      x: 312,
      y: 568,
      rx: 32,
      ry: 20,
      clickBox: { left: 286, right: 338, top: 500, bottom: 552 },
      maxAutoTriggerDist: 140,
      label: '🗺️ 打开全球智算群岛大地图（切换三区）',
      accent: '#38bdf8',
      kind: 'map',
    },
    {
      id: 'west_dungeon_rift',
      x: 1408,
      y: 576,
      rx: 38,
      ry: 24,
      clickBox: { left: 1366, right: 1450, top: 492, bottom: 584 },
      maxAutoTriggerDist: 145,
      label: '⚡ 硅谷算力裂隙 · 动作副本',
      accent: '#22d3ee',
      kind: 'dungeon',
    },
    {
      id: 'bench_silicon_quad',
      x: 800,
      y: 468,
      rx: 28,
      ry: 16,
      clickBox: { left: 778, right: 822, top: 436, bottom: 460 },
      maxAutoTriggerDist: 110,
      label: '☀️ 在硅谷中庭长椅小憩（恢复少量精力）',
      accent: '#76b900',
      kind: 'bench_chat',
    },
  ],
};

// =============================================================================
// 2. EAST DISTRICT — 东区 · 江南智算水乡 (`street_east`, 50x30 = 1600x960)
// =============================================================================
function buildEastDistrictTiles(): TileKind[] {
  const { tiles, fillRect, setTile, addPerimeterHedge } = createTileBuilder();

  // Lush Jiangnan water-town wildflower gardens along both canal banks
  fillRect(2, 2, 47, 8, 'flower_grass');
  fillRect(2, 12, 47, 14, 'flower_grass');
  fillRect(2, 17, 47, 24, 'flower_grass');

  // North Bank Stone Street (DeepSeek <-> Qwen <-> Kimi)
  fillRect(4, 9, 45, 11, 'cobble');
  fillRect(7, 8, 12, 10, 'plaza_stone');
  fillRect(22, 8, 27, 10, 'plaza_stone');
  fillRect(37, 8, 42, 10, 'plaza_stone');

  // North Canal Promenade + Vertical Bridge Approach Lanes
  fillRect(4, 13, 45, 14, 'cobble');
  fillRect(13, 10, 15, 14, 'cobble');
  fillRect(24, 10, 25, 14, 'cobble');
  fillRect(34, 10, 36, 14, 'cobble');

  // Scenic Turquoise Jiangnan Canal (rows 15..16) + 2 Arched Red-Cedar Wooden Bridges!
  fillRect(1, 15, COLS - 2, 16, 'canal_water');
  // West Arched Wooden Bridge (cols 13..15)
  fillRect(13, 15, 15, 16, 'wood_bridge');
  // East Arched Wooden Bridge (cols 34..36)
  fillRect(34, 15, 36, 16, 'wood_bridge');
  // Waterside Tea & Koi Viewing Pier jutting from North Bank (cols 24..25, rows 14..15)
  fillRect(24, 14, 25, 15, 'wood_dock');

  // South Canal Promenade + South Bank Connectors
  fillRect(4, 17, 45, 18, 'cobble');
  fillRect(6, 17, 8, 26, 'cobble');
  fillRect(13, 17, 15, 26, 'cobble');
  fillRect(23, 17, 26, 26, 'cobble');
  fillRect(34, 17, 36, 26, 'cobble');
  fillRect(42, 17, 44, 22, 'cobble');

  // South Bank Grand Boulevard (Maglev Station <-> Zhipu <-> Doubao <-> Eastern Dungeon Rift)
  fillRect(4, 25, 45, 27, 'cobble');
  fillRect(4, 24, 11, 27, 'plaza_stone');
  fillRect(16, 24, 21, 27, 'plaza_stone');
  fillRect(29, 24, 34, 27, 'plaza_stone');
  // Southeast Dungeon Rift Limestone Courtyard
  fillRect(41, 21, 46, 26, 'plaza_stone');
  setTile(41, 21, 'flower_grass');
  setTile(46, 21, 'flower_grass');
  setTile(41, 26, 'flower_grass');
  setTile(46, 26, 'flower_grass');

  // Small sandy waterside coves tucked near the west/east canal banks
  fillRect(2, 13, 3, 14, 'sand');
  fillRect(46, 13, 47, 14, 'sand');

  addPerimeterHedge();
  return tiles;
}

const eastDeepseek = buildHqEntityAndPortal({
  companyId: 'deepseek',
  artId: 'hq_jiangnan',
  x: 320,
  footY: 272,
  brandBadge: 'DeepSeek · 鲸鱼坊',
  brandGlyph: 'R1',
});
const eastQwen = buildHqEntityAndPortal({
  companyId: 'qwen',
  artId: 'hq_jiangnan',
  x: 800,
  footY: 272,
  brandBadge: 'Qwen · 通义千问',
  brandGlyph: 'QWEN',
});
const eastKimi = buildHqEntityAndPortal({
  companyId: 'kimi',
  artId: 'hq_jiangnan',
  x: 1280,
  footY: 272,
  brandBadge: 'Kimi · 月之暗面',
  brandGlyph: 'K2',
});
const eastZhipu = buildHqEntityAndPortal({
  companyId: 'zhipu',
  artId: 'hq_jiangnan',
  x: 608,
  footY: 792,
  brandBadge: '智谱 AI · 清言院',
  brandGlyph: 'GLM',
});
const eastDoubao = buildHqEntityAndPortal({
  companyId: 'doubao',
  artId: 'hq_jiangnan',
  x: 1024,
  footY: 792,
  brandBadge: '豆包 · 火山梦工厂',
  brandGlyph: 'SEED',
});

export const EAST_DISTRICT_MAP: WorldMap2D = {
  id: 'street_east',
  regionalTheme: 'jiangnan',
  title: '东区 · 江南智算水乡',
  subtitle: '深度求索 · 通义千问 · 月之暗面 · 智谱清言 · 火山豆包',
  accent: '#34d399',
  cols: COLS,
  rows: ROWS,
  width: MAP_W,
  height: MAP_H,
  tiles: buildEastDistrictTiles(),
  defaultSpawn: { x: 224, y: 844 },
  spawns: {
    default: { x: 224, y: 844 },
    maglev: { x: 224, y: 844 },
    town_hub: { x: 224, y: 844 },
    deepseek: eastDeepseek.spawn,
    qwen: eastQwen.spawn,
    kimi: eastKimi.spawn,
    zhipu: eastZhipu.spawn,
    doubao: eastDoubao.spawn,
  },
  extraColliders: [],
  buildings: [
    eastDeepseek.building,
    eastQwen.building,
    eastKimi.building,
    eastZhipu.building,
    eastDoubao.building,
    // South-West Maglev Return Station
    {
      id: 'bldg_east_station',
      artId: 'bldg_station',
      x: 224,
      footY: 792,
      drawW: 156,
      drawH: 144,
      collider: { x: 156, y: 732, w: 136, h: 58 },
      occlusionZone: { x: 146, y: 646, w: 156, h: 88 },
      plaque: {
        text: '江南快轨站 · 返回中心镇',
        offsetY: -150,
        accent: '#38bdf8',
        hotspotId: 'maglev_station',
      },
      nightLights: [
        { dx: 0, dy: -28, radius: 52, color: 'rgba(34, 211, 238, 0.46)' },
        { dx: 0, dy: -78, radius: 42, color: 'rgba(125, 211, 252, 0.34)' },
      ],
    },
    // Weeping Sakura & Green Park Trees framing the Jiangnan Canal Banks & White-Wall Courtyards
    ...makeTreeEntities([
      { id: 'et_s1', artId: 'prop_sakura_tree', x: 120, footY: 240 },
      { id: 'et_p1', artId: 'prop_park_tree', x: 544, footY: 228 },
      { id: 'et_s2', artId: 'prop_sakura_tree', x: 652, footY: 228 },
      { id: 'et_p2', artId: 'prop_park_tree', x: 952, footY: 228 },
      { id: 'et_s3', artId: 'prop_sakura_tree', x: 1060, footY: 228 },
      { id: 'et_s4', artId: 'prop_sakura_tree', x: 1464, footY: 244 },
      // Canal north-bank weeping blossoms
      { id: 'et_s5', artId: 'prop_sakura_tree', x: 168, footY: 416 },
      { id: 'et_p3', artId: 'prop_park_tree', x: 320, footY: 414 },
      { id: 'et_s6', artId: 'prop_sakura_tree', x: 608, footY: 414 },
      { id: 'et_s7', artId: 'prop_sakura_tree', x: 992, footY: 414 },
      { id: 'et_p4', artId: 'prop_park_tree', x: 1280, footY: 414 },
      { id: 'et_s8', artId: 'prop_sakura_tree', x: 1456, footY: 420 },
      // Canal south-bank shade trees
      { id: 'et_p5', artId: 'prop_park_tree', x: 124, footY: 660 },
      { id: 'et_s9', artId: 'prop_sakura_tree', x: 344, footY: 652 },
      { id: 'et_p6', artId: 'prop_park_tree', x: 608, footY: 644 },
      { id: 'et_s10', artId: 'prop_sakura_tree', x: 992, footY: 644 },
      { id: 'et_p7', artId: 'prop_park_tree', x: 1256, footY: 656 },
      { id: 'et_s11', artId: 'prop_sakura_tree', x: 1480, footY: 644 },
    ]),
  ],
  props: [
    // North Bank HQ Courtyards — White-oak garden fences, flowerbeds & warm lanterns
    { id: 'e_fence_d1', kind: 'fence', x: 192, footY: 278, variant: 0 },
    { id: 'e_fence_d2', kind: 'fence', x: 224, footY: 278, variant: 2 },
    { id: 'e_fence_q1', kind: 'fence', x: 688, footY: 278, variant: 2 },
    { id: 'e_fence_q2', kind: 'fence', x: 912, footY: 278, variant: 2 },
    { id: 'e_fence_k1', kind: 'fence', x: 1376, footY: 278, variant: 2 },
    { id: 'e_fence_k2', kind: 'fence', x: 1408, footY: 278, variant: 0 },
    { id: 'e_lamp_n1', kind: 'lamp', x: 232, footY: 298 },
    { id: 'e_lamp_n2', kind: 'lamp', x: 408, footY: 298 },
    { id: 'e_lamp_n3', kind: 'lamp', x: 712, footY: 298 },
    { id: 'e_lamp_n4', kind: 'lamp', x: 888, footY: 298 },
    { id: 'e_lamp_n5', kind: 'lamp', x: 1192, footY: 298 },
    { id: 'e_lamp_n6', kind: 'lamp', x: 1368, footY: 298 },
    { id: 'e_fb_n1', kind: 'flowerbed', x: 472, footY: 282, variant: 0 },
    { id: 'e_fb_n2', kind: 'flowerbed', x: 1128, footY: 282, variant: 1 },

    // North Canal Promenade — Outdoor Tea Tables, Stone Benches & Lanterns overlooking Koi & Lotus
    { id: 'e_lamp_cn1', kind: 'lamp', x: 392, footY: 468 },
    { id: 'e_lamp_cn2', kind: 'lamp', x: 536, footY: 468 },
    { id: 'e_lamp_cn3', kind: 'lamp', x: 744, footY: 468 },
    { id: 'e_lamp_cn4', kind: 'lamp', x: 856, footY: 468 },
    { id: 'e_lamp_cn5', kind: 'lamp', x: 1064, footY: 468 },
    { id: 'e_lamp_cn6', kind: 'lamp', x: 1208, footY: 468 },
    {
      id: 'e_tea_n1',
      kind: 'cafe_table',
      x: 680,
      footY: 422,
      variant: 1,
      collider: { x: 662, y: 410, w: 36, h: 14 },
    },
    {
      id: 'e_tea_n2',
      kind: 'cafe_table',
      x: 920,
      footY: 422,
      variant: 0,
      collider: { x: 902, y: 410, w: 36, h: 14 },
    },
    {
      id: 'bench_jiangnan_canal',
      kind: 'bench',
      x: 248,
      footY: 454,
      label: '🪷 江南曲岸赏莲长椅',
      accent: '#34d399',
      collider: { x: 228, y: 444, w: 40, h: 12 },
    },
    { id: 'e_fb_cn1', kind: 'flowerbed', x: 584, footY: 456, variant: 2 },
    { id: 'e_fb_cn2', kind: 'flowerbed', x: 1016, footY: 456, variant: 0 },
    { id: 'e_sign_bridge', kind: 'signpost', x: 552, footY: 444 },

    // South Canal Promenade & Central Waterside Tea Courtyard (between Zhipu & Doubao)
    { id: 'e_lamp_cs1', kind: 'lamp', x: 392, footY: 562 },
    { id: 'e_lamp_cs2', kind: 'lamp', x: 536, footY: 562 },
    { id: 'e_lamp_cs3', kind: 'lamp', x: 1064, footY: 562 },
    { id: 'e_lamp_cs4', kind: 'lamp', x: 1208, footY: 562 },
    { id: 'e_fb_cs1', kind: 'flowerbed', x: 688, footY: 562, variant: 1 },
    { id: 'e_fb_cs2', kind: 'flowerbed', x: 912, footY: 562, variant: 2 },
    {
      id: 'e_tea_s1',
      kind: 'cafe_table',
      x: 728,
      footY: 668,
      variant: 0,
      collider: { x: 710, y: 656, w: 36, h: 14 },
    },
    {
      id: 'e_tea_s2',
      kind: 'cafe_table',
      x: 896,
      footY: 668,
      variant: 1,
      collider: { x: 878, y: 656, w: 36, h: 14 },
    },
    {
      id: 'e_bench_cs',
      kind: 'bench',
      x: 800,
      footY: 560,
      collider: { x: 780, y: 550, w: 40, h: 12 },
    },

    // South Bank Boulevard — Maglev Station, Map Terminal, Zhipu, Doubao & Rift Terrace
    {
      id: 'map_terminal',
      kind: 'arena_board',
      x: 348,
      footY: 780,
      label: '🗺️ 三区快轨航图终端',
      accent: '#38bdf8',
      collider: { x: 330, y: 766, w: 36, h: 16 },
    },
    {
      id: 'e_vend_sta',
      kind: 'vending',
      x: 118,
      footY: 790,
      variant: 0,
      collider: { x: 105, y: 776, w: 26, h: 16 },
    },
    { id: 'e_lamp_s1', kind: 'lamp', x: 132, footY: 822 },
    { id: 'e_lamp_s2', kind: 'lamp', x: 308, footY: 822 },
    { id: 'e_lamp_s3', kind: 'lamp', x: 520, footY: 822 },
    { id: 'e_lamp_s4', kind: 'lamp', x: 696, footY: 822 },
    { id: 'e_lamp_s5', kind: 'lamp', x: 936, footY: 822 },
    { id: 'e_lamp_s6', kind: 'lamp', x: 1112, footY: 822 },
    { id: 'e_fb_s1', kind: 'flowerbed', x: 492, footY: 794, variant: 0 },
    { id: 'e_fb_s2', kind: 'flowerbed', x: 726, footY: 794, variant: 2 },
    { id: 'e_fb_s3', kind: 'flowerbed', x: 906, footY: 794, variant: 1 },
    { id: 'e_fb_s4', kind: 'flowerbed', x: 1142, footY: 794, variant: 0 },
    { id: 'e_lamp_r1', kind: 'lamp', x: 1336, footY: 702 },
    { id: 'e_lamp_r2', kind: 'lamp', x: 1476, footY: 702 },
    { id: 'e_lamp_r3', kind: 'lamp', x: 1336, footY: 832 },
    { id: 'e_lamp_r4', kind: 'lamp', x: 1476, footY: 832 },
  ],
  roamers: [
    {
      id: 'roam_east_deepseek',
      spriteId: COMPANY_SCENES.deepseek.npcSprite,
      name: COMPANY_SCENES.deepseek.npcName,
      accent: COMPANY_SCENES.deepseek.accentColor,
      speedPxPerSec: 21,
      waypoints: [
        { x: 240, y: 336 },
        { x: 400, y: 336 },
        { x: 400, y: 368 },
        { x: 240, y: 368 },
      ],
      quotes: [
        '靠 MoE 稀疏激活和 MLA 显存压缩，小算力也能打穿推理天花板！',
        '桥下锦鲤游得真悠闲，进鲸鱼坊领一份 R1 开源权重吧。',
      ],
    },
    {
      id: 'roam_east_qwen',
      spriteId: COMPANY_SCENES.qwen.npcSprite,
      name: COMPANY_SCENES.qwen.npcName,
      accent: COMPANY_SCENES.qwen.accentColor,
      speedPxPerSec: 20,
      waypoints: [
        { x: 720, y: 336 },
        { x: 880, y: 336 },
        { x: 880, y: 368 },
        { x: 720, y: 368 },
      ],
      quotes: [
        '从手机端 1.5B 到单卡 4090 黄金尺寸 14B，通义全尺寸都开源！',
        '中文词表压缩率高了，同样一句话能省下三成 Token 账单。',
      ],
    },
    {
      id: 'roam_east_kimi',
      spriteId: COMPANY_SCENES.kimi.npcSprite,
      name: COMPANY_SCENES.kimi.npcName,
      accent: COMPANY_SCENES.kimi.accentColor,
      speedPxPerSec: 20,
      waypoints: [
        { x: 1200, y: 336 },
        { x: 1360, y: 336 },
        { x: 1360, y: 368 },
        { x: 1200, y: 368 },
      ],
      quotes: [
        '20 万字招股书和整本论文一次塞进上下文，喝杯咖啡就能读完。',
        '过东边红木拱桥就是江南算力裂隙，记得带够补给！',
      ],
    },
    {
      id: 'roam_east_zhipu',
      spriteId: COMPANY_SCENES.zhipu.npcSprite,
      name: COMPANY_SCENES.zhipu.npcName,
      accent: COMPANY_SCENES.zhipu.accentColor,
      speedPxPerSec: 19,
      waypoints: [
        { x: 528, y: 852 },
        { x: 688, y: 852 },
        { x: 688, y: 882 },
        { x: 528, y: 882 },
      ],
      quotes: [
        '会聊天只是上半场，给模型装上工具调用双手才是 Agent 下半场！',
        '清言院门口就有通往运河茶庭的石板路，欢迎来交流。',
      ],
    },
    {
      id: 'roam_east_doubao',
      spriteId: COMPANY_SCENES.doubao.npcSprite,
      name: COMPANY_SCENES.doubao.npcName,
      accent: COMPANY_SCENES.doubao.accentColor,
      speedPxPerSec: 22,
      waypoints: [
        { x: 944, y: 852 },
        { x: 1104, y: 852 },
        { x: 1104, y: 882 },
        { x: 944, y: 882 },
      ],
      quotes: [
        '早期轻资产先接极低价弹性云 API，流量爆了再自建机房！',
        '水乡南岸的快轨总站随时可以带你回中心镇。',
      ],
    },
  ],
  pickups: [
    {
      id: 'east_ds_chip',
      x: 464,
      y: 444,
      kind: 'chip',
      title: 'MLA 显存压缩芯片',
      rewardCredits: 32,
      rewardStamina: 0,
      tip: '在西木拱桥畔拾到一枚 MLA 稀疏算力芯片（+32⚡）！',
    },
    {
      id: 'east_qwen_bean',
      x: 800,
      y: 468,
      kind: 'coffee_bean',
      title: '龙井冷萃灵芽豆',
      rewardCredits: 12,
      rewardStamina: 16,
      tip: '在亲水茶栈木台拾到江南特调冷萃豆（+16 精力 & +12⚡）！',
    },
    {
      id: 'east_kimi_paper',
      x: 1136,
      y: 444,
      kind: 'paper',
      title: '长上下文无损手卷',
      rewardCredits: 30,
      rewardStamina: 0,
      tip: '在东拱桥头捡到一卷珍贵长文本架构笔记（+30⚡）！',
    },
    {
      id: 'east_south_gpu',
      x: 816,
      y: 720,
      kind: 'gpu_scrap',
      title: '水乡静音液冷排',
      rewardCredits: 24,
      rewardStamina: 8,
      tip: '在南岸茶庭青石旁发现全新静音散热冷排（+24⚡ & +8 精力）！',
    },
  ],
  portals: [
    eastDeepseek.portal,
    eastQwen.portal,
    eastKimi.portal,
    eastZhipu.portal,
    eastDoubao.portal,
    {
      id: 'maglev_station',
      x: 224,
      y: 808,
      rx: 44,
      ry: 22,
      clickBox: { left: 154, right: 294, top: 648, bottom: 794 },
      maxAutoTriggerDist: 150,
      label: '🚄 返回星屿中心镇（东区江南快轨站）',
      accent: '#38bdf8',
      kind: 'scene',
      targetScene: 'town_hub',
    },
    {
      id: 'map_terminal',
      x: 348,
      y: 800,
      rx: 32,
      ry: 20,
      clickBox: { left: 322, right: 374, top: 732, bottom: 784 },
      maxAutoTriggerDist: 140,
      label: '🗺️ 打开全球智算群岛大地图（切换三区）',
      accent: '#38bdf8',
      kind: 'map',
    },
    {
      id: 'east_dungeon_rift',
      x: 1408,
      y: 768,
      rx: 38,
      ry: 24,
      clickBox: { left: 1366, right: 1450, top: 684, bottom: 776 },
      maxAutoTriggerDist: 145,
      label: '⚡ 江南算力裂隙 · 动作副本',
      accent: '#34d399',
      kind: 'dungeon',
    },
    {
      id: 'bench_jiangnan_canal',
      x: 248,
      y: 466,
      rx: 28,
      ry: 16,
      clickBox: { left: 226, right: 270, top: 436, bottom: 460 },
      maxAutoTriggerDist: 110,
      label: '🪷 在江南河畔长椅听风赏莲（恢复少量精力）',
      accent: '#34d399',
      kind: 'bench_chat',
    },
  ],
};

// =============================================================================
// 3. FRONTIER DISTRICT — 先锋区 · 塞纳星港群岛 (`street_frontier`, 50x30 = 1600x960)
// =============================================================================
function buildFrontierDistrictTiles(): TileKind[] {
  const { tiles, fillRect, setTile, addPerimeterHedge } = createTileBuilder();

  // Parisian garden meadows & starport flowerbeds
  fillRect(2, 2, 47, 8, 'flower_grass');
  fillRect(2, 12, 16, 17, 'flower_grass');
  fillRect(33, 12, 47, 14, 'flower_grass');
  fillRect(33, 21, 47, 21, 'flower_grass');

  // Grand Parisian Champs-Élysées Cobblestone Boulevard (xAI <-> Mistral <-> MiniMax <-> StepFun)
  fillRect(3, 9, 46, 11, 'cobble');
  fillRect(6, 8, 11, 10, 'plaza_stone');
  fillRect(17, 8, 22, 10, 'plaza_stone');
  fillRect(28, 8, 33, 10, 'plaza_stone');
  fillRect(39, 8, 44, 10, 'plaza_stone');

  // West Starport Maglev Station Forecourt
  fillRect(3, 18, 12, 21, 'plaza_stone');
  setTile(3, 18, 'flower_grass');
  setTile(12, 18, 'flower_grass');
  fillRect(6, 10, 8, 23, 'cobble');

  // Central Parisian Fountain & Outdoor Cafe Plaza (chamfered octagonal square)
  fillRect(17, 13, 32, 21, 'plaza_stone');
  setTile(17, 13, 'flower_grass');
  setTile(32, 13, 'flower_grass');
  setTile(17, 21, 'flower_grass');
  setTile(32, 21, 'flower_grass');

  // East Endless Compute Spire Rift Terrace
  fillRect(40, 15, 46, 20, 'plaza_stone');
  setTile(40, 15, 'flower_grass');
  setTile(46, 15, 'flower_grass');
  setTile(40, 20, 'flower_grass');
  setTile(46, 20, 'flower_grass');

  // Connecting Parisian Avenues (N-S Grand Axis + E-W Starport Promenade)
  fillRect(23, 10, 26, 23, 'cobble');
  fillRect(8, 19, 45, 20, 'cobble');
  fillRect(41, 10, 43, 23, 'cobble');

  // Southern Seine Cobblestone Waterfront Promenade (rows 22..23)
  fillRect(3, 22, 46, 23, 'cobble');
  // Romantic sandy pebble riverbank coves flanking the piers
  fillRect(2, 22, 3, 23, 'sand');
  fillRect(46, 22, 47, 23, 'sand');

  // Shimmering Southern Seine / Starport Waterfront (rows 24..27) + 2 Wooden Observation Piers!
  fillRect(1, 24, COLS - 2, 27, 'canal_water');
  // Far southern starport river islet meadow bank (row 28)
  fillRect(1, 28, COLS - 2, 28, 'flower_grass');
  fillRect(16, 28, 33, 28, 'sand');
  // West Wooden Observation Pier jutting south into the Seine (cols 13..15, rows 23..25)
  fillRect(13, 23, 15, 25, 'wood_dock');
  // East Wooden Observation Pier jutting south into the Seine (cols 34..36, rows 23..25)
  fillRect(34, 23, 36, 25, 'wood_dock');

  addPerimeterHedge();
  return tiles;
}

const frontierXai = buildHqEntityAndPortal({
  companyId: 'xai',
  artId: 'hq_frontier',
  x: 288,
  footY: 272,
  brandBadge: 'xAI · 巨像超算',
  brandGlyph: 'XAI',
});
const frontierMistral = buildHqEntityAndPortal({
  companyId: 'mistral',
  artId: 'hq_frontier',
  x: 624,
  footY: 272,
  brandBadge: 'Mistral · 巴黎开源',
  brandGlyph: 'MIST',
});
const frontierMinimax = buildHqEntityAndPortal({
  companyId: 'minimax',
  artId: 'hq_frontier',
  x: 976,
  footY: 272,
  brandBadge: 'MiniMax · 海螺音影',
  brandGlyph: 'MINI',
});
const frontierStepfun = buildHqEntityAndPortal({
  companyId: 'stepfun',
  artId: 'hq_frontier',
  x: 1312,
  footY: 272,
  brandBadge: 'StepFun · 阶跃星辰',
  brandGlyph: 'STEP',
});

export const FRONTIER_DISTRICT_MAP: WorldMap2D = {
  id: 'street_frontier',
  regionalTheme: 'frontier',
  title: '先锋区 · 塞纳星港群岛',
  subtitle: '巨像超算 · 巴黎开源 · 海螺音影 · 阶跃星辰 · 无尽算力高塔',
  accent: '#c084fc',
  cols: COLS,
  rows: ROWS,
  width: MAP_W,
  height: MAP_H,
  tiles: buildFrontierDistrictTiles(),
  defaultSpawn: { x: 208, y: 636 },
  spawns: {
    default: { x: 208, y: 636 },
    maglev: { x: 208, y: 636 },
    town_hub: { x: 208, y: 636 },
    xai: frontierXai.spawn,
    mistral: frontierMistral.spawn,
    minimax: frontierMinimax.spawn,
    stepfun: frontierStepfun.spawn,
  },
  extraColliders: [],
  buildings: [
    frontierXai.building,
    frontierMistral.building,
    frontierMinimax.building,
    frontierStepfun.building,
    // West Starport Maglev Return Station
    {
      id: 'bldg_frontier_station',
      artId: 'bldg_station',
      x: 208,
      footY: 584,
      drawW: 156,
      drawH: 144,
      collider: { x: 140, y: 524, w: 136, h: 58 },
      occlusionZone: { x: 130, y: 438, w: 156, h: 88 },
      plaque: {
        text: '星港快轨站 · 返回中心镇',
        offsetY: -150,
        accent: '#38bdf8',
        hotspotId: 'maglev_station',
      },
      nightLights: [
        { dx: 0, dy: -28, radius: 52, color: 'rgba(34, 211, 238, 0.46)' },
        { dx: 0, dy: -78, radius: 42, color: 'rgba(192, 132, 252, 0.36)' },
      ],
    },
    // Central Parisian Fountain Plaza Landmark
    {
      id: 'bldg_frontier_fountain',
      artId: 'bldg_fountain',
      x: 800,
      footY: 576,
      drawW: 120,
      drawH: 104,
      collider: { x: 748, y: 524, w: 104, h: 50 },
      plaque: {
        text: '塞纳星光喷泉广场',
        offsetY: -110,
        accent: '#c084fc',
      },
      nightLights: [{ dx: 0, dy: -38, radius: 56, color: 'rgba(192, 132, 252, 0.4)' }],
    },
    // Parisian Chestnut Park Trees & Blooming Sakura framing the Boulevard & Seine Banks
    ...makeTreeEntities([
      { id: 'ft_p1', artId: 'prop_park_tree', x: 112, footY: 236 },
      { id: 'ft_s1', artId: 'prop_sakura_tree', x: 456, footY: 224 },
      { id: 'ft_p2', artId: 'prop_park_tree', x: 800, footY: 220 },
      { id: 'ft_s2', artId: 'prop_sakura_tree', x: 1144, footY: 224 },
      { id: 'ft_p3', artId: 'prop_park_tree', x: 1476, footY: 236 },
      { id: 'ft_s3', artId: 'prop_sakura_tree', x: 112, footY: 462 },
      { id: 'ft_p4', artId: 'prop_park_tree', x: 428, footY: 468 },
      { id: 'ft_s4', artId: 'prop_sakura_tree', x: 492, footY: 452 },
      { id: 'ft_s5', artId: 'prop_sakura_tree', x: 1112, footY: 452 },
      { id: 'ft_p5', artId: 'prop_park_tree', x: 1196, footY: 468 },
      { id: 'ft_s6', artId: 'prop_sakura_tree', x: 1484, footY: 456 },
      { id: 'ft_p6', artId: 'prop_park_tree', x: 112, footY: 678 },
      { id: 'ft_s7', artId: 'prop_sakura_tree', x: 1484, footY: 682 },
    ]),
  ],
  props: [
    // Northern Champs-Élysées Boulevard Lamps, Flowerbeds & xAI Liquid-Cooling Crates
    {
      id: 'f_crates_xai1',
      kind: 'crates',
      x: 174,
      footY: 266,
      variant: 1,
      collider: { x: 157, y: 252, w: 34, h: 14 },
    },
    { id: 'f_lamp_n1', kind: 'lamp', x: 196, footY: 298 },
    { id: 'f_lamp_n2', kind: 'lamp', x: 380, footY: 298 },
    { id: 'f_lamp_n3', kind: 'lamp', x: 532, footY: 298 },
    { id: 'f_lamp_n4', kind: 'lamp', x: 716, footY: 298 },
    { id: 'f_lamp_n5', kind: 'lamp', x: 884, footY: 298 },
    { id: 'f_lamp_n6', kind: 'lamp', x: 1068, footY: 298 },
    { id: 'f_lamp_n7', kind: 'lamp', x: 1220, footY: 298 },
    { id: 'f_lamp_n8', kind: 'lamp', x: 1404, footY: 298 },
    { id: 'f_fb_n1', kind: 'flowerbed', x: 456, footY: 282, variant: 1 },
    { id: 'f_fb_n2', kind: 'flowerbed', x: 800, footY: 282, variant: 0 },
    { id: 'f_fb_n3', kind: 'flowerbed', x: 1144, footY: 282, variant: 2 },

    // West Maglev Station Forecourt & Map Terminal
    {
      id: 'map_terminal',
      kind: 'arena_board',
      x: 332,
      footY: 572,
      label: '🗺️ 三区快轨航图终端',
      accent: '#38bdf8',
      collider: { x: 314, y: 558, w: 36, h: 16 },
    },
    {
      id: 'f_vend_sta',
      kind: 'vending',
      x: 112,
      footY: 584,
      variant: 1,
      collider: { x: 99, y: 570, w: 26, h: 16 },
    },
    { id: 'f_lamp_sta_l', kind: 'lamp', x: 120, footY: 622 },
    { id: 'f_lamp_sta_r', kind: 'lamp', x: 294, footY: 622 },

    // Central Parisian Fountain Cafe Plaza — 4 Striped Umbrella Bistro Tables, Lamps & Flowerbeds
    { id: 'f_lamp_p1', kind: 'lamp', x: 576, footY: 446 },
    { id: 'f_lamp_p2', kind: 'lamp', x: 1024, footY: 446 },
    { id: 'f_lamp_p3', kind: 'lamp', x: 576, footY: 662 },
    { id: 'f_lamp_p4', kind: 'lamp', x: 1024, footY: 662 },
    { id: 'f_fb_p1', kind: 'flowerbed', x: 684, footY: 438, variant: 0 },
    { id: 'f_fb_p2', kind: 'flowerbed', x: 916, footY: 438, variant: 1 },
    { id: 'f_fb_p3', kind: 'flowerbed', x: 684, footY: 668, variant: 2 },
    { id: 'f_fb_p4', kind: 'flowerbed', x: 916, footY: 668, variant: 0 },
    {
      id: 'f_cafe_1',
      kind: 'cafe_table',
      x: 636,
      footY: 492,
      variant: 0,
      collider: { x: 618, y: 480, w: 36, h: 14 },
    },
    {
      id: 'f_cafe_2',
      kind: 'cafe_table',
      x: 964,
      footY: 492,
      variant: 1,
      collider: { x: 946, y: 480, w: 36, h: 14 },
    },
    {
      id: 'f_cafe_3',
      kind: 'cafe_table',
      x: 636,
      footY: 628,
      variant: 1,
      collider: { x: 618, y: 616, w: 36, h: 14 },
    },
    {
      id: 'f_cafe_4',
      kind: 'cafe_table',
      x: 964,
      footY: 628,
      variant: 0,
      collider: { x: 946, y: 616, w: 36, h: 14 },
    },

    // East Endless Compute Spire Rift Terrace Lamps & Crates
    { id: 'f_lamp_r1', kind: 'lamp', x: 1300, footY: 506 },
    { id: 'f_lamp_r2', kind: 'lamp', x: 1456, footY: 506 },
    { id: 'f_lamp_r3', kind: 'lamp', x: 1300, footY: 642 },
    { id: 'f_lamp_r4', kind: 'lamp', x: 1456, footY: 642 },
    {
      id: 'f_crates_r1',
      kind: 'crates',
      x: 1448,
      footY: 556,
      variant: 0,
      collider: { x: 1431, y: 542, w: 34, h: 14 },
    },

    // Southern Seine Cobblestone Waterfront Promenade — Starry String Light Lampposts, Benches & Pier Lanterns
    { id: 'f_lamp_seine_1', kind: 'lamp', x: 160, footY: 734 },
    { id: 'f_lamp_seine_2', kind: 'lamp', x: 352, footY: 734 },
    { id: 'f_lamp_seine_3', kind: 'lamp', x: 544, footY: 734 },
    { id: 'f_lamp_seine_4', kind: 'lamp', x: 736, footY: 734 },
    { id: 'f_lamp_seine_5', kind: 'lamp', x: 864, footY: 734 },
    { id: 'f_lamp_seine_6', kind: 'lamp', x: 1056, footY: 734 },
    { id: 'f_lamp_seine_7', kind: 'lamp', x: 1248, footY: 734 },
    { id: 'f_lamp_seine_8', kind: 'lamp', x: 1440, footY: 734 },
    {
      id: 'bench_seine_promenade',
      kind: 'bench',
      x: 800,
      footY: 722,
      label: '✨ 塞纳河畔星光长椅',
      accent: '#c084fc',
      collider: { x: 780, y: 712, w: 40, h: 12 },
    },
    { id: 'f_bench_w', kind: 'bench', x: 256, footY: 722 },
    { id: 'f_bench_e', kind: 'bench', x: 1344, footY: 722 },
    { id: 'f_fb_seine_w', kind: 'flowerbed', x: 640, footY: 722, variant: 2 },
    { id: 'f_fb_seine_e', kind: 'flowerbed', x: 960, footY: 722, variant: 1 },
    { id: 'f_sign_pier', kind: 'signpost', x: 576, footY: 722 },
  ],
  roamers: [
    {
      id: 'roam_frontier_elon',
      spriteId: COMPANY_SCENES.xai.npcSprite,
      name: COMPANY_SCENES.xai.npcName,
      accent: COMPANY_SCENES.xai.accentColor,
      speedPxPerSec: 23,
      waypoints: [
        { x: 204, y: 336 },
        { x: 372, y: 336 },
        { x: 372, y: 368 },
        { x: 204, y: 368 },
      ],
      quotes: [
        '十万张液冷 GPU 集群已全速上线，直连全网实时动态！',
        '往东直走就是奇点深渊无尽高塔，敢不敢去刷一层极限算力？',
      ],
    },
    {
      id: 'roam_frontier_mistral',
      spriteId: COMPANY_SCENES.mistral.npcSprite,
      name: COMPANY_SCENES.mistral.npcName,
      accent: COMPANY_SCENES.mistral.accentColor,
      speedPxPerSec: 20,
      waypoints: [
        { x: 540, y: 336 },
        { x: 708, y: 336 },
        { x: 708, y: 368 },
        { x: 540, y: 368 },
      ],
      quotes: [
        'Bonjour！塞纳星港的夜风配咖啡，正适合打磨紧凑优雅的开源 MoE！',
        '数据主权私有化部署，是政企大单最值钱的护城河。',
      ],
    },
    {
      id: 'roam_frontier_minimax',
      spriteId: COMPANY_SCENES.minimax.npcSprite,
      name: COMPANY_SCENES.minimax.npcName,
      accent: COMPANY_SCENES.minimax.accentColor,
      speedPxPerSec: 20,
      waypoints: [
        { x: 892, y: 336 },
        { x: 1060, y: 336 },
        { x: 1060, y: 368 },
        { x: 892, y: 368 },
      ],
      quotes: [
        '稀疏注意力把百万上下文成本打下来，音视频创作人人都能玩转！',
        '南边木栈桥看星光河面特别浪漫，常有人落下灵感手稿哦。',
      ],
    },
    {
      id: 'roam_frontier_stepfun',
      spriteId: COMPANY_SCENES.stepfun.npcSprite,
      name: COMPANY_SCENES.stepfun.npcName,
      accent: COMPANY_SCENES.stepfun.accentColor,
      speedPxPerSec: 21,
      waypoints: [
        { x: 1228, y: 336 },
        { x: 1396, y: 336 },
        { x: 1396, y: 368 },
        { x: 1228, y: 368 },
      ],
      quotes: [
        '给模型一张草稿纸做慢思考（Test-Time Compute），难题正确率飙升！',
        '端云协同让多模态 Agent 走进手机与智能座舱。',
      ],
    },
  ],
  pickups: [
    {
      id: 'frontier_xai_chip',
      x: 456,
      y: 344,
      kind: 'chip',
      title: '巨像液冷互联芯片',
      rewardCredits: 34,
      rewardStamina: 0,
      tip: '在巴黎大道石砖旁拾到高速万卡互联芯片（+34⚡）！',
    },
    {
      id: 'frontier_paris_bean',
      x: 704,
      y: 576,
      kind: 'coffee_bean',
      title: '左岸星光烘培豆',
      rewardCredits: 12,
      rewardStamina: 16,
      tip: '在塞纳喷泉露天咖啡座拾到香浓左岸咖啡豆（+16 精力 & +12⚡）！',
    },
    {
      id: 'frontier_seine_paper',
      x: 464,
      y: 800,
      kind: 'paper',
      title: '星港稀疏注意力手稿',
      rewardCredits: 35,
      rewardStamina: 0,
      tip: '在塞纳河西侧木栈观景台读到珍贵研究手稿（+35⚡）！',
    },
    {
      id: 'frontier_spire_gpu',
      x: 1264,
      y: 620,
      kind: 'gpu_scrap',
      title: '奇点高塔量子模组',
      rewardCredits: 28,
      rewardStamina: 8,
      tip: '在无尽算力高塔裂隙边缘拾获超算模组（+28⚡ & +8 精力）！',
    },
  ],
  portals: [
    frontierXai.portal,
    frontierMistral.portal,
    frontierMinimax.portal,
    frontierStepfun.portal,
    {
      id: 'maglev_station',
      x: 208,
      y: 600,
      rx: 44,
      ry: 22,
      clickBox: { left: 138, right: 278, top: 440, bottom: 586 },
      maxAutoTriggerDist: 150,
      label: '🚄 返回星屿中心镇（先锋区星港快轨站）',
      accent: '#38bdf8',
      kind: 'scene',
      targetScene: 'town_hub',
    },
    {
      id: 'map_terminal',
      x: 332,
      y: 592,
      rx: 32,
      ry: 20,
      clickBox: { left: 306, right: 358, top: 524, bottom: 576 },
      maxAutoTriggerDist: 140,
      label: '🗺️ 打开全球智算群岛大地图（切换三区）',
      accent: '#38bdf8',
      kind: 'map',
    },
    {
      id: 'frontier_dungeon_rift',
      x: 1376,
      y: 576,
      rx: 40,
      ry: 26,
      clickBox: { left: 1332, right: 1420, top: 490, bottom: 586 },
      maxAutoTriggerDist: 145,
      label: '🌌 奇点深渊 · 无尽算力高塔',
      accent: '#c084fc',
      kind: 'dungeon',
    },
    {
      id: 'bench_seine_promenade',
      x: 800,
      y: 734,
      rx: 28,
      ry: 16,
      clickBox: { left: 778, right: 822, top: 704, bottom: 728 },
      maxAutoTriggerDist: 110,
      label: '✨ 在塞纳河畔星光长椅小憩（恢复少量精力）',
      accent: '#c084fc',
      kind: 'bench_chat',
    },
  ],
};

export const DISTRICT_MAPS: Record<DistrictMapId, WorldMapData> = {
  street_west: WEST_DISTRICT_MAP,
  street_east: EAST_DISTRICT_MAP,
  street_frontier: FRONTIER_DISTRICT_MAP,
};
