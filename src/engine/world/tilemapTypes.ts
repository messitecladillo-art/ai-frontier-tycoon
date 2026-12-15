import type { ClickBox } from './hotspotHitTest';
import type { CharacterSpriteId, WorldSceneId } from '@/engine/game/types';

export const TILE_SIZE = 32;

export type TileKind =
  | 'grass'
  | 'flower_grass'
  | 'cobble'
  | 'plaza_stone'
  | 'canal_water'
  | 'wood_bridge'
  | 'wood_dock'
  | 'sand'
  | 'hedge';

export type BuildingArtId =
  | 'bldg_home_lv1'
  | 'bldg_home_lv3'
  | 'bldg_cafe'
  | 'bldg_exchange'
  | 'bldg_station'
  | 'bldg_gpu_stall'
  | 'bldg_fountain'
  | 'prop_sakura_tree'
  | 'prop_park_tree'
  | 'hq_silicon'
  | 'hq_jiangnan'
  | 'hq_frontier';

export const ALL_BUILDING_ART_IDS: BuildingArtId[] = [
  'bldg_home_lv1',
  'bldg_home_lv3',
  'bldg_cafe',
  'bldg_exchange',
  'bldg_station',
  'bldg_gpu_stall',
  'bldg_fountain',
  'prop_sakura_tree',
  'prop_park_tree',
  'hq_silicon',
  'hq_jiangnan',
  'hq_frontier',
];

export interface CollisionRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface MapBuildingEntity {
  id: string;
  artId: BuildingArtId;
  /** Optional stage-responsive artId override (e.g. Lv3 unicorn HQ for home!) */
  upgradedArtId?: BuildingArtId;
  /** Bottom-center world anchor for Y-sorting */
  x: number;
  footY: number;
  /** Render pixel size in 640x360 world coordinates */
  drawW: number;
  drawH: number;
  /** Solid footprint collider preventing walking through building base */
  collider?: CollisionRect;
  /** Upper roof/canopy zone that becomes translucent when player walks behind it */
  occlusionZone?: CollisionRect;
  /** Optional crisp diegetic plaque drawn above/below building */
  plaque?: {
    text: string;
    offsetY: number;
    accent: string;
    hotspotId?: string;
  };
  /** Optional HQ architectural brand crest label (e.g. 'NVIDIA · 绿厂算力') */
  brandBadge?: string;
  /** Optional HQ accent color (hex from COMPANY_SCENES) for LED doorway awning & roof crest */
  brandColor?: string;
  /** Optional short HQ emblem glyph (e.g. 'GPU', 'o3', 'R1', 'K2') */
  brandGlyph?: string;
  /** Optional portal hotspot id that highlights the HQ brand crest when active */
  brandHotspotId?: string;
  /** Optional warm night-window glow points relative to bottom-center (x, footY) */
  nightLights?: Array<{ dx: number; dy: number; radius: number; color: string }>;
}

export type MapBuildingDef = MapBuildingEntity;

export type MapPropKind =
  | 'lamp'
  | 'bench'
  | 'signpost'
  | 'flowerbox'
  | 'flowerbed'
  | 'bulletin'
  | 'arena_board'
  | 'cafe_table'
  | 'vending'
  | 'fence'
  | 'crates';

export interface MapBenchOrLamp {
  id: string;
  kind: MapPropKind;
  x: number;
  footY: number;
  label?: string;
  accent?: string;
  /** Optional visual style variant (e.g., umbrella color, fence orientation, flower palette) */
  variant?: number;
  collider?: CollisionRect;
}

export interface MapRoamerNpc {
  id: string;
  spriteId: CharacterSpriteId;
  name: string;
  accent: string;
  waypoints: Array<{ x: number; y: number }>;
  speedPxPerSec: number;
  quotes: string[];
}

export interface MapPickupNode {
  id: string;
  x: number;
  y: number;
  kind: 'chip' | 'paper' | 'coffee_bean' | 'gpu_scrap';
  title: string;
  rewardCredits: number;
  rewardStamina: number;
  tip: string;
}

export interface MapPortalHotspot {
  id: string;
  x: number;
  y: number;
  rx: number;
  ry: number;
  clickBox: ClickBox;
  maxAutoTriggerDist?: number;
  label: string;
  accent: string;
  kind:
    | 'scene'
    | 'market'
    | 'map'
    | 'festival'
    | 'bulletin'
    | 'arena'
    | 'gpu_stall'
    | 'mailbox'
    | 'bench_chat'
    | 'pickup'
    | 'dungeon';
  targetScene?: WorldSceneId;
  pickupId?: string;
}

export type RegionalMapTheme = 'town' | 'silicon' | 'jiangnan' | 'frontier';
export type DistrictMapId = 'street_west' | 'street_east' | 'street_frontier';
export type OpenWorldMapId = 'town_hub' | DistrictMapId;

export interface WorldMap2D {
  id: OpenWorldMapId;
  /** Regional visual theme driving architectural accents, water life & overhead lighting (defaults to 'town') */
  regionalTheme?: RegionalMapTheme;
  title: string;
  subtitle: string;
  accent: string;
  cols: number;
  rows: number;
  width: number;
  height: number;
  /** Row-major cols*rows tile grid */
  tiles: TileKind[];
  /** Default spawn point when entering from home */
  defaultSpawn: { x: number; y: number };
  /** Named spawn points when arriving from specific doors/scenes */
  spawns: Partial<Record<WorldSceneId | 'default' | 'maglev', { x: number; y: number }>>;
  /** Static environmental colliders (water edges, fences, etc.) */
  extraColliders: CollisionRect[];
  buildings: MapBuildingEntity[];
  props: MapBenchOrLamp[];
  roamers: MapRoamerNpc[];
  pickups: MapPickupNode[];
  portals: MapPortalHotspot[];
}

export type WorldMapData = WorldMap2D;
