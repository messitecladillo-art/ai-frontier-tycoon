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
  const waterIdx = Math.floor(now / 420) % 3;

  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      const kind = map.tiles[r * map.cols + c];
      const sx = Math.round(c * TILE_SIZE - camX);
      const sy = Math.round(r * TILE_SIZE - camY);

      if (atlas) {
        if (kind === 'canal_water') {
          ctx.drawImage(atlas.waterFrames[waterIdx], sx, sy);
        } else {
          const list = atlas.variants[kind];
          const v = list[(c * 7 + r * 13) % list.length];
          ctx.drawImage(v, sx, sy);
        }
      } else {
        ctx.fillStyle = kind === 'canal_water' ? '#1e7496' : '#5c9449';
        ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
      }

      // Auto-tiling crisp stone embankments along canal water edges & bridge railings
      if (kind === 'canal_water') {
        const up = r > 0 ? map.tiles[(r - 1) * map.cols + c] : 'canal_water';
        const down = r < map.rows - 1 ? map.tiles[(r + 1) * map.cols + c] : 'canal_water';
        if (up !== 'canal_water' && up !== 'wood_bridge') {
          // Carved limestone top canal wall + soft water shadow
          ctx.fillStyle = '#c4b8a6';
          ctx.fillRect(sx, sy, TILE_SIZE, 3);
          ctx.fillStyle = '#7a7066';
          ctx.fillRect(sx, sy + 3, TILE_SIZE, 4);
          ctx.fillStyle = 'rgba(7, 24, 38, 0.35)';
          ctx.fillRect(sx, sy + 7, TILE_SIZE, 4);
        }
        if (down !== 'canal_water' && down !== 'wood_bridge') {
          ctx.fillStyle = '#b4a896';
          ctx.fillRect(sx, sy + TILE_SIZE - 4, TILE_SIZE, 4);
          ctx.fillStyle = '#6e645b';
          ctx.fillRect(sx, sy + TILE_SIZE - 5, TILE_SIZE, 1);
        }
      } else if (kind === 'wood_bridge') {
        const left = c > 0 ? map.tiles[r * map.cols + (c - 1)] : 'wood_bridge';
        const right = c < map.cols - 1 ? map.tiles[r * map.cols + (c + 1)] : 'wood_bridge';
        // Warm timber railings on bridge sides
        if (left === 'canal_water') {
          ctx.fillStyle = '#472c1a';
          ctx.fillRect(sx, sy, 4, TILE_SIZE);
          ctx.fillStyle = '#c69362';
          ctx.fillRect(sx + 1, sy, 2, TILE_SIZE);
        }
        if (right === 'canal_water') {
          ctx.fillStyle = '#472c1a';
          ctx.fillRect(sx + TILE_SIZE - 4, sy, 4, TILE_SIZE);
          ctx.fillStyle = '#c69362';
          ctx.fillRect(sx + TILE_SIZE - 3, sy, 2, TILE_SIZE);
        }
      } else if (kind === 'cobble' || kind === 'plaza_stone') {
        // Subtle grass-to-stone curb border
        const up = r > 0 ? map.tiles[(r - 1) * map.cols + c] : kind;
        if (up === 'grass' || up === 'flower_grass') {
          ctx.fillStyle = 'rgba(56, 86, 44, 0.42)';
          ctx.fillRect(sx, sy, TILE_SIZE, 2);
        }
      }
    }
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
  activeZoneId: string | null
) {
  const sx = Math.round(b.x - camX);
  const sy = Math.round(b.footY - camY);
  if (sx + b.drawW / 2 < -40 || sx - b.drawW / 2 > RPG_W + 40) return;
  if (sy < -40 || sy - b.drawH > RPG_H + 40) return;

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

  // Soft grounded contact shadow beneath building/tree
  ctx.fillStyle = 'rgba(8, 12, 24, 0.28)';
  ctx.fillRect(
    Math.round(sx - renderW * 0.42),
    Math.round(sy - 8),
    Math.round(renderW * 0.84),
    11
  );

  ctx.save();
  if (playerBehind) {
    ctx.globalAlpha = 0.52;
  }

  if (img && img.complete && img.naturalWidth > 0) {
    ctx.drawImage(
      img,
      Math.round(sx - renderW / 2),
      Math.round(sy - renderH),
      renderW,
      renderH
    );
  } else {
    // Graceful pixel architectural placeholder while sprite finishes loading
    ctx.fillStyle = '#27344f';
    ctx.fillRect(Math.round(sx - renderW / 2 + 8), Math.round(sy - renderH + 16), renderW - 16, renderH - 16);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2;
    ctx.strokeRect(Math.round(sx - renderW / 2 + 8), Math.round(sy - renderH + 16), renderW - 16, renderH - 16);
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

  if (b.plaque) {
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
  if (sx < -40 || sx > RPG_W + 40 || sy < -40 || sy > RPG_H + 50) return;

  if (prop.kind === 'lamp') {
    // 32-bit wrought-iron Stardew streetlamp
    ctx.fillStyle = 'rgba(7, 10, 22, 0.35)';
    ctx.fillRect(sx - 6, sy - 2, 12, 4);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(sx - 4, sy - 5, 8, 5);
    ctx.fillStyle = '#334155';
    ctx.fillRect(sx - 2, sy - 38, 4, 34);
    ctx.fillStyle = '#475569';
    ctx.fillRect(sx - 1, sy - 38, 1, 34);
    // Lantern head
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(sx - 6, sy - 46, 12, 9);
    ctx.fillStyle = isLit ? '#fef08a' : '#cbd5e1';
    ctx.fillRect(sx - 4, sy - 44, 8, 5);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(sx - 7, sy - 48, 14, 2);

    if (isLit) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const flicker = 0.28 + ((Math.sin(now / 650 + prop.x) + 1) / 2) * 0.1;
      const g = ctx.createRadialGradient(sx, sy - 40, 3, sx, sy - 20, 48);
      g.addColorStop(0, `rgba(254, 240, 138, ${(flicker * 1.4).toFixed(2)})`);
      g.addColorStop(0.55, `rgba(251, 191, 36, ${(flicker * 0.45).toFixed(2)})`);
      g.addColorStop(1, 'rgba(251, 146, 60, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sx, sy - 24, 48, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (prop.kind === 'bench') {
    // Shaded oak & cast-iron park bench
    ctx.fillStyle = 'rgba(7, 10, 22, 0.34)';
    ctx.fillRect(sx - 21, sy - 2, 42, 5);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(sx - 18, sy - 10, 3, 10);
    ctx.fillRect(sx + 15, sy - 10, 3, 10);
    // Seat & backrest planks
    ctx.fillStyle = '#7c4d2b';
    ctx.fillRect(sx - 20, sy - 16, 40, 4);
    ctx.fillRect(sx - 20, sy - 11, 40, 4);
    ctx.fillStyle = '#b67e4c';
    ctx.fillRect(sx - 19, sy - 16, 38, 1);
    ctx.fillRect(sx - 19, sy - 11, 38, 1);
    ctx.fillStyle = '#5c371e';
    ctx.fillRect(sx - 20, sy - 7, 40, 2);
    if (prop.label && activeZoneId === prop.id) {
      drawBuildingPlaque(ctx, sx, sy - 26, prop.label, prop.accent ?? '#38bdf8', true);
    }
  } else if (prop.kind === 'signpost') {
    ctx.fillStyle = 'rgba(7, 10, 22, 0.32)';
    ctx.fillRect(sx - 6, sy - 2, 12, 4);
    ctx.fillStyle = '#6b4226';
    ctx.fillRect(sx - 2, sy - 22, 4, 22);
    ctx.fillStyle = '#9c683e';
    ctx.fillRect(sx - 12, sy - 26, 24, 10);
    ctx.strokeStyle = '#3f2514';
    ctx.lineWidth = 1;
    ctx.strokeRect(sx - 11.5, sy - 25.5, 23, 9);
    ctx.fillStyle = '#f5e6cc';
    ctx.fillRect(sx - 8, sy - 22, 16, 1);
    ctx.fillRect(sx - 6, sy - 19, 12, 1);
  } else if (prop.kind === 'bulletin' || prop.kind === 'arena_board') {
    const isArena = prop.kind === 'arena_board';
    ctx.fillStyle = 'rgba(7, 10, 22, 0.35)';
    ctx.fillRect(sx - 18, sy - 3, 36, 5);
    // Wooden posts
    ctx.fillStyle = '#5c3a21';
    ctx.fillRect(sx - 14, sy - 30, 4, 30);
    ctx.fillRect(sx + 10, sy - 30, 4, 30);
    // Board frame
    ctx.fillStyle = isArena ? '#1e293b' : '#784928';
    ctx.fillRect(sx - 18, sy - 34, 36, 22);
    ctx.fillStyle = isArena ? '#0f172a' : '#c99b68';
    ctx.fillRect(sx - 15, sy - 31, 30, 16);
    // Pinned paper notices or glowing battle brackets
    if (isArena) {
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(sx - 12, sy - 28, 10, 4);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(sx + 2, sy - 28, 10, 4);
      ctx.fillStyle = '#34d399';
      ctx.fillRect(sx - 6, sy - 21, 12, 4);
    } else {
      ctx.fillStyle = '#fef9c3';
      ctx.fillRect(sx - 12, sy - 29, 8, 9);
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(sx - 2, sy - 28, 8, 8);
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(sx + 7, sy - 29, 6, 7);
    }
    // Roof cap
    ctx.fillStyle = isArena ? '#0284c7' : '#854d0e';
    ctx.fillRect(sx - 20, sy - 38, 40, 5);
    if (prop.label) {
      drawBuildingPlaque(
        ctx,
        sx,
        sy - 48,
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
  ctx.fillRect(sx - 8, sy - 2, 16, 5);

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
 * Renders the full 2D Tilemap World with frustum culling, Y-Sorted depth entities,
 * roof/canopy translucent occlusion, and live night lighting.
 */
export function drawTilemapWorld(ctx: CanvasRenderingContext2D, rc: TilemapRenderContext) {
  const { map, gs, camX, camY, now, activeZoneId, collectedPickupIds, buildingArt, sprites, actor } =
    rc;
  const period = getTimePeriod(gs.timeOfDayMinutes);
  const isLit = period === 'sunset' || period === 'night';
  const homeStage = getHomeStage(gs);
  const walkFrame = Math.floor(now / 180) % 4;

  // 1. Frustum-culled ground & animated canal water tiles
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

  // 3. Y-Sorted Living Entities (Buildings, Trees, Lamps, Benches, Pickups, Roamers, Bot, Player)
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
          activeZoneId
        ),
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
        ctx.fillRect(sx - 24, sy - 4, 48, 8);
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

        drawBuildingPlaque(
          ctx,
          sx,
          sy - 74,
          '⚡ 算力裂隙地下城',
          '#c084fc',
          activeZoneId === portal.id
        );
      },
    });
  }

  for (const pickup of map.pickups) {
    if (collectedPickupIds.has(pickup.id)) continue;
    drawList.push({
      y: pickup.y,
      render: () =>
        drawPickupItem(ctx, pickup, camX, camY, now, activeZoneId === `pickup_${pickup.id}`),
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
}

/** Top-center 2D Radar Mini-Map for `town_hub` showing canal, plaza, buildings & live player dot */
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
      else if (k === 'plaza_stone' || k === 'cobble') ctx.fillStyle = '#cbd5e1';
      else if (k === 'wood_bridge') ctx.fillStyle = '#d97706';
      else if (k === 'hedge') ctx.fillStyle = '#14532d';
      else ctx.fillStyle = '#1f4d32';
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
    if (!b.plaque) continue;
    ctx.fillStyle = b.plaque.accent;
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
