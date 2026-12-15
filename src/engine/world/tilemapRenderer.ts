import type { CharacterSpriteId, GameState } from '@/engine/game/types';
import {
  drawPixelSprite,
  drawSpeechBubble,
  getHomeStage,
  getTimePeriod,
  RPG_H,
  RPG_W,
} from './rpgSceneRenderer';
import { getBakedTileset } from './tilesetAtlas';
import {
  TILE_SIZE,
  type BuildingArtId,
  type MapBenchOrLamp,
  type MapBuildingEntity,
  type MapPickupNode,
  type MapRoamerNpc,
  type TileKind,
  type WorldMap2D,
} from './tilemapTypes';

export interface TilemapActorRenderInput {
  px: number;
  py: number;
  facing: 0 | 1;
  walking: boolean;
  playerSprite: CharacterSpriteId;
  playerAuraColor?: string;
  botX: number;
  botY: number;
  botFacing: 0 | 1;
  botWalking: boolean;
  botEvolutionTier: 1 | 2 | 3;
}

export interface TilemapRenderContext {
  map: WorldMap2D;
  gs: GameState;
  camX: number;
  camY: number;
  now: number;
  activeZoneId: string | null;
  collectedPickupIds: ReadonlySet<string>;
  buildingArt: Partial<Record<BuildingArtId, HTMLImageElement>>;
  sprites: Partial<Record<CharacterSpriteId, HTMLImageElement>>;
  actor: TilemapActorRenderInput;
  ripples: Array<{ x: number; y: number; bornAt: number }>;
  dustPuffs: Array<{ x: number; y: number; bornAt: number }>;
  extraRenderItems?: Array<{ y: number; render: () => void }>;
}

function isGrassLike(t: TileKind): boolean {
  return t === 'grass' || t === 'flower_grass';
}

function tileHash(c: number, r: number): number {
  let h = (c * 73856093) ^ (r * 19349663) ^ (c * r * 83492791);
  h = ((h ^ (h >> 13)) * 1274126177) | 0;
  return (h ^ (h >> 16)) >>> 0;
}

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    const r = Number.parseInt(clean[0] + clean[0], 16);
    const g = Number.parseInt(clean[1] + clean[1], 16);
    const b = Number.parseInt(clean[2] + clean[2], 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) return [r, g, b];
  } else if (clean.length >= 6) {
    const r = Number.parseInt(clean.slice(0, 2), 16);
    const g = Number.parseInt(clean.slice(2, 4), 16);
    const b = Number.parseInt(clean.slice(4, 6), 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) return [r, g, b];
  }
  return [56, 189, 248];
}

function hexToRgba(hex: string, alpha: number): string {
  const [r, g, b] = parseHexRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(2)})`;
}

function isBrightHex(hex: string): boolean {
  const [r, g, b] = parseHexRgb(hex);
  return 0.299 * r + 0.587 * g + 0.114 * b >= 145;
}

/** Deterministic position along a closed polyline patrol loop */
export function computeRoamerPosition(
  roamer: MapRoamerNpc,
  nowMs: number
): { x: number; y: number; facing: 0 | 1; walking: boolean } {
  const pts = roamer.waypoints;
  if (pts.length === 0) return { x: 0, y: 0, facing: 0, walking: false };
  if (pts.length === 1) return { x: pts[0].x, y: pts[0].y, facing: 0, walking: false };

  let totalLen = 0;
  const segLens: number[] = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const l = Math.hypot(b.x - a.x, b.y - a.y);
    segLens.push(l);
    totalLen += l;
  }
  if (totalLen < 1) return { x: pts[0].x, y: pts[0].y, facing: 0, walking: false };

  let dist = ((nowMs / 1000) * roamer.speedPxPerSec) % totalLen;
  for (let i = 0; i < pts.length; i++) {
    const seg = segLens[i];
    if (dist <= seg || i === pts.length - 1) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      const t = seg > 0 ? dist / seg : 0;
      const dx = b.x - a.x;
      return {
        x: a.x + dx * t,
        y: a.y + (b.y - a.y) * t,
        facing: dx >= 0 ? 0 : 1,
        walking: true,
      };
    }
    dist -= seg;
  }
  return { x: pts[0].x, y: pts[0].y, facing: 0, walking: false };
}

/**
 * 4-neighbor organic stone curb & overhanging grass tuft transitions for cobble / plaza_stone.
 * Softens every paved-to-meadow edge & rounds convex corners so roads never look like pasted rectangles!
 */
function drawPavedAutoTileEdges(
  ctx: CanvasRenderingContext2D,
  kind: TileKind,
  up: TileKind,
  down: TileKind,
  left: TileKind,
  right: TileKind,
  sx: number,
  sy: number,
  c: number,
  r: number
) {
  const gUp = isGrassLike(up);
  const gDown = isGrassLike(down);
  const gLeft = isGrassLike(left);
  const gRight = isGrassLike(right);
  const h = tileHash(c, r);

  // Subtle brass-limestone border trim where plaza flagstones meet neighborhood cobble
  if (kind === 'plaza_stone') {
    if (up === 'cobble') {
      ctx.fillStyle = '#8d7d6a';
      ctx.fillRect(sx, sy, TILE_SIZE, 2);
      ctx.fillStyle = '#efe7d8';
      ctx.fillRect(sx, sy + 2, TILE_SIZE, 2);
      ctx.fillStyle = '#d4b06a';
      ctx.fillRect(sx + 4, sy + 2, 6, 1);
      ctx.fillRect(sx + 20, sy + 2, 6, 1);
    }
    if (down === 'cobble') {
      ctx.fillStyle = '#8d7d6a';
      ctx.fillRect(sx, sy + TILE_SIZE - 2, TILE_SIZE, 2);
      ctx.fillStyle = '#e6dac6';
      ctx.fillRect(sx, sy + TILE_SIZE - 4, TILE_SIZE, 2);
      ctx.fillStyle = '#d4b06a';
      ctx.fillRect(sx + 6, sy + TILE_SIZE - 3, 6, 1);
      ctx.fillRect(sx + 22, sy + TILE_SIZE - 3, 6, 1);
    }
    if (left === 'cobble') {
      ctx.fillStyle = '#8d7d6a';
      ctx.fillRect(sx, sy, 2, TILE_SIZE);
      ctx.fillStyle = '#efe7d8';
      ctx.fillRect(sx + 2, sy, 2, TILE_SIZE);
    }
    if (right === 'cobble') {
      ctx.fillStyle = '#8d7d6a';
      ctx.fillRect(sx + TILE_SIZE - 2, sy, 2, TILE_SIZE);
      ctx.fillStyle = '#dfd1bc';
      ctx.fillRect(sx + TILE_SIZE - 4, sy, 2, TILE_SIZE);
    }
  }

  // Top edge: carved beveled limestone curb + overhanging sunlit grass tufts
  if (gUp) {
    ctx.fillStyle = '#6f5f4f';
    ctx.fillRect(sx, sy + 3, TILE_SIZE, 1);
    ctx.fillStyle = '#c9b8a1';
    ctx.fillRect(sx, sy + 1, TILE_SIZE, 2);
    ctx.fillStyle = '#ebe1d0';
    ctx.fillRect(sx, sy, TILE_SIZE, 1);
    // Segmented curbstone mortar ticks
    ctx.fillStyle = '#7e6d5b';
    for (let x = 7; x < TILE_SIZE; x += 8) {
      ctx.fillRect(sx + x, sy, 1, 3);
    }
    // Overhanging organic grass tufts creeping across the curb
    for (let i = 0; i < 4; i++) {
      const tx = ((i * 8 + (h % 5)) % 26) + 2;
      const tw = 3 + ((h + i) % 3);
      ctx.fillStyle = '#407032';
      ctx.fillRect(sx + tx, sy, tw, 2);
      ctx.fillStyle = '#639e48';
      ctx.fillRect(sx + tx, sy - 1, tw - 1, 2);
      ctx.fillStyle = '#8ac45a';
      ctx.fillRect(sx + tx + 1, sy - 1, 1, 1);
    }
  }

  // Bottom edge: beveled curb lip + meadow blades poking up over stone
  if (gDown) {
    ctx.fillStyle = '#6d5e4e';
    ctx.fillRect(sx, sy + TILE_SIZE - 1, TILE_SIZE, 1);
    ctx.fillStyle = '#b9a68e';
    ctx.fillRect(sx, sy + TILE_SIZE - 3, TILE_SIZE, 2);
    ctx.fillStyle = '#dfd3bf';
    ctx.fillRect(sx, sy + TILE_SIZE - 4, TILE_SIZE, 1);
    ctx.fillStyle = '#7d6c5a';
    for (let x = 6; x < TILE_SIZE; x += 8) {
      ctx.fillRect(sx + x, sy + TILE_SIZE - 3, 1, 3);
    }
    for (let i = 0; i < 4; i++) {
      const tx = ((i * 8 + ((h >> 3) % 5)) % 26) + 2;
      ctx.fillStyle = '#3d6e31';
      ctx.fillRect(sx + tx, sy + TILE_SIZE - 2, 3, 2);
      ctx.fillStyle = '#68a34b';
      ctx.fillRect(sx + tx + 1, sy + TILE_SIZE - 3, 2, 2);
      ctx.fillStyle = '#92ca60';
      ctx.fillRect(sx + tx + 1, sy + TILE_SIZE - 3, 1, 1);
    }
  }

  // Left edge: vertical beveled limestone curb + overhanging meadow blades
  if (gLeft) {
    ctx.fillStyle = '#756453';
    ctx.fillRect(sx + 3, sy, 1, TILE_SIZE);
    ctx.fillStyle = '#c5b49c';
    ctx.fillRect(sx + 1, sy, 2, TILE_SIZE);
    ctx.fillStyle = '#ebe1d0';
    ctx.fillRect(sx, sy, 1, TILE_SIZE);
    ctx.fillStyle = '#7e6d5b';
    for (let y = 7; y < TILE_SIZE; y += 8) {
      ctx.fillRect(sx, sy + y, 3, 1);
    }
    for (let i = 0; i < 3; i++) {
      const ty = ((i * 10 + ((h >> 5) % 6)) % 24) + 3;
      ctx.fillStyle = '#407132';
      ctx.fillRect(sx, sy + ty, 2, 3);
      ctx.fillStyle = '#6da74d';
      ctx.fillRect(sx - 1, sy + ty + 1, 2, 2);
    }
  }

  // Right edge: vertical shaded curb + meadow edge blades
  if (gRight) {
    ctx.fillStyle = '#6a5b4c';
    ctx.fillRect(sx + TILE_SIZE - 1, sy, 1, TILE_SIZE);
    ctx.fillStyle = '#b4a18a';
    ctx.fillRect(sx + TILE_SIZE - 3, sy, 2, TILE_SIZE);
    ctx.fillStyle = '#dfd2be';
    ctx.fillRect(sx + TILE_SIZE - 4, sy, 1, TILE_SIZE);
    ctx.fillStyle = '#796857';
    for (let y = 6; y < TILE_SIZE; y += 8) {
      ctx.fillRect(sx + TILE_SIZE - 3, sy + y, 3, 1);
    }
    for (let i = 0; i < 3; i++) {
      const ty = ((i * 10 + ((h >> 7) % 6)) % 24) + 3;
      ctx.fillStyle = '#3e6e31';
      ctx.fillRect(sx + TILE_SIZE - 2, sy + ty, 2, 3);
      ctx.fillStyle = '#69a44b';
      ctx.fillRect(sx + TILE_SIZE - 1, sy + ty + 1, 2, 2);
    }
  }

  // Organic rounded convex corners wherever two adjacent sides border grass (eliminates 90° box corners!)
  if (gUp && gLeft) {
    ctx.fillStyle = '#5f9846';
    ctx.fillRect(sx, sy, 5, 2);
    ctx.fillRect(sx, sy + 2, 3, 2);
    ctx.fillRect(sx, sy + 4, 2, 1);
    ctx.fillStyle = '#ebe1d0';
    ctx.fillRect(sx + 4, sy + 2, 2, 2);
    ctx.fillRect(sx + 2, sy + 4, 2, 2);
    ctx.fillStyle = '#736352';
    ctx.fillRect(sx + 5, sy + 4, 1, 1);
    ctx.fillStyle = '#7fc055';
    ctx.fillRect(sx + 1, sy + 1, 2, 2);
  }
  if (gUp && gRight) {
    ctx.fillStyle = '#5f9846';
    ctx.fillRect(sx + TILE_SIZE - 5, sy, 5, 2);
    ctx.fillRect(sx + TILE_SIZE - 3, sy + 2, 3, 2);
    ctx.fillRect(sx + TILE_SIZE - 2, sy + 4, 2, 1);
    ctx.fillStyle = '#dfd2be';
    ctx.fillRect(sx + TILE_SIZE - 6, sy + 2, 2, 2);
    ctx.fillRect(sx + TILE_SIZE - 4, sy + 4, 2, 2);
    ctx.fillStyle = '#7fc055';
    ctx.fillRect(sx + TILE_SIZE - 3, sy + 1, 2, 2);
  }
  if (gDown && gLeft) {
    ctx.fillStyle = '#5f9846';
    ctx.fillRect(sx, sy + TILE_SIZE - 2, 5, 2);
    ctx.fillRect(sx, sy + TILE_SIZE - 4, 3, 2);
    ctx.fillRect(sx, sy + TILE_SIZE - 5, 2, 1);
    ctx.fillStyle = '#d8cab4';
    ctx.fillRect(sx + 4, sy + TILE_SIZE - 4, 2, 2);
    ctx.fillRect(sx + 2, sy + TILE_SIZE - 6, 2, 2);
    ctx.fillStyle = '#79ba52';
    ctx.fillRect(sx + 1, sy + TILE_SIZE - 3, 2, 2);
  }
  if (gDown && gRight) {
    ctx.fillStyle = '#5f9846';
    ctx.fillRect(sx + TILE_SIZE - 5, sy + TILE_SIZE - 2, 5, 2);
    ctx.fillRect(sx + TILE_SIZE - 3, sy + TILE_SIZE - 4, 3, 2);
    ctx.fillRect(sx + TILE_SIZE - 2, sy + TILE_SIZE - 5, 2, 1);
    ctx.fillStyle = '#cfc0a9';
    ctx.fillRect(sx + TILE_SIZE - 6, sy + TILE_SIZE - 4, 2, 2);
    ctx.fillRect(sx + TILE_SIZE - 4, sy + TILE_SIZE - 6, 2, 2);
    ctx.fillStyle = '#79ba52';
    ctx.fillRect(sx + TILE_SIZE - 3, sy + TILE_SIZE - 3, 2, 2);
  }
}

/**
 * Draws the ornate circular golden-slate inlaid compass mosaic ring around the Central Plaza Fountain.
 * Centered at world `(800, 576)` in 3/4 RPG perspective directly onto the limestone flagstones.
 */
function drawPlazaCompassMosaic(ctx: CanvasRenderingContext2D, camX: number, camY: number) {
  const cx = Math.round(800 - camX);
  const cy = Math.round(576 - camY);
  if (cx < -180 || cx > RPG_W + 180 || cy < -140 || cy > RPG_H + 140) return;

  ctx.save();

  // Outer grand inlaid slate & gold plaza courtyard ring
  ctx.strokeStyle = 'rgba(71, 85, 105, 0.42)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 146, 102, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(217, 179, 108, 0.72)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 142, 99, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Main fountain compass mosaic medallion rings
  ctx.strokeStyle = 'rgba(66, 77, 92, 0.62)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 104, 72, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#d6ae65';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 104, 72, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#f2dfa8';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 100, 69, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Inner slate ring hugging the fountain stone rim
  ctx.strokeStyle = 'rgba(71, 85, 105, 0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 80, 55, 0, 0, Math.PI * 2);
  ctx.stroke();

  // 8-point cardinal & intercardinal inlaid compass star rays + tessera diamonds
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    const isCardinal = i % 2 === 0;
    const innerR = isCardinal ? 54 : 62;
    const outerR = isCardinal ? 136 : 114;
    const tipX = cx + Math.cos(angle) * outerR;
    const tipY = cy + Math.sin(angle) * (outerR * 0.7);
    const baseX = cx + Math.cos(angle) * innerR;
    const baseY = cy + Math.sin(angle) * (innerR * 0.7);
    const perpX = -Math.sin(angle) * (isCardinal ? 9 : 6);
    const perpY = Math.cos(angle) * (isCardinal ? 6 : 4);

    // Slate outline ray
    ctx.fillStyle = 'rgba(71, 85, 105, 0.55)';
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.lineTo(baseX + perpX, baseY + perpY);
    ctx.lineTo(baseX - perpX, baseY - perpY);
    ctx.closePath();
    ctx.fill();

    // Golden-limestone lit half of compass point
    ctx.fillStyle = isCardinal ? 'rgba(227, 192, 118, 0.85)' : 'rgba(212, 176, 106, 0.65)';
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.lineTo(baseX + perpX * 0.65, baseY + perpY * 0.65);
    ctx.lineTo(baseX, baseY);
    ctx.closePath();
    ctx.fill();

    // Decorative gold-slate diamond tessera along the mosaic ring
    const mx = Math.round(cx + Math.cos(angle) * 104);
    const my = Math.round(cy + Math.sin(angle) * 72);
    ctx.fillStyle = '#475569';
    ctx.fillRect(mx - 4, my - 3, 8, 6);
    ctx.fillStyle = '#f3dca0';
    ctx.fillRect(mx - 2, my - 2, 4, 4);
  }

  // 16 subtle inlaid mosaic tessera stones around the main compass ring
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8 + Math.PI / 16;
    const tx = Math.round(cx + Math.cos(a) * 92);
    const ty = Math.round(cy + Math.sin(a) * 64);
    ctx.fillStyle = i % 2 === 0 ? '#5b6c80' : '#c9a45f';
    ctx.fillRect(tx - 2, ty - 1, 4, 3);
  }

  ctx.restore();
}

interface LilyCluster {
  x: number;
  y: number;
  hasLotus: boolean;
  lotusColor: string;
  phase: number;
}

const CANAL_LILY_CLUSTERS: LilyCluster[] = [
  { x: 132, y: 758, hasLotus: true, lotusColor: '#f472b6', phase: 0.2 },
  { x: 242, y: 778, hasLotus: false, lotusColor: '#fbcfe8', phase: 1.4 },
  { x: 472, y: 756, hasLotus: true, lotusColor: '#f472b6', phase: 2.1 },
  { x: 562, y: 780, hasLotus: true, lotusColor: '#fda4af', phase: 0.9 },
  { x: 688, y: 758, hasLotus: false, lotusColor: '#f472b6', phase: 3.0 },
  { x: 924, y: 778, hasLotus: true, lotusColor: '#f472b6', phase: 1.8 },
  { x: 1054, y: 756, hasLotus: false, lotusColor: '#fbcfe8', phase: 2.7 },
  { x: 1154, y: 776, hasLotus: true, lotusColor: '#fda4af', phase: 0.5 },
  { x: 1388, y: 762, hasLotus: true, lotusColor: '#f472b6', phase: 2.2 },
];

interface KoiFishDef {
  cx: number;
  cy: number;
  ax: number;
  ay: number;
  speed: number;
  phase: number;
  body: string;
  accent: string;
  fin: string;
}

const CANAL_KOI_FISH: KoiFishDef[] = [
  {
    cx: 586,
    cy: 769,
    ax: 114,
    ay: 11,
    speed: 0.00055,
    phase: 0.4,
    body: '#f97316',
    accent: '#ffedd5',
    fin: '#fdba74',
  },
  {
    cx: 604,
    cy: 774,
    ax: 94,
    ay: 9,
    speed: 0.00046,
    phase: 3.1,
    body: '#f8fafc',
    accent: '#ef4444',
    fin: '#fecaca',
  },
  {
    cx: 1044,
    cy: 768,
    ax: 118,
    ay: 11,
    speed: 0.00052,
    phase: 1.7,
    body: '#f59e0b',
    accent: '#fef3c7',
    fin: '#fde047',
  },
  {
    cx: 194,
    cy: 771,
    ax: 82,
    ay: 10,
    speed: 0.00048,
    phase: 2.4,
    body: '#fb7185',
    accent: '#fff1f2',
    fin: '#fed7aa',
  },
  {
    cx: 1414,
    cy: 771,
    ax: 64,
    ay: 9,
    speed: 0.00058,
    phase: 4.5,
    body: '#ea580c',
    accent: '#fde047',
    fin: '#fdba74',
  },
];

const JIANGNAN_LILY_CLUSTERS: LilyCluster[] = [
  { x: 112, y: 504, hasLotus: true, lotusColor: '#f472b6', phase: 0.3 },
  { x: 248, y: 522, hasLotus: true, lotusColor: '#fda4af', phase: 1.5 },
  { x: 364, y: 502, hasLotus: false, lotusColor: '#fbcfe8', phase: 2.4 },
  { x: 564, y: 518, hasLotus: true, lotusColor: '#f472b6', phase: 0.8 },
  { x: 676, y: 500, hasLotus: true, lotusColor: '#fbcfe8', phase: 2.1 },
  { x: 896, y: 520, hasLotus: true, lotusColor: '#fda4af', phase: 1.2 },
  { x: 1016, y: 502, hasLotus: false, lotusColor: '#f472b6', phase: 2.9 },
  { x: 1244, y: 518, hasLotus: true, lotusColor: '#f472b6', phase: 0.6 },
  { x: 1388, y: 504, hasLotus: true, lotusColor: '#fda4af', phase: 1.9 },
  { x: 1492, y: 524, hasLotus: false, lotusColor: '#fbcfe8', phase: 3.1 },
];

const JIANGNAN_KOI_FISH: KoiFishDef[] = [
  {
    cx: 236,
    cy: 512,
    ax: 112,
    ay: 10,
    speed: 0.0005,
    phase: 0.5,
    body: '#f97316',
    accent: '#ffedd5',
    fin: '#fdba74',
  },
  {
    cx: 642,
    cy: 514,
    ax: 86,
    ay: 9,
    speed: 0.00048,
    phase: 2.2,
    body: '#f8fafc',
    accent: '#ef4444',
    fin: '#fecaca',
  },
  {
    cx: 964,
    cy: 511,
    ax: 88,
    ay: 10,
    speed: 0.00054,
    phase: 1.1,
    body: '#f59e0b',
    accent: '#fef3c7',
    fin: '#fde047',
  },
  {
    cx: 1356,
    cy: 513,
    ax: 118,
    ay: 10,
    speed: 0.00046,
    phase: 3.7,
    body: '#fb7185',
    accent: '#fff1f2',
    fin: '#fed7aa',
  },
  {
    cx: 650,
    cy: 508,
    ax: 72,
    ay: 8,
    speed: 0.00058,
    phase: 4.8,
    body: '#ea580c',
    accent: '#fde047',
    fin: '#fdba74',
  },
];

/** Renders floating green lily pads, pink lotus blooms, and animated swimming Koi fish inside a canal band */
function drawCanalLifeBand(
  ctx: CanvasRenderingContext2D,
  camX: number,
  camY: number,
  now: number,
  yMin: number,
  yMax: number,
  lilies: readonly LilyCluster[],
  koiList: readonly KoiFishDef[]
) {
  // Quick vertical frustum cull for canal band
  if (yMin - camY > RPG_H + 24 || yMax - camY < -24) return;

  // 1. Animated swimming Koi fish gliding gently beneath the water sheen
  for (const koi of koiList) {
    const t = now * koi.speed + koi.phase;
    const wx = koi.cx + Math.sin(t) * koi.ax;
    const wy = koi.cy + Math.sin(t * 2) * koi.ay;
    const sx = Math.round(wx - camX);
    const sy = Math.round(wy - camY);
    if (sx < -24 || sx > RPG_W + 24 || sy < -24 || sy > RPG_H + 24) continue;

    // Velocity tangent for natural swim heading
    const vx = Math.cos(t) * koi.ax * koi.speed;
    const vy = 2 * Math.cos(t * 2) * koi.ay * koi.speed;
    const angle = Math.atan2(vy, vx);
    const wag = Math.sin(now / 130 + koi.phase * 3) * 0.35;

    ctx.save();
    ctx.translate(sx, sy);

    // Expanding soft water surface ripple behind koi
    const rp = (now / 950 + koi.phase) % 1;
    ctx.strokeStyle = `rgba(186, 230, 253, ${((1 - rp) * 0.34).toFixed(2)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(0, 0, 4 + rp * 10, 2 + rp * 5, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.rotate(angle);

    // Underwater dark teal depth shadow
    ctx.fillStyle = 'rgba(7, 30, 48, 0.38)';
    ctx.fillRect(-7, 1, 13, 4);

    // Pectoral fins
    ctx.fillStyle = koi.fin;
    ctx.fillRect(0, -4, 3, 2);
    ctx.fillRect(0, 2, 3, 2);

    // Koi body (sleek pixel silhouette with calico accent dorsal spot)
    ctx.fillStyle = koi.body;
    ctx.fillRect(-5, -2, 11, 4);
    ctx.fillRect(5, -1, 2, 2); // rounded nose
    ctx.fillStyle = koi.accent;
    ctx.fillRect(-2, -2, 4, 3);
    ctx.fillRect(3, -1, 2, 1);

    // Swishing tail fin
    const tailY = Math.round(Math.sin(wag * 4) * 1.5);
    ctx.fillStyle = koi.fin;
    ctx.fillRect(-8, -1 + tailY, 3, 2);
    ctx.fillRect(-10, -2 + tailY, 2, 4);

    ctx.restore();
  }

  // 2. Floating notched green lily pads & delicate pink lotus flowers
  for (const pad of lilies) {
    const bob = Math.sin(now / 880 + pad.phase) * 1.1;
    const sx = Math.round(pad.x - camX);
    const sy = Math.round(pad.y + bob - camY);
    if (sx < -28 || sx > RPG_W + 28 || sy < -24 || sy > RPG_H + 24) continue;

    // Gentle concentric water sheen ring around main pad
    const rp = (Math.sin(now / 700 + pad.phase) + 1) / 2;
    ctx.strokeStyle = `rgba(186, 230, 253, ${(0.16 + rp * 0.16).toFixed(2)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(sx, sy + 1, 10 + rp * 2, 6 + rp, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Helper to draw a hand-pixelled notched floating lily pad
    const drawPad = (px: number, py: number, rx: number, ry: number, notchRight: boolean) => {
      // Soft water shadow underneath pad
      ctx.fillStyle = 'rgba(7, 34, 52, 0.35)';
      ctx.beginPath();
      ctx.ellipse(px, py + 2, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      // Deep emerald rim & sunlit pad leaf
      ctx.fillStyle = '#225e33';
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#409446';
      ctx.beginPath();
      ctx.ellipse(px - 0.5, py - 0.5, Math.max(2, rx - 1.5), Math.max(1.5, ry - 1), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6ec25a';
      ctx.fillRect(
        Math.round(px - rx * 0.45),
        Math.round(py - ry * 0.45),
        Math.max(2, Math.round(rx * 0.7)),
        2
      );
      // Signature lily-pad V-notch
      ctx.fillStyle = '#207fa3';
      ctx.fillRect(
        notchRight ? Math.round(px + rx * 0.35) : Math.round(px - rx * 0.85),
        Math.round(py - 1),
        Math.max(2, Math.round(rx * 0.55)),
        2
      );
    };

    // Companion smaller lily pads
    drawPad(sx - 11, sy + 3, 5.5, 3.5, true);
    drawPad(sx + 10, sy - 2, 4.5, 3, false);
    // Main hero lily pad
    drawPad(sx, sy, 8, 5, pad.phase > 1.5);

    // Delicate blooming pink lotus flower perched on the lily pad
    if (pad.hasLotus) {
      ctx.fillStyle = '#be185d';
      ctx.fillRect(sx - 4, sy - 3, 8, 3);
      ctx.fillStyle = pad.lotusColor;
      ctx.fillRect(sx - 3, sy - 5, 6, 3);
      ctx.fillRect(sx - 4, sy - 4, 2, 2);
      ctx.fillRect(sx + 2, sy - 4, 2, 2);
      ctx.fillStyle = '#fce7f3';
      ctx.fillRect(sx - 2, sy - 6, 4, 2);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(sx - 1, sy - 4, 2, 1);
    }
  }
}

/** Renders floating green lily pads, pink lotus blooms, and animated swimming Koi fish inside the town canal */
function drawCanalLife(ctx: CanvasRenderingContext2D, camX: number, camY: number, now: number) {
  drawCanalLifeBand(ctx, camX, camY, now, 736, 800, CANAL_LILY_CLUSTERS, CANAL_KOI_FISH);
}

/**
 * Sleek California Silicon Valley tech-quad courtyard circuit inlays & animated fiber-optic pulses
 * rendered flush into the limestone central quad around the Silicon fountain.
 */
function drawSiliconQuadAccents(
  ctx: CanvasRenderingContext2D,
  map: WorldMap2D,
  camX: number,
  camY: number,
  now: number
) {
  const fountain = map.buildings.find((b) => b.artId === 'bldg_fountain');
  const wx = fountain ? fountain.x : 800;
  const wy = fountain ? fountain.footY - 14 : 554;
  const cx = Math.round(wx - camX);
  const cy = Math.round(wy - camY);
  if (cx < -220 || cx > RPG_W + 220 || cy < -180 || cy > RPG_H + 180) return;

  ctx.save();

  // Outer brushed-titanium octagonal courtyard inlay ring
  ctx.strokeStyle = 'rgba(51, 65, 85, 0.45)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 148, 96, 0, 0, Math.PI * 2);
  ctx.stroke();

  const pulse = 0.55 + ((Math.sin(now / 650) + 1) / 2) * 0.35;
  ctx.strokeStyle = `rgba(56, 189, 248, ${(0.32 * pulse).toFixed(2)})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 144, 93, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Inner luminous emerald-cyan fiber-optic fountain collar
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.5)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 94, 62, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = `rgba(118, 185, 0, ${(0.45 * pulse).toFixed(2)})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 94, 62, 0, 0, Math.PI * 2);
  ctx.stroke();

  // 4 PCB-style architectural fiber-optic bus traces radiating N/S/E/W + traveling data packets
  const packetT = (now / 1400) % 1;
  const traces: ReadonlyArray<{ x1: number; y1: number; x2: number; y2: number; col: string }> = [
    { x1: cx - 94, y1: cy, x2: cx - 172, y2: cy, col: '#38bdf8' },
    { x1: cx + 94, y1: cy, x2: cx + 172, y2: cy, col: '#76b900' },
    { x1: cx, y1: cy - 62, x2: cx, y2: cy - 118, col: '#38bdf8' },
    { x1: cx, y1: cy + 62, x2: cx, y2: cy + 114, col: '#a78bfa' },
  ];
  for (const tr of traces) {
    ctx.strokeStyle = 'rgba(30, 41, 59, 0.42)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(tr.x1, tr.y1);
    ctx.lineTo(tr.x2, tr.y2);
    ctx.stroke();

    ctx.strokeStyle = hexToRgba(tr.col, 0.45);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(tr.x1, tr.y1);
    ctx.lineTo(tr.x2, tr.y2);
    ctx.stroke();

    // Glowing terminal pad at outer end
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(Math.round(tr.x2) - 4, Math.round(tr.y2) - 4, 8, 8);
    ctx.fillStyle = tr.col;
    ctx.fillRect(Math.round(tr.x2) - 2, Math.round(tr.y2) - 2, 4, 4);

    // Animated data packet gliding smoothly along the courtyard trace
    const px = Math.round(tr.x1 + (tr.x2 - tr.x1) * packetT);
    const py = Math.round(tr.y1 + (tr.y2 - tr.y1) * packetT);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(px - 2, py - 2, 4, 4);
    ctx.fillStyle = hexToRgba(tr.col, 0.65);
    ctx.fillRect(px - 3, py - 3, 6, 6);
  }

  // 8 brushed-steel tech node chevrons around the outer quad ring
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const nx = Math.round(cx + Math.cos(a) * 144);
    const ny = Math.round(cy + Math.sin(a) * 93);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(nx - 4, ny - 3, 8, 6);
    ctx.fillStyle = i % 2 === 0 ? '#38bdf8' : '#76b900';
    ctx.fillRect(nx - 2, ny - 1, 4, 2);
  }

  ctx.restore();
}

/**
 * Romantic Parisian starburst fountain mosaic + Seine riverside blue-teal shimmering water reflections
 * for the Frontier Starport district (`regionalTheme === 'frontier'`).
 */
function drawFrontierWaterfrontAndPlaza(
  ctx: CanvasRenderingContext2D,
  map: WorldMap2D,
  camX: number,
  camY: number,
  now: number
) {
  // 1. Subtle Parisian brass & starlight compass medallion under the central Frontier fountain
  const fountain = map.buildings.find((b) => b.artId === 'bldg_fountain');
  if (fountain) {
    const cx = Math.round(fountain.x - camX);
    const cy = Math.round(fountain.footY - 14 - camY);
    if (cx > -180 && cx < RPG_W + 180 && cy > -140 && cy < RPG_H + 140) {
      ctx.save();
      ctx.strokeStyle = 'rgba(49, 46, 129, 0.36)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 134, 88, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(234, 179, 8, 0.62)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 130, 85, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(192, 132, 252, 0.42)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 92, 60, 0, 0, Math.PI * 2);
      ctx.stroke();

      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        const tx = Math.round(cx + Math.cos(a) * 112);
        const ty = Math.round(cy + Math.sin(a) * 73);
        ctx.fillStyle = i % 2 === 0 ? '#fde047' : '#c084fc';
        ctx.fillRect(tx - 2, ty - 2, 4, 3);
      }
      ctx.restore();
    }
  }

  // 2. Shimmering blue-teal Seine Starport water glaze & animated starlight wave ribbons
  const c0 = Math.max(0, Math.floor(camX / TILE_SIZE));
  const c1 = Math.min(map.cols - 1, Math.ceil((camX + RPG_W) / TILE_SIZE));
  const r0 = Math.max(0, Math.floor(camY / TILE_SIZE));
  const r1 = Math.min(map.rows - 1, Math.ceil((camY + RPG_H) / TILE_SIZE));

  ctx.save();
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      if (map.tiles[r * map.cols + c] !== 'canal_water') continue;
      const sx = Math.round(c * TILE_SIZE - camX);
      const sy = Math.round(r * TILE_SIZE - camY);

      // Rich Parisian Seine blue-teal luminescent depth tint (deeper toward southern open water)
      const depthAlpha = Math.min(0.32, 0.14 + Math.max(0, r - 23) * 0.045);
      ctx.fillStyle = `rgba(14, 116, 144, ${depthAlpha.toFixed(2)})`;
      ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);

      // Gliding sunlit/starlit turquoise-cyan horizontal shimmer ribbons
      const h = tileHash(c, r);
      const phase = now / 520 + c * 0.85 + r * 1.4;
      const shift = Math.round(Math.sin(phase) * 4);
      const glintAlpha = 0.24 + ((Math.sin(phase * 1.3 + h) + 1) / 2) * 0.34;
      ctx.fillStyle = `rgba(125, 211, 252, ${glintAlpha.toFixed(2)})`;
      ctx.fillRect(sx + 4 + shift, sy + 9 + (h % 6), 11, 1);
      ctx.fillStyle = `rgba(224, 242, 254, ${(glintAlpha * 0.85).toFixed(2)})`;
      ctx.fillRect(sx + 16 - shift, sy + 21 + ((h >> 2) % 5), 8, 1);

      // Occasional sparkling starlight glint flecks mirrored in the Seine
      if ((h + Math.floor(now / 420)) % 5 === 0) {
        ctx.fillStyle = 'rgba(254, 249, 195, 0.72)';
        ctx.fillRect(sx + 6 + (h % 18), sy + 6 + ((h >> 4) % 18), 2, 2);
      }

      // Soft warm golden promenade lantern reflections along the northern waterfront bank (row 24)
      if (r === 24 && c % 4 === 1) {
        const wobble = Math.round(Math.sin(now / 380 + c) * 2);
        ctx.fillStyle = 'rgba(253, 224, 71, 0.24)';
        ctx.fillRect(sx + 10 + wobble, sy + 13, 12, 2);
        ctx.fillStyle = 'rgba(251, 191, 36, 0.16)';
        ctx.fillRect(sx + 12 - wobble, sy + 18, 8, 2);
        ctx.fillRect(sx + 13 + wobble, sy + 23, 6, 2);
      }
    }
  }
  ctx.restore();
}

/** Draws carved stone-and-brass corner lantern posts anchoring the 4 corners of both canal bridges */
function drawBridgeLanternPost(
  ctx: CanvasRenderingContext2D,
  wx: number,
  wy: number,
  camX: number,
  camY: number,
  isLit: boolean,
  now: number
) {
  const sx = Math.round(wx - camX);
  const sy = Math.round(wy - camY);
  if (sx < -36 || sx > RPG_W + 36 || sy < -36 || sy > RPG_H + 36) return;

  // Stone abutment plinth
  ctx.fillStyle = 'rgba(10, 14, 24, 0.34)';
  ctx.fillRect(sx - 6, sy - 2, 12, 4);
  ctx.fillStyle = '#2b1e1a';
  ctx.fillRect(sx - 5, sy - 16, 10, 15);
  ctx.fillStyle = '#8b7b69';
  ctx.fillRect(sx - 4, sy - 15, 8, 13);
  ctx.fillStyle = '#d8cbb7';
  ctx.fillRect(sx - 4, sy - 15, 5, 11);
  ctx.fillStyle = '#efe6d6';
  ctx.fillRect(sx - 5, sy - 17, 10, 2);

  // Brass lantern housing perched atop stone post
  ctx.fillStyle = '#241a18';
  ctx.fillRect(sx - 4, sy - 26, 8, 9);
  ctx.fillStyle = isLit ? '#fef08a' : '#fde68a';
  ctx.fillRect(sx - 3, sy - 24, 6, 6);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(sx - 1, sy - 23, 2, 3);
  // Peaked dark copper lantern cap
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(sx - 5, sy - 27, 10, 2);
  ctx.fillRect(sx - 3, sy - 29, 6, 2);
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(sx - 1, sy - 30, 2, 1);

  // Warm ambient glow halo (gentle warm glint in daytime, radiant golden halo at sunset/night)
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const flicker = 0.85 + Math.sin(now / 520 + wx) * 0.15;
  const radius = isLit ? 38 : 18;
  const alpha = isLit ? 0.34 * flicker : 0.14 * flicker;
  const g = ctx.createRadialGradient(sx, sy - 21, 2, sx, sy - 18, radius);
  g.addColorStop(0, `rgba(254, 240, 138, ${(alpha * 1.4).toFixed(2)})`);
  g.addColorStop(0.55, `rgba(251, 191, 36, ${(alpha * 0.55).toFixed(2)})`);
  g.addColorStop(1, 'rgba(251, 146, 60, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(sx, sy - 18, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGroundLayer(
  ctx: CanvasRenderingContext2D,
  map: WorldMap2D,
  camX: number,
  camY: number,
  now: number
) {
  const atlas = getBakedTileset();
  const c0 = Math.max(0, Math.floor(camX / TILE_SIZE));
  const c1 = Math.min(map.cols - 1, Math.ceil((camX + RPG_W) / TILE_SIZE));
  const r0 = Math.max(0, Math.floor(camY / TILE_SIZE));
  const r1 = Math.min(map.rows - 1, Math.ceil((camY + RPG_H) / TILE_SIZE));
  const waterFrameCount = atlas ? atlas.waterFrames.length : 4;
  const waterIdx = Math.floor(now / 320) % waterFrameCount;

  // Pass 1: Base baked 32-bit organic tiles + auto-tiling curbs + stone canal embankments
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      const kind = map.tiles[r * map.cols + c];
      const sx = Math.round(c * TILE_SIZE - camX);
      const sy = Math.round(r * TILE_SIZE - camY);

      if (atlas) {
        if (kind === 'canal_water') {
          const fIdx = (waterIdx + (r % 2) * 2) % waterFrameCount;
          ctx.drawImage(atlas.waterFrames[fIdx], sx, sy);
        } else {
          const list = atlas.variants[kind];
          const v = list[tileHash(c, r) % list.length];
          ctx.drawImage(v, sx, sy);
        }
      } else {
        ctx.fillStyle = kind === 'canal_water' ? '#1e7496' : '#5f9846';
        ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
      }

      const up = r > 0 ? map.tiles[(r - 1) * map.cols + c] : kind;
      const down = r < map.rows - 1 ? map.tiles[(r + 1) * map.cols + c] : kind;
      const left = c > 0 ? map.tiles[r * map.cols + (c - 1)] : kind;
      const right = c < map.cols - 1 ? map.tiles[r * map.cols + (c + 1)] : kind;

      if (kind === 'canal_water') {
        // Multi-course stone canal masonry embankment + mossy crevices + animated waterline glint
        if (up !== 'canal_water' && up !== 'wood_bridge' && up !== 'wood_dock') {
          // Carved limestone coping lip
          ctx.fillStyle = '#ede4d5';
          ctx.fillRect(sx, sy, TILE_SIZE, 2);
          ctx.fillStyle = '#c8baa4';
          ctx.fillRect(sx, sy + 2, TILE_SIZE, 2);
          // Ashlar masonry retaining wall
          ctx.fillStyle = '#6f6459';
          ctx.fillRect(sx, sy + 4, TILE_SIZE, 7);
          const h = tileHash(c, r);
          for (let bx = 0; bx < TILE_SIZE; bx += 8) {
            ctx.fillStyle = (bx / 8 + c) % 2 === 0 ? '#8c7e70' : '#7d7063';
            ctx.fillRect(sx + bx + 1, sy + 4, 6, 3);
            ctx.fillStyle = (bx / 8 + c) % 2 === 0 ? '#675c52' : '#74685c';
            ctx.fillRect(sx + bx, sy + 8, 7, 2);
          }
          // Damp waterline darkening + mossy emerald crevices hanging down masonry
          ctx.fillStyle = '#3c4e54';
          ctx.fillRect(sx, sy + 10, TILE_SIZE, 1);
          if (h % 3 !== 0) {
            const mx = 3 + (h % 20);
            ctx.fillStyle = '#386b31';
            ctx.fillRect(sx + mx, sy + 3, 5, 4);
            ctx.fillRect(sx + mx + 1, sy + 7, 3, 2);
            ctx.fillStyle = '#65a349';
            ctx.fillRect(sx + mx + 1, sy + 3, 3, 2);
          }
          // Soft rippling canal wall shadow + sunlit water-lapping crest
          ctx.fillStyle = 'rgba(7, 26, 44, 0.36)';
          ctx.fillRect(sx, sy + 11, TILE_SIZE, 4);
          const waveShift = Math.round(Math.sin(now / 420 + c * 0.9) * 2);
          ctx.fillStyle = 'rgba(186, 230, 253, 0.42)';
          ctx.fillRect(sx + 4 + waveShift, sy + 11, 10, 1);
          ctx.fillRect(sx + 19 - waveShift, sy + 12, 7, 1);
        }
        if (down !== 'canal_water' && down !== 'wood_bridge') {
          // South carved limestone coping ledge + overhanging moss
          ctx.fillStyle = 'rgba(8, 28, 44, 0.28)';
          ctx.fillRect(sx, sy + TILE_SIZE - 8, TILE_SIZE, 3);
          ctx.fillStyle = '#6c6054';
          ctx.fillRect(sx, sy + TILE_SIZE - 5, TILE_SIZE, 5);
          ctx.fillStyle = '#b9a892';
          ctx.fillRect(sx, sy + TILE_SIZE - 4, TILE_SIZE, 3);
          ctx.fillStyle = '#e5dac7';
          ctx.fillRect(sx, sy + TILE_SIZE - 4, TILE_SIZE, 1);
          ctx.fillStyle = '#7b6e60';
          for (let bx = 7; bx < TILE_SIZE; bx += 8) {
            ctx.fillRect(sx + bx, sy + TILE_SIZE - 4, 1, 4);
          }
          if (tileHash(c, r + 5) % 4 === 0) {
            ctx.fillStyle = '#4c873a';
            ctx.fillRect(sx + 10, sy + TILE_SIZE - 5, 5, 2);
            ctx.fillStyle = '#7ec054';
            ctx.fillRect(sx + 11, sy + TILE_SIZE - 5, 3, 1);
          }
        }
      } else if (kind === 'wood_bridge') {
        // Carved stone-and-red-cedar arched bridge balustrades + stone abutment trim
        if (up !== 'wood_bridge') {
          ctx.fillStyle = '#c8b8a2';
          ctx.fillRect(sx, sy, TILE_SIZE, 3);
          ctx.fillStyle = '#7a6958';
          ctx.fillRect(sx, sy + 3, TILE_SIZE, 1);
        }
        if (down !== 'wood_bridge') {
          ctx.fillStyle = '#c8b8a2';
          ctx.fillRect(sx, sy + TILE_SIZE - 3, TILE_SIZE, 3);
          ctx.fillStyle = '#7a6958';
          ctx.fillRect(sx, sy + TILE_SIZE - 4, TILE_SIZE, 1);
        }
        if (left === 'canal_water') {
          ctx.fillStyle = '#331d11';
          ctx.fillRect(sx, sy, 6, TILE_SIZE);
          ctx.fillStyle = '#925734';
          ctx.fillRect(sx + 1, sy, 4, TILE_SIZE);
          ctx.fillStyle = '#d99e6b';
          ctx.fillRect(sx + 1, sy, 2, TILE_SIZE);
          // Carved rhythmic timber balusters & stone post accents
          for (let by = 4; by < TILE_SIZE; by += 8) {
            ctx.fillStyle = '#5c331d';
            ctx.fillRect(sx + 4, sy + by, 2, 3);
            ctx.fillStyle = '#c8b9a3';
            ctx.fillRect(sx + 1, sy + by, 3, 2);
          }
        }
        if (right === 'canal_water') {
          ctx.fillStyle = '#331d11';
          ctx.fillRect(sx + TILE_SIZE - 6, sy, 6, TILE_SIZE);
          ctx.fillStyle = '#925734';
          ctx.fillRect(sx + TILE_SIZE - 5, sy, 4, TILE_SIZE);
          ctx.fillStyle = '#d99e6b';
          ctx.fillRect(sx + TILE_SIZE - 4, sy, 2, TILE_SIZE);
          for (let by = 4; by < TILE_SIZE; by += 8) {
            ctx.fillStyle = '#5c331d';
            ctx.fillRect(sx + TILE_SIZE - 6, sy + by, 2, 3);
            ctx.fillStyle = '#c8b9a3';
            ctx.fillRect(sx + TILE_SIZE - 4, sy + by, 3, 2);
          }
        }
      } else if (kind === 'wood_dock') {
        // Sturdy waterfront pier deck edging & submerged oak pilings
        if (left === 'canal_water') {
          ctx.fillStyle = '#3a2214';
          ctx.fillRect(sx, sy, 3, TILE_SIZE);
          ctx.fillStyle = '#be8a5e';
          ctx.fillRect(sx + 1, sy, 1, TILE_SIZE);
        }
        if (right === 'canal_water') {
          ctx.fillStyle = '#3a2214';
          ctx.fillRect(sx + TILE_SIZE - 3, sy, 3, TILE_SIZE);
          ctx.fillStyle = '#be8a5e';
          ctx.fillRect(sx + TILE_SIZE - 2, sy, 1, TILE_SIZE);
        }
        if (down === 'canal_water') {
          ctx.fillStyle = '#3b2314';
          ctx.fillRect(sx, sy + TILE_SIZE - 4, TILE_SIZE, 4);
          ctx.fillStyle = '#6f4528';
          ctx.fillRect(sx + 3, sy + TILE_SIZE - 2, 5, 6);
          ctx.fillRect(sx + TILE_SIZE - 8, sy + TILE_SIZE - 2, 5, 6);
          ctx.fillStyle = 'rgba(186, 230, 253, 0.45)';
          ctx.fillRect(sx + 2, sy + TILE_SIZE + 3, 7, 1);
          ctx.fillRect(sx + TILE_SIZE - 9, sy + TILE_SIZE + 3, 7, 1);
        }
      } else if (kind === 'cobble' || kind === 'plaza_stone') {
        drawPavedAutoTileEdges(ctx, kind, up, down, left, right, sx, sy, c, r);
      } else if (kind === 'hedge' && down !== 'hedge') {
        // Soft dappled shadow cast south of garden hedges
        ctx.fillStyle = 'rgba(14, 34, 20, 0.24)';
        ctx.fillRect(sx, sy + TILE_SIZE, TILE_SIZE, 5);
      }
    }
  }

  // Pass 2 & 3: Regional Ground Medallions & Living Water Life
  const theme = map.regionalTheme ?? 'town';
  if (theme === 'town') {
    // Central Plaza Golden-Slate Inlaid Compass Mosaic Ring (underneath Fountain & Actors)
    drawPlazaCompassMosaic(ctx, camX, camY);
    // Living Canal — Animated Swimming Koi Fish + Floating Lily Pads & Lotus Blooms
    drawCanalLife(ctx, camX, camY, now);
  } else if (theme === 'silicon') {
    drawSiliconQuadAccents(ctx, map, camX, camY, now);
  } else if (theme === 'jiangnan') {
    drawCanalLifeBand(ctx, camX, camY, now, 480, 544, JIANGNAN_LILY_CLUSTERS, JIANGNAN_KOI_FISH);
  } else if (theme === 'frontier') {
    drawFrontierWaterfrontAndPlaza(ctx, map, camX, camY, now);
  }
}

function drawBuildingPlaque(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  text: string,
  accent: string,
  active: boolean
) {
  ctx.font = '12px "FusionPixelZH", "Noto Sans SC", monospace';
  const w = Math.ceil(ctx.measureText(text).width + 14);
  const bx = Math.round(cx - w / 2);
  const by = Math.round(cy - 9);
  ctx.fillStyle = 'rgba(3, 6, 16, 0.5)';
  ctx.fillRect(bx + 1, by + 2, w, 19);
  ctx.fillStyle = active ? 'rgba(15, 23, 42, 0.94)' : 'rgba(10, 15, 31, 0.84)';
  ctx.fillRect(bx, by, w, 19);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.fillRect(bx + 1, by + 1, w - 2, 1);
  ctx.strokeStyle = active ? '#fef08a' : accent;
  ctx.lineWidth = active ? 2 : 1.5;
  ctx.strokeRect(bx + 0.5, by + 0.5, w - 1, 18);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(4, 7, 18, 0.85)';
  ctx.fillText(text, cx + 1, cy + 1);
  ctx.fillStyle = active ? '#fef08a' : '#f8fafc';
  ctx.fillText(text, cx, cy);
}

/**
 * Renders a sleek, subtle glowing colored accent LED awning strip above an AI Giant HQ's entrance doorway
 * + a delicate matching floor threshold beacon so every HQ doorway reads instantly at a glance.
 */
function drawHqDoorwayLedAwning(
  ctx: CanvasRenderingContext2D,
  artId: BuildingArtId,
  sx: number,
  sy: number,
  renderW: number,
  renderH: number,
  brandColor: string,
  isLit: boolean,
  now: number,
  active: boolean
) {
  const heightRatio =
    artId === 'hq_silicon'
      ? 0.255
      : artId === 'hq_jiangnan'
        ? 0.235
        : artId === 'hq_frontier'
          ? 0.265
          : 0.25;
  const widthRatio = artId === 'hq_silicon' ? 0.295 : 0.28;
  const aw = Math.max(36, Math.round(renderW * widthRatio));
  const ax = Math.round(sx - aw / 2);
  const ay = Math.round(sy - renderH * heightRatio);
  const pulse = 0.78 + ((Math.sin(now / 620 + sx * 0.04) + 1) / 2) * 0.22;

  // Slim dark brushed-aluminum architectural awning housing
  ctx.fillStyle = 'rgba(9, 13, 26, 0.88)';
  ctx.fillRect(ax - 2, ay - 2, aw + 4, 6);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.fillRect(ax - 1, ay - 1, aw + 2, 1);

  // Colored LED accent light bar + bright specular filament core
  ctx.fillStyle = active ? '#fef08a' : brandColor;
  ctx.fillRect(ax, ay, aw, 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.fillRect(ax + 4, ay, Math.max(4, aw - 8), 1);

  // Tiny crisp glowing end-cap diodes
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(ax, ay, 2, 2);
  ctx.fillRect(ax + aw - 2, ay, 2, 2);

  // Soft luminous colored canopy glow spill (stronger at dusk/night or when hovering/standing at door)
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const glowAlpha = (active ? 0.44 : isLit ? 0.36 : 0.2) * pulse;
  const g = ctx.createRadialGradient(sx, ay + 1, 2, sx, ay + 3, Math.round(aw * 0.72));
  g.addColorStop(0, hexToRgba(brandColor, glowAlpha));
  g.addColorStop(0.55, hexToRgba(brandColor, glowAlpha * 0.42));
  g.addColorStop(1, hexToRgba(brandColor, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(sx, ay + 4, Math.round(aw * 0.72), 14, 0, 0, Math.PI * 2);
  ctx.fill();

  // Subtle colored entrance doorway mat light bar right at threshold
  const matAlpha = (active ? 0.34 : isLit ? 0.24 : 0.12) * pulse;
  ctx.fillStyle = hexToRgba(brandColor, matAlpha);
  ctx.fillRect(sx - 13, sy - 2, 26, 3);
  ctx.restore();
}

/**
 * Crisp native 12px `FusionPixelZH` architectural roof/facade brand crest badge:
 * pairs a colored emblem chip (`brandGlyph`) with the localized HQ title (`brandBadge`),
 * framed in the company's signature `brandColor`.
 */
function drawHqBrandCrestBadge(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  brandGlyph: string | undefined,
  brandBadge: string,
  brandColor: string,
  active: boolean,
  now: number
) {
  ctx.save();
  ctx.font = '12px "FusionPixelZH", "Noto Sans SC", monospace';
  const glyph = brandGlyph?.trim() ?? '';
  const glyphW = glyph.length > 0 ? Math.ceil(ctx.measureText(glyph).width + 10) : 0;
  const badgeW = Math.ceil(ctx.measureText(brandBadge).width + 14);
  const totalW = glyphW + badgeW;
  const h = 20;
  const bx = Math.round(cx - totalW / 2);
  const by = Math.round(cy - h / 2);

  // Subtle ambient colored halo behind crest
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const glowA = active ? 0.28 : 0.14;
  ctx.fillStyle = hexToRgba(brandColor, glowA);
  ctx.fillRect(bx - 2, by - 2, totalW + 4, h + 4);
  ctx.restore();

  // Grounded drop shadow
  ctx.fillStyle = 'rgba(3, 6, 16, 0.58)';
  ctx.fillRect(bx + 2, by + 2, totalW, h);

  // Architectural dark slate label chamber
  ctx.fillStyle = active ? 'rgba(15, 23, 42, 0.96)' : 'rgba(9, 14, 28, 0.9)';
  ctx.fillRect(bx, by, totalW, h);

  // Left brand glyph crest chip filled in company's signature brandColor
  if (glyphW > 0) {
    ctx.fillStyle = active ? '#fef08a' : brandColor;
    ctx.fillRect(bx + 1, by + 1, glyphW - 1, h - 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.26)';
    ctx.fillRect(bx + 1, by + 1, glyphW - 1, 2);
  }

  // Top metallic highlight rim + crisp framed border
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.fillRect(bx + glyphW + 1, by + 1, badgeW - 2, 1);
  ctx.strokeStyle = active ? '#fef08a' : brandColor;
  ctx.lineWidth = active ? 2 : 1.5;
  ctx.strokeRect(bx + 0.5, by + 0.5, totalW - 1, h - 1);

  // Small downward architectural crest pointer notch anchoring badge to building roofline
  ctx.fillStyle = active ? '#fef08a' : brandColor;
  ctx.fillRect(cx - 3, by + h, 6, 2);
  ctx.fillRect(cx - 1, by + h + 2, 2, 2);

  // Crisp native 12px FusionPixelZH text rendering
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (glyphW > 0) {
    const gx = Math.round(bx + glyphW / 2);
    const useDarkInk = active || isBrightHex(brandColor);
    ctx.fillStyle = useDarkInk ? '#090d1a' : '#f8fafc';
    ctx.fillText(glyph, gx, cy + 0.5);
  }

  const tx = Math.round(bx + glyphW + badgeW / 2);
  ctx.fillStyle = 'rgba(4, 7, 18, 0.9)';
  ctx.fillText(brandBadge, tx + 1, cy + 1.5);
  ctx.fillStyle = active ? '#fef08a' : '#f8fafc';
  ctx.fillText(brandBadge, tx, cy + 0.5);

  // Subtle pulsing live beacon dot when player is hovering or at doorway
  if (active && Math.floor(now / 360) % 2 === 0) {
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(bx + totalW - 5, by + 3, 2, 2);
  }
  ctx.restore();
}

function drawBuildingEntity(
  ctx: CanvasRenderingContext2D,
  b: MapBuildingEntity,
  artMap: Partial<Record<BuildingArtId, HTMLImageElement>>,
  camX: number,
  camY: number,
  playerX: number,
  playerY: number,
  homeStage: 1 | 2 | 3 | 4,
  isLit: boolean,
  now: number,
  activeZoneId: string | null
) {
  const sx = Math.round(b.x - camX);
  const sy = Math.round(b.footY - camY);
  if (sx + b.drawW / 2 < -48 || sx - b.drawW / 2 > RPG_W + 48) return;
  if (sy < -48 || sy - b.drawH > RPG_H + 48) return;

  const chosenArtId = b.upgradedArtId && homeStage >= 3 ? b.upgradedArtId : b.artId;
  const img = artMap[chosenArtId];

  // Translucent canopy/roof occlusion when player walks behind the building/tree!
  const playerBehind =
    b.occlusionZone &&
    playerX >= b.occlusionZone.x &&
    playerX <= b.occlusionZone.x + b.occlusionZone.w &&
    playerY >= b.occlusionZone.y &&
    playerY <= b.occlusionZone.y + b.occlusionZone.h;

  // Lock exact native pixel-art aspect ratio so no building or tree ever stretches!
  const aspect =
    img && img.complete && img.naturalWidth > 0 && img.naturalHeight > 0
      ? img.naturalWidth / img.naturalHeight
      : b.drawW / Math.max(1, b.drawH);
  const renderH = b.drawH;
  const renderW = Math.round(renderH * aspect);

  // Soft dappled ambient sunlight ground shadow so trees & buildings sit organically into terrain!
  const isTree = b.artId === 'prop_sakura_tree' || b.artId === 'prop_park_tree';
  ctx.save();
  if (isTree) {
    const sway = Math.sin(now / 1350 + b.x * 0.03) * 1.4;
    // Outer soft dappled canopy shadow ellipse
    ctx.fillStyle = 'rgba(14, 32, 22, 0.22)';
    ctx.beginPath();
    ctx.ellipse(sx + 4 + sway, sy - 2, renderW * 0.44, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    // Deeper core shadow right around trunk roots
    ctx.fillStyle = 'rgba(10, 24, 18, 0.24)';
    ctx.beginPath();
    ctx.ellipse(sx + 2, sy - 2, renderW * 0.26, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Sunlit dappled foliage light-flecks peeking through canopy onto grass
    if (!isLit) {
      ctx.fillStyle =
        b.artId === 'prop_sakura_tree' ? 'rgba(253, 224, 234, 0.16)' : 'rgba(186, 232, 118, 0.14)';
      ctx.fillRect(Math.round(sx - 12 + sway), sy - 5, 5, 2);
      ctx.fillRect(Math.round(sx + 10 + sway), sy - 2, 6, 2);
      ctx.fillRect(Math.round(sx + 1 + sway), sy + 3, 4, 2);
    }
  } else {
    // Soft stepped architectural ground shadow anchoring buildings & fountain cleanly
    ctx.fillStyle = 'rgba(10, 16, 28, 0.18)';
    ctx.beginPath();
    ctx.ellipse(sx + 4, sy - 1, renderW * 0.49, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(8, 12, 24, 0.28)';
    ctx.beginPath();
    ctx.ellipse(sx + 1, sy - 3, renderW * 0.43, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.save();
  if (playerBehind) {
    ctx.globalAlpha = 0.52;
  }

  if (img && img.complete && img.naturalWidth > 0) {
    ctx.drawImage(img, Math.round(sx - renderW / 2), Math.round(sy - renderH), renderW, renderH);
  } else {
    // Graceful pixel architectural placeholder while sprite finishes loading
    ctx.fillStyle = '#27344f';
    ctx.fillRect(
      Math.round(sx - renderW / 2 + 8),
      Math.round(sy - renderH + 16),
      renderW - 16,
      renderH - 16
    );
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2;
    ctx.strokeRect(
      Math.round(sx - renderW / 2 + 8),
      Math.round(sy - renderH + 16),
      renderW - 16,
      renderH - 16
    );
  }

  const isBrandActive = Boolean(
    (b.brandHotspotId && activeZoneId === b.brandHotspotId) ||
      (b.plaque?.hotspotId && activeZoneId === b.plaque.hotspotId)
  );

  // Sleek glowing colored accent LED doorway awning strip for branded AI Giant HQs
  if (b.brandColor && b.brandBadge) {
    drawHqDoorwayLedAwning(
      ctx,
      chosenArtId,
      sx,
      sy,
      renderW,
      renderH,
      b.brandColor,
      isLit,
      now,
      isBrandActive
    );
  }

  // Nighttime glowing warm window pools
  if (isLit && b.nightLights && !playerBehind) {
    ctx.globalCompositeOperation = 'lighter';
    for (const light of b.nightLights) {
      const lx = sx + light.dx;
      const ly = sy + light.dy;
      const grad = ctx.createRadialGradient(lx, ly, 3, lx, ly, light.radius);
      grad.addColorStop(0, light.color);
      grad.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(lx, ly, light.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  if (b.brandColor && b.brandBadge) {
    const crestY = b.plaque ? sy + b.plaque.offsetY : sy - renderH - 12;
    drawHqBrandCrestBadge(
      ctx,
      sx,
      crestY,
      b.brandGlyph,
      b.brandBadge,
      b.brandColor,
      isBrandActive,
      now
    );
  } else if (b.plaque) {
    const isActive = Boolean(b.plaque.hotspotId && activeZoneId === b.plaque.hotspotId);
    drawBuildingPlaque(ctx, sx, sy + b.plaque.offsetY, b.plaque.text, b.plaque.accent, isActive);
  }
}

function drawBenchOrLamp(
  ctx: CanvasRenderingContext2D,
  prop: MapBenchOrLamp,
  camX: number,
  camY: number,
  isLit: boolean,
  now: number,
  activeZoneId: string | null
) {
  const sx = Math.round(prop.x - camX);
  const sy = Math.round(prop.footY - camY);
  if (sx < -52 || sx > RPG_W + 52 || sy < -52 || sy > RPG_H + 64) return;
  const variant = prop.variant ?? 0;

  if (prop.kind === 'lamp') {
    // Ornate 32-bit Victorian/Stardew cast-iron lamppost with scrolled collar & warm glow pool
    ctx.fillStyle = 'rgba(8, 12, 24, 0.32)';
    ctx.beginPath();
    ctx.ellipse(sx + 1, sy, 9, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Fluted base plinth
    ctx.fillStyle = '#141c2c';
    ctx.fillRect(sx - 5, sy - 7, 10, 7);
    ctx.fillStyle = '#2d3b52';
    ctx.fillRect(sx - 4, sy - 6, 8, 5);
    ctx.fillStyle = '#5c708e';
    ctx.fillRect(sx - 3, sy - 6, 2, 4);
    // Iron post with sunlit highlight & scroll collar
    ctx.fillStyle = '#182234';
    ctx.fillRect(sx - 2, sy - 39, 4, 33);
    ctx.fillStyle = '#475a78';
    ctx.fillRect(sx - 1, sy - 39, 1, 32);
    ctx.fillStyle = '#2d3b52';
    ctx.fillRect(sx - 4, sy - 36, 8, 2);
    // Beveled hexagonal lantern cage
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(sx - 6, sy - 47, 12, 10);
    ctx.fillStyle = isLit ? '#fef08a' : '#dbeafe';
    ctx.fillRect(sx - 4, sy - 45, 8, 6);
    ctx.fillStyle = isLit ? '#ffffff' : '#f8fafc';
    ctx.fillRect(sx - 2, sy - 44, 3, 3);
    // Iron mullions + peaked finial cap
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(sx, sy - 45, 1, 6);
    ctx.fillRect(sx - 7, sy - 49, 14, 2);
    ctx.fillRect(sx - 4, sy - 51, 8, 2);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(sx - 1, sy - 52, 2, 1);

    // Ambient warm pool (radiant golden lantern glow at sunset/night, soft warm aura by day)
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const flicker = 0.88 + Math.sin(now / 620 + prop.x * 0.1) * 0.12;
    const radius = isLit ? 54 : 20;
    const g = ctx.createRadialGradient(sx, sy - 42, 3, sx, sy - 22, radius);
    if (isLit) {
      g.addColorStop(0, `rgba(254, 240, 138, ${(0.48 * flicker).toFixed(2)})`);
      g.addColorStop(0.5, `rgba(251, 191, 36, ${(0.2 * flicker).toFixed(2)})`);
      g.addColorStop(1, 'rgba(251, 146, 60, 0)');
    } else {
      g.addColorStop(0, 'rgba(254, 249, 195, 0.16)');
      g.addColorStop(1, 'rgba(254, 240, 138, 0)');
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, sy - 24, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (prop.kind === 'bench') {
    // Rich 32-bit shaded red-cedar & cast-iron scrollwork park bench
    ctx.fillStyle = 'rgba(8, 12, 24, 0.3)';
    ctx.beginPath();
    ctx.ellipse(sx, sy, 23, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Cast-iron scrolled legs & armrests
    ctx.fillStyle = '#182234';
    ctx.fillRect(sx - 20, sy - 16, 4, 16);
    ctx.fillRect(sx + 16, sy - 16, 4, 16);
    ctx.fillStyle = '#3e506b';
    ctx.fillRect(sx - 19, sy - 15, 1, 14);
    ctx.fillRect(sx + 17, sy - 15, 1, 14);
    // Warm umber outlines + sunlit cedar backrest & seat planks
    ctx.fillStyle = '#331d12';
    ctx.fillRect(sx - 21, sy - 19, 42, 13);
    ctx.fillStyle = '#8b512e';
    ctx.fillRect(sx - 20, sy - 18, 40, 4);
    ctx.fillRect(sx - 20, sy - 13, 40, 5);
    ctx.fillStyle = '#c88855';
    ctx.fillRect(sx - 19, sy - 18, 38, 1);
    ctx.fillRect(sx - 19, sy - 13, 38, 1);
    ctx.fillStyle = '#5c331b';
    ctx.fillRect(sx - 20, sy - 8, 40, 2);
    // Brass carriage bolts
    ctx.fillStyle = '#f3cc73';
    ctx.fillRect(sx - 15, sy - 16, 1, 1);
    ctx.fillRect(sx + 14, sy - 16, 1, 1);
    ctx.fillRect(sx - 15, sy - 11, 1, 1);
    ctx.fillRect(sx + 14, sy - 11, 1, 1);
    if (prop.label && activeZoneId === prop.id) {
      drawBuildingPlaque(ctx, sx, sy - 28, prop.label, prop.accent ?? '#38bdf8', true);
    }
  } else if (prop.kind === 'cafe_table') {
    // Round oak outdoor cafe patio table + 2 wooden bistro chairs + striped sun parasol + steaming coffee!
    const isAmber = variant % 2 === 1;
    const stripeMain = isAmber ? '#ea580c' : '#dc2626';
    const stripeDark = isAmber ? '#9a3412' : '#991b1b';
    const stripeLight = isAmber ? '#fb923c' : '#f87171';

    // Grounded elliptical parasol + table shadow
    ctx.fillStyle = 'rgba(10, 14, 24, 0.28)';
    ctx.beginPath();
    ctx.ellipse(sx + 2, sy, 26, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Left & Right wooden bistro chairs
    for (const side of [-1, 1]) {
      const cx = sx + side * 17;
      ctx.fillStyle = '#331d12';
      ctx.fillRect(cx - 5, sy - 15, 10, 15);
      // Chair back slats
      ctx.fillStyle = '#8b512e';
      ctx.fillRect(cx - 4, sy - 14, 8, 6);
      ctx.fillStyle = '#c88754';
      ctx.fillRect(cx - 3, sy - 14, 6, 1);
      // Seat cushion
      ctx.fillStyle = '#b47442';
      ctx.fillRect(cx - 4, sy - 7, 8, 3);
      ctx.fillStyle = '#e2ae7d';
      ctx.fillRect(cx - 3, sy - 7, 6, 1);
      // Legs
      ctx.fillStyle = '#5c341d';
      ctx.fillRect(cx - 4, sy - 4, 2, 4);
      ctx.fillRect(cx + 2, sy - 4, 2, 4);
    }

    // Oak cafe pedestal & round tabletop
    ctx.fillStyle = '#331d12';
    ctx.fillRect(sx - 3, sy - 12, 6, 12);
    ctx.fillRect(sx - 7, sy - 3, 14, 3);
    ctx.fillStyle = '#754223';
    ctx.fillRect(sx - 2, sy - 11, 4, 10);
    // Tabletop oval with warm rim
    ctx.fillStyle = '#331d12';
    ctx.beginPath();
    ctx.ellipse(sx, sy - 13, 13, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a6683c';
    ctx.beginPath();
    ctx.ellipse(sx, sy - 13.5, 12, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d99e6c';
    ctx.beginPath();
    ctx.ellipse(sx - 1, sy - 14.5, 10, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Porcelain coffee cup + golden croissant + animated rising steam wisps!
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(sx - 7, sy - 16, 4, 3);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(sx - 6, sy - 16, 2, 1);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(sx + 4, sy - 16, 4, 2);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(sx + 5, sy - 16, 2, 1);
    const steamPhase = (now / 320 + prop.x * 0.08) % 2;
    const steamDrift = Math.round(Math.sin(now / 260 + prop.x) * 1.5);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.fillRect(sx - 6 + steamDrift, Math.round(sy - 19 - steamPhase * 3), 1, 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.fillRect(sx - 5 - steamDrift, Math.round(sy - 22 - steamPhase * 3), 1, 2);

    // Tall brass parasol pole
    ctx.fillStyle = '#475569';
    ctx.fillRect(sx - 1, sy - 42, 2, 28);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(sx - 1, sy - 42, 1, 26);

    // Red-white (or amber-white) striped sun parasol canopy with scalloped fringe!
    ctx.fillStyle = '#2d1a16';
    ctx.beginPath();
    ctx.ellipse(sx, sy - 41, 23, 11, 0, Math.PI, Math.PI * 2);
    ctx.lineTo(sx + 23, sy - 37);
    ctx.lineTo(sx - 23, sy - 37);
    ctx.closePath();
    ctx.fill();

    // Underside cool shade
    ctx.fillStyle = stripeDark;
    ctx.fillRect(sx - 21, sy - 39, 42, 3);

    // Alternating vibrant striped segments across parasol dome
    const segments = [
      { x: -21, w: 6, colored: true },
      { x: -15, w: 6, colored: false },
      { x: -9, w: 6, colored: true },
      { x: -3, w: 6, colored: false },
      { x: 3, w: 6, colored: true },
      { x: 9, w: 6, colored: false },
      { x: 15, w: 6, colored: true },
    ];
    for (const seg of segments) {
      const distRatio = Math.abs(seg.x + 3) / 22;
      const topOffset = Math.round(distRatio * distRatio * 7);
      ctx.fillStyle = seg.colored ? stripeMain : '#fef3c7';
      ctx.fillRect(sx + seg.x, sy - 50 + topOffset, seg.w, 12 - topOffset);
      ctx.fillStyle = seg.colored ? stripeLight : '#ffffff';
      ctx.fillRect(sx + seg.x + 1, sy - 50 + topOffset, seg.w - 2, 2);
      // Scalloped hanging valance tabs
      ctx.fillStyle = seg.colored ? stripeDark : '#e5d5b5';
      ctx.fillRect(sx + seg.x + 1, sy - 38, seg.w - 2, 2);
    }
    // Parasol brass finial knob
    ctx.fillStyle = '#2d1a16';
    ctx.fillRect(sx - 2, sy - 53, 4, 3);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(sx - 1, sy - 52, 2, 2);
  } else if (prop.kind === 'flowerbed' || prop.kind === 'flowerbox') {
    // Carved limestone rectangular planter overflowing with colorful tulips, lavender & trailing ivy!
    ctx.fillStyle = 'rgba(10, 14, 24, 0.28)';
    ctx.fillRect(sx - 19, sy - 2, 38, 5);

    // Carved travertine stone planter box matching bldg_fountain.png
    ctx.fillStyle = '#2c201d';
    ctx.fillRect(sx - 18, sy - 14, 36, 14);
    ctx.fillStyle = '#b9a892';
    ctx.fillRect(sx - 17, sy - 13, 34, 12);
    ctx.fillStyle = '#dfd3bf';
    ctx.fillRect(sx - 17, sy - 13, 34, 3);
    ctx.fillStyle = '#efe6d6';
    ctx.fillRect(sx - 18, sy - 15, 36, 3);
    // Carved stone block masonry joints & recessed front trim
    ctx.fillStyle = '#8b7b69';
    ctx.fillRect(sx - 15, sy - 9, 30, 1);
    ctx.fillRect(sx - 6, sy - 10, 1, 8);
    ctx.fillRect(sx + 6, sy - 10, 1, 8);
    ctx.fillRect(sx - 17, sy - 3, 34, 2);

    // Dark rich soil + overflowing lush green foliage mound
    ctx.fillStyle = '#3f281b';
    ctx.fillRect(sx - 15, sy - 17, 30, 3);
    ctx.fillStyle = '#2a5a2c';
    ctx.fillRect(sx - 16, sy - 22, 32, 7);
    ctx.fillStyle = '#4a8a3d';
    ctx.fillRect(sx - 15, sy - 23, 30, 6);
    ctx.fillStyle = '#7ec054';
    ctx.fillRect(sx - 12, sy - 24, 10, 3);
    ctx.fillRect(sx + 2, sy - 24, 11, 3);

    // Trailing emerald ivy vines cascading down the carved limestone front
    ctx.fillStyle = '#346e31';
    ctx.fillRect(sx - 13, sy - 14, 3, 7);
    ctx.fillRect(sx + 10, sy - 14, 3, 6);
    ctx.fillStyle = '#6db34c';
    ctx.fillRect(sx - 12, sy - 13, 2, 4);
    ctx.fillRect(sx + 11, sy - 13, 2, 3);

    // Vibrant tulips, lavender spikes & daisies (varied by prop.variant)
    const flowerPalettes = [
      ['#f43f5e', '#fbbf24', '#a78bfa', '#fda4af'],
      ['#a78bfa', '#fde047', '#38bdf8', '#ddd6fe'],
      ['#fb7185', '#f97316', '#fef08a', '#ffffff'],
    ];
    const pal = flowerPalettes[variant % flowerPalettes.length];
    const bloomPts = [
      [-12, -23],
      [-6, -25],
      [0, -23],
      [6, -25],
      [12, -23],
      [-9, -20],
      [3, -21],
      [9, -20],
    ];
    bloomPts.forEach(([dx, dy], idx) => {
      ctx.fillStyle = pal[idx % pal.length];
      ctx.fillRect(sx + dx - 1, sy + dy, 3, 3);
      ctx.fillStyle = '#fffbeb';
      ctx.fillRect(sx + dx, sy + dy, 1, 1);
    });
  } else if (prop.kind === 'vending') {
    // Glowing cyan-amber Japanese/Cyber pixel beverage & AI-snack vending machine!
    const isCyberGreen = variant % 2 === 1;
    const bodyMain = isCyberGreen ? '#155e75' : '#b93842';
    const bodyLight = isCyberGreen ? '#0891b2' : '#dc4c54';
    const bodyDark = isCyberGreen ? '#0e3c4c' : '#7f212a';

    ctx.fillStyle = 'rgba(7, 10, 22, 0.36)';
    ctx.fillRect(sx - 14, sy - 2, 28, 5);
    // Outer chassis outline & feet
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(sx - 13, sy - 38, 26, 38);
    ctx.fillStyle = bodyDark;
    ctx.fillRect(sx - 12, sy - 37, 24, 35);
    ctx.fillStyle = bodyMain;
    ctx.fillRect(sx - 12, sy - 37, 20, 34);
    ctx.fillStyle = bodyLight;
    ctx.fillRect(sx - 11, sy - 36, 3, 32);

    // Top illuminated marquee banner
    ctx.fillStyle = isCyberGreen ? '#34d399' : '#fbbf24';
    ctx.fillRect(sx - 10, sy - 35, 18, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx - 8, sy - 34, 12, 1);

    // Lit glass display window packed with pixel drinks & AI snack rows
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(sx - 10, sy - 29, 15, 16);
    ctx.fillStyle = '#bae6fd';
    ctx.fillRect(sx - 10, sy - 24, 15, 1);
    ctx.fillRect(sx - 10, sy - 19, 15, 1);
    const canColors = ['#ef4444', '#22d3ee', '#f59e0b', '#10b981', '#a855f7'];
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 4; col++) {
        ctx.fillStyle = canColors[(row * 4 + col + variant) % canColors.length];
        ctx.fillRect(sx - 9 + col * 3, sy - 28 + row * 5, 2, 3);
      }
    }

    // Glowing keypad + coin slot on right panel
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(sx + 6, sy - 28, 5, 13);
    const ledBlink = Math.floor(now / 650 + prop.x) % 2 === 0;
    ctx.fillStyle = ledBlink ? '#22d3ee' : '#fde047';
    ctx.fillRect(sx + 7, sy - 26, 3, 2);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(sx + 7, sy - 22, 3, 4);

    // Recessed bottom dispense tray
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(sx - 9, sy - 10, 14, 6);
    ctx.fillStyle = '#334155';
    ctx.fillRect(sx - 8, sy - 9, 12, 2);

    // Glowing cyan-amber ambient spill onto the pavement!
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const glowAlpha = isLit ? 0.36 : 0.16;
    const g = ctx.createRadialGradient(sx - 2, sy - 16, 4, sx - 2, sy - 10, isLit ? 42 : 24);
    g.addColorStop(
      0,
      isCyberGreen
        ? `rgba(34, 211, 238, ${glowAlpha.toFixed(2)})`
        : `rgba(253, 224, 71, ${glowAlpha.toFixed(2)})`
    );
    g.addColorStop(1, 'rgba(34, 211, 238, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx - 2, sy - 12, isLit ? 42 : 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (prop.kind === 'fence') {
    // Cozy white-oak Stardew garden picket fence (variant 0: horizontal, 1: vertical, 2: lantern corner post)
    if (variant === 1) {
      // Side vertical fence run
      ctx.fillStyle = 'rgba(10, 20, 14, 0.24)';
      ctx.fillRect(sx - 4, sy - 2, 9, 5);
      ctx.fillStyle = '#3c291f';
      ctx.fillRect(sx - 3, sy - 26, 6, 26);
      ctx.fillStyle = '#d9ccb6';
      ctx.fillRect(sx - 2, sy - 25, 4, 24);
      ctx.fillStyle = '#f4ecde';
      ctx.fillRect(sx - 2, sy - 25, 2, 22);
      ctx.fillStyle = '#a6937c';
      ctx.fillRect(sx - 3, sy - 18, 6, 2);
      ctx.fillRect(sx - 3, sy - 9, 6, 2);
    } else if (variant === 2) {
      // Decorative corner garden gatepost with warm finial cap
      ctx.fillStyle = 'rgba(10, 20, 14, 0.28)';
      ctx.fillRect(sx - 6, sy - 2, 12, 4);
      ctx.fillStyle = '#3b261c';
      ctx.fillRect(sx - 5, sy - 22, 10, 22);
      ctx.fillStyle = '#dfd2bc';
      ctx.fillRect(sx - 4, sy - 21, 8, 20);
      ctx.fillStyle = '#f8f2e6';
      ctx.fillRect(sx - 4, sy - 21, 3, 19);
      ctx.fillStyle = '#b49f84';
      ctx.fillRect(sx - 6, sy - 24, 12, 3);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(sx - 2, sy - 26, 4, 2);
    } else {
      // Horizontal 32px white-oak Stardew picket fence segment
      ctx.fillStyle = 'rgba(10, 20, 14, 0.24)';
      ctx.fillRect(sx - 16, sy - 2, 32, 4);
      // Cross-rails
      ctx.fillStyle = '#402c20';
      ctx.fillRect(sx - 16, sy - 14, 32, 4);
      ctx.fillRect(sx - 16, sy - 7, 32, 4);
      ctx.fillStyle = '#cbbba2';
      ctx.fillRect(sx - 16, sy - 13, 32, 2);
      ctx.fillRect(sx - 16, sy - 6, 32, 2);
      // 4 crisp pointed white-oak pickets
      for (let i = 0; i < 4; i++) {
        const px = sx - 15 + i * 8;
        ctx.fillStyle = '#3b281d';
        ctx.fillRect(px, sy - 18, 6, 18);
        ctx.fillRect(px + 1, sy - 20, 4, 2);
        ctx.fillStyle = '#e8dcc8';
        ctx.fillRect(px + 1, sy - 17, 4, 16);
        ctx.fillRect(px + 2, sy - 19, 2, 2);
        ctx.fillStyle = '#f8f2e7';
        ctx.fillRect(px + 1, sy - 17, 2, 15);
      }
    }
  } else if (prop.kind === 'crates') {
    // Stacked wooden hardware crates & glowing emerald GPU cartons for Huaqiangbei Stall!
    ctx.fillStyle = 'rgba(8, 12, 24, 0.34)';
    ctx.fillRect(sx - 18, sy - 3, 36, 6);

    // Bottom left slatted pine shipping crate
    ctx.fillStyle = '#361f12';
    ctx.fillRect(sx - 17, sy - 18, 18, 17);
    ctx.fillStyle = '#9c6438';
    ctx.fillRect(sx - 16, sy - 17, 16, 15);
    ctx.fillStyle = '#c98e5b';
    ctx.fillRect(sx - 16, sy - 17, 16, 2);
    ctx.fillRect(sx - 16, sy - 11, 16, 1);
    ctx.fillStyle = '#6b4022';
    ctx.fillRect(sx - 16, sy - 12, 16, 1);
    ctx.fillRect(sx - 16, sy - 7, 16, 1);
    // Diagonal crate brace
    ctx.fillStyle = '#7c4c29';
    ctx.fillRect(sx - 13, sy - 15, 2, 2);
    ctx.fillRect(sx - 11, sy - 13, 2, 2);
    ctx.fillRect(sx - 9, sy - 11, 2, 2);
    ctx.fillRect(sx - 7, sy - 9, 2, 2);

    // Bottom right glowing emerald RTX/GPU retail carton
    ctx.fillStyle = '#0c2320';
    ctx.fillRect(sx + 1, sy - 16, 16, 15);
    ctx.fillStyle = '#0f766e';
    ctx.fillRect(sx + 2, sy - 15, 14, 13);
    ctx.fillStyle = '#14b8a6';
    ctx.fillRect(sx + 2, sy - 15, 14, 3);
    // Glowing emerald GPU fan badge + amber hazard stripe
    ctx.fillStyle = '#34d399';
    ctx.fillRect(sx + 5, sy - 11, 8, 6);
    ctx.fillStyle = '#064e3b';
    ctx.fillRect(sx + 7, sy - 9, 4, 2);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(sx + 2, sy - 4, 14, 2);

    // Top stacked GPU hardware box (offset by variant)
    const tx = variant % 2 === 0 ? sx - 10 : sx - 6;
    ctx.fillStyle = '#172536';
    ctx.fillRect(tx, sy - 29, 17, 12);
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(tx + 1, sy - 28, 15, 10);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(tx + 1, sy - 28, 15, 2);
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(tx + 3, sy - 24, 6, 3);
    // Blinking emerald status LED on top carton
    ctx.fillStyle = Math.floor(now / 480 + prop.x) % 2 === 0 ? '#4ade80' : '#10b981';
    ctx.fillRect(tx + 12, sy - 24, 2, 2);
  } else if (prop.kind === 'signpost') {
    // Hand-carved village wooden directional signpost with mossy base tuft
    ctx.fillStyle = 'rgba(7, 10, 22, 0.3)';
    ctx.beginPath();
    ctx.ellipse(sx, sy, 8, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#331d12';
    ctx.fillRect(sx - 3, sy - 25, 6, 25);
    ctx.fillStyle = '#754626';
    ctx.fillRect(sx - 2, sy - 24, 4, 23);
    ctx.fillStyle = '#a86b3e';
    ctx.fillRect(sx - 2, sy - 24, 1, 22);
    // Upper directional arrow plaque
    ctx.fillStyle = '#331d12';
    ctx.fillRect(sx - 13, sy - 28, 26, 11);
    ctx.fillStyle = '#b47a47';
    ctx.fillRect(sx - 12, sy - 27, 24, 9);
    ctx.fillStyle = '#d9a46f';
    ctx.fillRect(sx - 12, sy - 27, 24, 2);
    // Crisp painted direction bars
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(sx - 8, sy - 24, 16, 1);
    ctx.fillRect(sx - 6, sy - 21, 12, 1);
    // Tiny moss tuft at post base
    ctx.fillStyle = '#4e8a3d';
    ctx.fillRect(sx - 4, sy - 3, 3, 2);
    ctx.fillStyle = '#7fc054';
    ctx.fillRect(sx - 3, sy - 3, 2, 1);
  } else if (prop.kind === 'bulletin' || prop.kind === 'arena_board') {
    const isArena = prop.kind === 'arena_board';
    ctx.fillStyle = 'rgba(7, 10, 22, 0.34)';
    ctx.beginPath();
    ctx.ellipse(sx, sy, 21, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Timber support posts
    ctx.fillStyle = '#331d12';
    ctx.fillRect(sx - 16, sy - 34, 6, 34);
    ctx.fillRect(sx + 10, sy - 34, 6, 34);
    ctx.fillStyle = '#734424';
    ctx.fillRect(sx - 15, sy - 33, 4, 32);
    ctx.fillRect(sx + 11, sy - 33, 4, 32);
    // Board cabinet & cork / holographic display panel
    ctx.fillStyle = '#1e1624';
    ctx.fillRect(sx - 20, sy - 37, 40, 24);
    ctx.fillStyle = isArena ? '#1e293b' : '#85502b';
    ctx.fillRect(sx - 19, sy - 36, 38, 22);
    ctx.fillStyle = isArena ? '#0c1629' : '#d2a26c';
    ctx.fillRect(sx - 16, sy - 33, 32, 16);
    // Pinned paper notices with red pushpins OR animated glowing tournament brackets
    if (isArena) {
      const scan = Math.round((now / 80) % 14);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
      ctx.fillRect(sx - 16, sy - 33 + scan, 32, 2);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(sx - 13, sy - 30, 10, 4);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(sx + 3, sy - 30, 10, 4);
      ctx.fillStyle = '#34d399';
      ctx.fillRect(sx - 6, sy - 23, 12, 4);
    } else {
      ctx.fillStyle = '#fef9c3';
      ctx.fillRect(sx - 13, sy - 31, 8, 10);
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(sx - 3, sy - 30, 8, 9);
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(sx + 7, sy - 31, 7, 8);
      // Red pushpins
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(sx - 10, sy - 31, 2, 2);
      ctx.fillRect(sx, sy - 30, 2, 2);
      ctx.fillRect(sx + 10, sy - 31, 2, 2);
    }
    // Pitched shingled gable roof cap with warm eaves
    ctx.fillStyle = '#241715';
    ctx.fillRect(sx - 22, sy - 42, 44, 6);
    ctx.fillRect(sx - 18, sy - 45, 36, 4);
    ctx.fillStyle = isArena ? '#0284c7' : '#b45309';
    ctx.fillRect(sx - 21, sy - 41, 42, 4);
    ctx.fillStyle = isArena ? '#38bdf8' : '#d97706';
    ctx.fillRect(sx - 17, sy - 44, 34, 3);
    if (prop.label) {
      drawBuildingPlaque(
        ctx,
        sx,
        sy - 52,
        prop.label,
        prop.accent ?? (isArena ? '#38bdf8' : '#fbbf24'),
        activeZoneId === prop.id
      );
    }
  }
}

function drawPickupItem(
  ctx: CanvasRenderingContext2D,
  p: MapPickupNode,
  camX: number,
  camY: number,
  now: number,
  active: boolean
) {
  const sx = Math.round(p.x - camX);
  const sy = Math.round(p.y - camY);
  if (sx < -24 || sx > RPG_W + 24 || sy < -24 || sy > RPG_H + 24) return;
  const bob = Math.round(Math.sin(now / 280 + p.x * 0.05) * 2.5);
  const pulse = 0.4 + ((Math.sin(now / 320) + 1) / 2) * 0.45;

  // Glowing ground ring
  ctx.fillStyle = `rgba(253, 224, 71, ${(pulse * 0.38).toFixed(2)})`;
  ctx.beginPath();
  ctx.ellipse(sx, sy, 9, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Crisp pixel collectible icon
  const color =
    p.kind === 'chip'
      ? '#22d3ee'
      : p.kind === 'paper'
        ? '#fef08a'
        : p.kind === 'coffee_bean'
          ? '#fb923c'
          : '#34d399';
  ctx.fillStyle = '#090d1a';
  ctx.fillRect(sx - 6, sy - 14 + bob, 12, 12);
  ctx.fillStyle = color;
  ctx.fillRect(sx - 5, sy - 13 + bob, 10, 10);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(sx - 3, sy - 11 + bob, 3, 3);

  if (active) {
    drawBuildingPlaque(ctx, sx, sy - 24 + bob, `✦ ${p.title}`, color, true);
  }
}

/**
 * Draws a sagging catenary overhead festive bunting & glowing warm fairy string light strand!
 */
function drawFestiveStringLightStrand(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  sag: number,
  bulbCount: number,
  withPennants: boolean,
  bulbColors: readonly string[],
  isLit: boolean,
  now: number,
  camX: number,
  camY: number
) {
  const sx1 = x1 - camX;
  const sy1 = y1 - camY;
  const sx2 = x2 - camX;
  const sy2 = y2 - camY;
  const minX = Math.min(sx1, sx2) - 24;
  const maxX = Math.max(sx1, sx2) + 24;
  const minY = Math.min(sy1, sy2) - 24;
  const maxY = Math.max(sy1, sy2) + sag + 28;
  if (maxX < 0 || minX > RPG_W || maxY < 0 || minY > RPG_H) return;

  const ctrlX = (sx1 + sx2) / 2;
  const ctrlY = (sy1 + sy2) / 2 + sag;

  // Dark sagging catenary cable
  ctx.save();
  ctx.strokeStyle = 'rgba(42, 28, 24, 0.78)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(sx1, sy1);
  ctx.quadraticCurveTo(ctrlX, ctrlY, sx2, sy2);
  ctx.stroke();

  const pennantPalette = ['#f43f5e', '#fbbf24', '#34d399', '#38bdf8', '#fde68a'];

  for (let i = 1; i <= bulbCount; i++) {
    const t = i / (bulbCount + 1);
    const inv = 1 - t;
    const bx = inv * inv * sx1 + 2 * inv * t * ctrlX + t * t * sx2;
    const by = inv * inv * sy1 + 2 * inv * t * ctrlY + t * t * sy2;

    // Colorful triangular festive bunting pennant hanging along strand
    if (withPennants && i % 2 === 1) {
      const pCol = pennantPalette[(i + Math.round(x1)) % pennantPalette.length];
      ctx.fillStyle = '#2d1c19';
      ctx.beginPath();
      ctx.moveTo(bx - 5, by + 0.5);
      ctx.lineTo(bx + 5, by + 0.5);
      ctx.lineTo(bx, by + 9.5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = pCol;
      ctx.beginPath();
      ctx.moveTo(bx - 4, by + 1);
      ctx.lineTo(bx + 4, by + 1);
      ctx.lineTo(bx, by + 8);
      ctx.closePath();
      ctx.fill();
    }

    // Warm fairy bulb with gentle twinkle
    const col = bulbColors[i % bulbColors.length];
    const twinkle = 0.72 + ((Math.sin(now / 420 + i * 1.3 + x1 * 0.02) + 1) / 2) * 0.28;
    const px = Math.round(bx);
    const py = Math.round(by + 2);

    ctx.fillStyle = '#241816';
    ctx.fillRect(px - 2, py - 1, 4, 4);
    ctx.fillStyle = col;
    ctx.fillRect(px - 1, py, 2, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(px - 1, py, 1, 1);

    // Warm fairy glow halo
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const r = isLit ? 15 : 8;
    const alpha = (isLit ? 0.38 : 0.16) * twinkle;
    const g = ctx.createRadialGradient(px, py + 1, 1, px, py + 1, r);
    g.addColorStop(0, `rgba(254, 243, 199, ${alpha.toFixed(2)})`);
    g.addColorStop(0.55, `rgba(251, 191, 36, ${(alpha * 0.45).toFixed(2)})`);
    g.addColorStop(1, 'rgba(251, 146, 60, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py + 1, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

/** Draws overhead festive bunting & warm fairy lights across Plaza, GPU Stall & Starlight Cafe */
function drawOverheadFestiveLights(
  ctx: CanvasRenderingContext2D,
  camX: number,
  camY: number,
  isLit: boolean,
  now: number
) {
  const warmBulbs = ['#fef08a', '#fde047', '#fed7aa', '#fef9c3'];
  const marketBulbs = ['#fbbf24', '#38bdf8', '#fef08a', '#34d399'];

  // 1. Central Fountain Plaza festive bunting & warm fairy light arches (y = 424..480)
  drawFestiveStringLightStrand(ctx, 544, 424, 696, 444, 18, 8, true, warmBulbs, isLit, now, camX, camY);
  drawFestiveStringLightStrand(ctx, 696, 444, 904, 444, 24, 10, true, warmBulbs, isLit, now, camX, camY);
  drawFestiveStringLightStrand(ctx, 904, 444, 1056, 424, 18, 8, true, warmBulbs, isLit, now, camX, camY);
  // Diagonal plaza festoons tying into the bulletin & arena kiosks
  drawFestiveStringLightStrand(ctx, 544, 424, 604, 492, 12, 5, false, warmBulbs, isLit, now, camX, camY);
  drawFestiveStringLightStrand(
    ctx,
    1056,
    424,
    996,
    492,
    12,
    5,
    false,
    warmBulbs,
    isLit,
    now,
    camX,
    camY
  );

  // 2. Huaqiangbei GPU Stall night-market fairy string lights & pennants
  drawFestiveStringLightStrand(
    ctx,
    244,
    862,
    352,
    850,
    14,
    6,
    true,
    marketBulbs,
    isLit,
    now,
    camX,
    camY
  );
  drawFestiveStringLightStrand(
    ctx,
    352,
    850,
    466,
    862,
    14,
    6,
    true,
    marketBulbs,
    isLit,
    now,
    camX,
    camY
  );

  // 3. Starlight Cafe cozy bistro patio fairy lights
  drawFestiveStringLightStrand(
    ctx,
    1112,
    274,
    1232,
    286,
    14,
    6,
    false,
    warmBulbs,
    isLit,
    now,
    camX,
    camY
  );
  drawFestiveStringLightStrand(
    ctx,
    1232,
    286,
    1368,
    316,
    15,
    7,
    false,
    warmBulbs,
    isLit,
    now,
    camX,
    camY
  );
}

/** Subtle sunlit drifting sakura petals floating gracefully across the town breeze */
function drawAmbientSakuraPetals(ctx: CanvasRenderingContext2D, now: number, isLit: boolean) {
  ctx.save();
  const alpha = isLit ? 0.35 : 0.72;
  for (let i = 0; i < 12; i++) {
    const speedX = 14 + (i % 4) * 5;
    const speedY = 9 + (i % 3) * 4;
    const px = ((now * 0.001 * speedX + i * 97) % (RPG_W + 24)) - 12;
    const py =
      ((now * 0.001 * speedY + i * 61 + Math.sin(now / 900 + i * 1.7) * 18) % (RPG_H + 20)) - 10;
    const flutter = Math.sin(now / 360 + i * 2.1);
    ctx.fillStyle =
      i % 3 === 0
        ? `rgba(253, 224, 236, ${alpha.toFixed(2)})`
        : `rgba(249, 168, 212, ${alpha.toFixed(2)})`;
    ctx.fillRect(Math.round(px), Math.round(py), flutter > 0 ? 3 : 2, flutter > 0 ? 2 : 3);
  }
  ctx.restore();
}

const BRIDGE_CORNER_POSTS: ReadonlyArray<{ x: number; y: number }> = [
  // West Canal Bridge 4 corner lantern posts
  { x: 322, y: 740 },
  { x: 414, y: 740 },
  { x: 322, y: 798 },
  { x: 414, y: 798 },
  // Central Grand Bridge 4 corner lantern posts
  { x: 770, y: 740 },
  { x: 862, y: 740 },
  { x: 770, y: 798 },
  { x: 862, y: 798 },
];

const dynamicBridgePostCache = new WeakMap<WorldMap2D, ReadonlyArray<{ x: number; y: number }>>();

/** Dynamically derives 4 corner lantern posts for each contiguous `wood_bridge` span on non-town canal maps */
function getBridgeCornerPostsForMap(map: WorldMap2D): ReadonlyArray<{ x: number; y: number }> {
  const theme = map.regionalTheme ?? 'town';
  if (theme === 'town') return BRIDGE_CORNER_POSTS;
  if (theme !== 'jiangnan') return [];

  const cached = dynamicBridgePostCache.get(map);
  if (cached) return cached;

  const posts: Array<{ x: number; y: number }> = [];
  const visited = new Uint8Array(map.cols * map.rows);
  for (let r = 0; r < map.rows; r++) {
    for (let c = 0; c < map.cols; c++) {
      const idx = r * map.cols + c;
      if (visited[idx] || map.tiles[idx] !== 'wood_bridge') continue;
      let cEnd = c;
      while (cEnd + 1 < map.cols && map.tiles[r * map.cols + (cEnd + 1)] === 'wood_bridge') {
        cEnd++;
      }
      let rEnd = r;
      while (rEnd + 1 < map.rows) {
        let allBridge = true;
        for (let cc = c; cc <= cEnd; cc++) {
          if (map.tiles[(rEnd + 1) * map.cols + cc] !== 'wood_bridge') {
            allBridge = false;
            break;
          }
        }
        if (!allBridge) break;
        rEnd++;
      }
      for (let rr = r; rr <= rEnd; rr++) {
        for (let cc = c; cc <= cEnd; cc++) {
          visited[rr * map.cols + cc] = 1;
        }
      }
      const xLeft = c * TILE_SIZE + 2;
      const xRight = (cEnd + 1) * TILE_SIZE - 2;
      const yTop = r * TILE_SIZE + 4;
      const yBottom = (rEnd + 1) * TILE_SIZE - 2;
      posts.push(
        { x: xLeft, y: yTop },
        { x: xRight, y: yTop },
        { x: xLeft, y: yBottom },
        { x: xRight, y: yBottom }
      );
    }
  }
  dynamicBridgePostCache.set(map, posts);
  return posts;
}

/** Subtle drifting golden-cyan starlight motes for Frontier Starport / Silicon sunlit campus */
function drawAmbientStarlightMotes(
  ctx: CanvasRenderingContext2D,
  now: number,
  isLit: boolean,
  colors: readonly string[]
) {
  ctx.save();
  const baseAlpha = isLit ? 0.68 : 0.48;
  for (let i = 0; i < 14; i++) {
    const speedX = 10 + (i % 4) * 4;
    const speedY = 6 + (i % 3) * 3;
    const px = ((now * 0.001 * speedX + i * 89) % (RPG_W + 24)) - 12;
    const py =
      ((now * 0.001 * speedY + i * 53 + Math.sin(now / 820 + i * 1.9) * 14) % (RPG_H + 20)) - 10;
    const twinkle = 0.45 + ((Math.sin(now / 320 + i * 2.3) + 1) / 2) * 0.55;
    ctx.fillStyle = hexToRgba(colors[i % colors.length], baseAlpha * twinkle);
    const sz = twinkle > 0.8 ? 3 : 2;
    ctx.fillRect(Math.round(px), Math.round(py), sz, sz);
  }
  ctx.restore();
}

/** Regional overhead string lights & ambient atmospheric particles (preserves `town_hub` 100%) */
function drawRegionalOverheadAndAtmosphere(
  ctx: CanvasRenderingContext2D,
  map: WorldMap2D,
  camX: number,
  camY: number,
  isLit: boolean,
  now: number
) {
  const theme = map.regionalTheme ?? 'town';
  if (theme === 'town') {
    drawOverheadFestiveLights(ctx, camX, camY, isLit, now);
    drawAmbientSakuraPetals(ctx, now, isLit);
    return;
  }

  if (theme === 'silicon') {
    const siliconBulbs = ['#e0f2fe', '#fef9c3', '#7dd3fc', '#bef264'];
    // Sleek overhead California campus quad light strands framing the central fountain patio
    drawFestiveStringLightStrand(ctx, 640, 444, 800, 456, 14, 7, false, siliconBulbs, isLit, now, camX, camY);
    drawFestiveStringLightStrand(ctx, 800, 456, 960, 444, 14, 7, false, siliconBulbs, isLit, now, camX, camY);
    drawFestiveStringLightStrand(ctx, 640, 622, 800, 634, 12, 7, false, siliconBulbs, isLit, now, camX, camY);
    drawFestiveStringLightStrand(ctx, 800, 634, 960, 622, 12, 7, false, siliconBulbs, isLit, now, camX, camY);
    drawAmbientStarlightMotes(ctx, now, isLit, ['#fef08a', '#bae6fd', '#d9f99d']);
    return;
  }

  if (theme === 'jiangnan') {
    const lanternBulbs = ['#fb923c', '#fde047', '#f87171', '#fef08a'];
    // Warm vermilion-and-gold Jiangnan water-town lantern strands over both arched canal bridges & tea dock
    drawFestiveStringLightStrand(ctx, 392, 452, 536, 452, 16, 6, false, lanternBulbs, isLit, now, camX, camY);
    drawFestiveStringLightStrand(ctx, 1064, 452, 1208, 452, 16, 6, false, lanternBulbs, isLit, now, camX, camY);
    drawFestiveStringLightStrand(ctx, 704, 424, 896, 424, 18, 8, false, lanternBulbs, isLit, now, camX, camY);
    drawAmbientSakuraPetals(ctx, now, isLit);
    return;
  }

  // theme === 'frontier': Parisian glowing starry string lights across cafe fountain plaza & Seine promenade!
  const starryBulbs = ['#fef9c3', '#fde68a', '#bae6fd', '#e9d5ff'];
  // Central Parisian fountain cafe square starry canopy strands
  drawFestiveStringLightStrand(ctx, 576, 424, 800, 440, 18, 9, false, starryBulbs, isLit, now, camX, camY);
  drawFestiveStringLightStrand(ctx, 800, 440, 1024, 424, 18, 9, false, starryBulbs, isLit, now, camX, camY);
  drawFestiveStringLightStrand(ctx, 576, 640, 800, 654, 14, 9, false, starryBulbs, isLit, now, camX, camY);
  drawFestiveStringLightStrand(ctx, 800, 654, 1024, 640, 14, 9, false, starryBulbs, isLit, now, camX, camY);
  // Romantic Seine cobblestone promenade overhead starry string light garlands
  const promenadeAnchors = [160, 352, 544, 736, 864, 1056, 1248, 1440];
  for (let i = 0; i < promenadeAnchors.length - 1; i++) {
    drawFestiveStringLightStrand(
      ctx,
      promenadeAnchors[i],
      688,
      promenadeAnchors[i + 1],
      688,
      15,
      7,
      false,
      starryBulbs,
      isLit,
      now,
      camX,
      camY
    );
  }
  drawAmbientStarlightMotes(ctx, now, isLit, ['#fef9c3', '#bae6fd', '#e9d5ff']);
}

/**
 * Renders the full 2D Tilemap World with frustum culling, 4-neighbor auto-tiling,
 * living canal koi & lily pads, Y-Sorted depth entities, roof/canopy translucent occlusion,
 * overhead festive string lights, and live night lighting.
 */
export function drawTilemapWorld(ctx: CanvasRenderingContext2D, rc: TilemapRenderContext) {
  const { map, gs, camX, camY, now, activeZoneId, collectedPickupIds, buildingArt, sprites, actor } = rc;
  const period = getTimePeriod(gs.timeOfDayMinutes);
  const isLit = period === 'sunset' || period === 'night';
  const homeStage = getHomeStage(gs);
  const walkFrame = Math.floor(now / 180) % 4;

  // 1. Frustum-culled ground, auto-tiled curbs, plaza compass mosaic & living canal life
  drawGroundLayer(ctx, map, camX, camY, now);

  // 2. Click-to-walk ground ripples & footstep dust puffs
  rc.ripples.forEach((r) => {
    const p = (now - r.bornAt) / 480;
    const rx = r.x - camX;
    const ry = r.y - camY;
    ctx.strokeStyle = `rgba(56, 189, 248, ${(1 - p).toFixed(2)})`;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(
      Math.round(rx - (6 + p * 14)),
      Math.round(ry - (3 + p * 6)),
      Math.round(12 + p * 28),
      Math.round(6 + p * 12)
    );
  });
  rc.dustPuffs.forEach((d) => {
    const p = (now - d.bornAt) / 360;
    ctx.fillStyle = `rgba(226, 232, 240, ${((1 - p) * 0.42).toFixed(2)})`;
    ctx.fillRect(Math.round(d.x - camX - 2), Math.round(d.y - camY - 2 - p * 6), 4, 3);
  });

  // 3. Y-Sorted Living Entities (Buildings, Trees, Bridge Lanterns, Town Props, Pickups, Roamers, Bot, Player)
  const drawList: Array<{ y: number; render: () => void }> = [];

  for (const b of map.buildings) {
    drawList.push({
      y: b.footY,
      render: () =>
        drawBuildingEntity(
          ctx,
          b,
          buildingArt,
          camX,
          camY,
          actor.px,
          actor.py,
          homeStage,
          isLit,
          now,
          activeZoneId
        ),
    });
  }

  for (const post of getBridgeCornerPostsForMap(map)) {
    drawList.push({
      y: post.y,
      render: () => drawBridgeLanternPost(ctx, post.x, post.y, camX, camY, isLit, now),
    });
  }

  for (const prop of map.props) {
    drawList.push({
      y: prop.footY,
      render: () => drawBenchOrLamp(ctx, prop, camX, camY, isLit, now, activeZoneId),
    });
  }

  // Animated Swirling Abyssal Dungeon Rift Portals inside 2D Open World!
  for (const portal of map.portals) {
    if (portal.kind !== 'dungeon') continue;
    drawList.push({
      y: portal.y,
      render: () => {
        const sx = Math.round(portal.x - camX);
        const sy = Math.round(portal.y - camY);
        if (sx < -60 || sx > RPG_W + 60 || sy < -80 || sy > RPG_H + 60) return;
        const spin = now / 360;
        ctx.save();
        ctx.fillStyle = 'rgba(8, 12, 26, 0.45)';
        ctx.beginPath();
        ctx.ellipse(sx, sy, 25, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(sx, sy - 32, 4, sx, sy - 32, 34);
        g.addColorStop(0, 'rgba(244, 114, 182, 0.92)');
        g.addColorStop(0.45, 'rgba(168, 85, 247, 0.55)');
        g.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(sx, sy - 32, 26, 36, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(sx, sy - 32, 18 + Math.sin(spin) * 2, 28, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = '#f0abfc';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(sx, sy - 32, 11, 20 + Math.cos(spin * 1.4) * 2, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        const riftLabel = map.id === 'town_hub' ? '⚡ 算力裂隙地下城' : portal.label;
        const riftAccent = map.id === 'town_hub' ? '#c084fc' : portal.accent;
        drawBuildingPlaque(ctx, sx, sy - 74, riftLabel, riftAccent, activeZoneId === portal.id);
      },
    });
  }

  for (const pickup of map.pickups) {
    if (collectedPickupIds.has(pickup.id)) continue;
    drawList.push({
      y: pickup.y,
      render: () => drawPickupItem(ctx, pickup, camX, camY, now, activeZoneId === `pickup_${pickup.id}`),
    });
  }

  for (const roamer of map.roamers) {
    const pos = computeRoamerPosition(roamer, now);
    const sx = Math.round(pos.x - camX);
    const sy = Math.round(pos.y - camY);
    if (sx < -50 || sx > RPG_W + 50 || sy < -60 || sy > RPG_H + 60) continue;
    const nearPlayer = Math.hypot(actor.px - pos.x, actor.py - pos.y) <= 58;
    drawList.push({
      y: pos.y,
      render: () => {
        drawPixelSprite(
          ctx,
          sprites,
          roamer.spriteId,
          sx,
          sy,
          pos.facing,
          pos.walking ? walkFrame : 0,
          roamer.accent,
          nearPlayer
        );
        if (nearPlayer && roamer.quotes.length > 0) {
          const q = roamer.quotes[Math.floor(now / 4400) % roamer.quotes.length];
          drawSpeechBubble(ctx, sx, sy - 66, `${roamer.name}：${q}`, roamer.accent);
        }
      },
    });
  }

  if (rc.extraRenderItems) {
    drawList.push(...rc.extraRenderItems);
  }

  // AI Companion Bot
  drawList.push({
    y: actor.botY,
    render: () => {
      drawPixelSprite(
        ctx,
        sprites,
        'agent_bot',
        Math.round(actor.botX - camX),
        Math.round(actor.botY - camY),
        actor.botFacing,
        actor.botWalking ? walkFrame : 0,
        '#22d3ee'
      );
    },
  });

  // Player
  drawList.push({
    y: actor.py,
    render: () => {
      const sx = Math.round(actor.px - camX);
      const sy = Math.round(actor.py - camY);
      if (actor.playerAuraColor) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const pulse = 0.45 + ((Math.sin(now / 360) + 1) / 2) * 0.4;
        ctx.strokeStyle = actor.playerAuraColor;
        ctx.globalAlpha = pulse;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(sx - 15, sy - 5, 30, 8);
        ctx.restore();
      }
      drawPixelSprite(
        ctx,
        sprites,
        actor.playerSprite,
        sx,
        sy,
        actor.facing,
        actor.walking ? walkFrame : 0,
        actor.playerAuraColor ?? '#38bdf8'
      );
    },
  });

  drawList.sort((a, b) => a.y - b.y);
  for (const item of drawList) {
    item.render();
  }

  // 4. Regional Overhead Festive / Starry String Lights & Atmospheric Particles
  drawRegionalOverheadAndAtmosphere(ctx, map, camX, camY, isLit, now);
}

/** Top-right 2D Radar Mini-Map for `town_hub` showing canal, plaza, buildings & live player dot */
export function drawTown2DMinimap(
  ctx: CanvasRenderingContext2D,
  map: WorldMap2D,
  px: number,
  py: number,
  camX: number,
  camY: number,
  now: number
) {
  const mw = 112;
  const mh = 78;
  const mx = RPG_W - mw - 10;
  const my = 40;

  ctx.fillStyle = 'rgba(7, 11, 24, 0.86)';
  ctx.fillRect(mx, my, mw, mh);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.58)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(mx + 0.5, my + 0.5, mw - 1, mh - 1);

  const sx = (mw - 6) / map.width;
  const sy = (mh - 6) / map.height;
  const ox = mx + 3;
  const oy = my + 3;

  // Draw simplified terrain tiles (water, stone, grass)
  for (let r = 0; r < map.rows; r++) {
    for (let c = 0; c < map.cols; c++) {
      const k = map.tiles[r * map.cols + c];
      if (k === 'canal_water') ctx.fillStyle = '#0ea5e9';
      else if (k === 'plaza_stone') ctx.fillStyle = '#e5dac7';
      else if (k === 'cobble') ctx.fillStyle = '#c4b299';
      else if (k === 'wood_bridge' || k === 'wood_dock') ctx.fillStyle = '#d97706';
      else if (k === 'sand') ctx.fillStyle = '#e7d1a4';
      else if (k === 'hedge') ctx.fillStyle = '#14532d';
      else ctx.fillStyle = '#256035';
      ctx.fillRect(
        ox + c * TILE_SIZE * sx,
        oy + r * TILE_SIZE * sy,
        Math.ceil(TILE_SIZE * sx),
        Math.ceil(TILE_SIZE * sy)
      );
    }
  }

  // Building pins
  for (const b of map.buildings) {
    if (!b.plaque && !b.brandColor) continue;
    ctx.fillStyle = b.brandColor ?? b.plaque?.accent ?? '#38bdf8';
    ctx.fillRect(Math.round(ox + b.x * sx) - 2, Math.round(oy + b.footY * sy) - 3, 4, 4);
  }

  // Camera viewport box
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(ox + camX * sx, oy + camY * sy, RPG_W * sx, RPG_H * sy);

  // Pulsing cyan player dot
  const blink = Math.floor(now / 300) % 2 === 0;
  ctx.fillStyle = blink ? '#ffffff' : '#22d3ee';
  ctx.fillRect(Math.round(ox + px * sx) - 2, Math.round(oy + py * sy) - 2, 4, 4);
}
