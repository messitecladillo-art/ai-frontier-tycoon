import { TILE_SIZE, type CollisionRect, type WorldMap2D } from './tilemapTypes';

export interface Vec2 {
  x: number;
  y: number;
}

/** Player physical foot-box half-extents (compact Stardew-style foot collider so doorways feel roomy!) */
export const PLAYER_HALF_W = 10;
export const PLAYER_HALF_H = 6;

export function getAllMapColliders(map: WorldMap2D): CollisionRect[] {
  const list: CollisionRect[] = [...map.extraColliders];
  for (const b of map.buildings) {
    if (b.collider) list.push(b.collider);
  }
  for (const p of map.props) {
    if (p.collider) list.push(p.collider);
  }
  return list;
}

export function isTileSolid(map: WorldMap2D, col: number, row: number): boolean {
  if (col < 0 || row < 0 || col >= map.cols || row >= map.rows) return true;
  const t = map.tiles[row * map.cols + col];
  return t === 'canal_water' || t === 'hedge';
}

function rectsOverlap(
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  b: CollisionRect
): boolean {
  return ax < b.x + b.w && ax + aw > b.x && ay < b.y + b.h && ay + ah > b.y;
}

/**
 * Checks if player centered at foot position (px, py) collides with solid map tiles or building colliders.
 */
export function isPositionBlocked(
  map: WorldMap2D,
  px: number,
  py: number,
  colliders: readonly CollisionRect[]
): boolean {
  const left = px - PLAYER_HALF_W;
  const top = py - PLAYER_HALF_H;
  const w = PLAYER_HALF_W * 2;
  const h = PLAYER_HALF_H * 2;

  if (left < 16 || top < 16 || left + w > map.width - 16 || top + h > map.height - 16) {
    return true;
  }

  // Check overlapping tile grid cells
  const c0 = Math.floor(left / TILE_SIZE);
  const c1 = Math.floor((left + w - 0.01) / TILE_SIZE);
  const r0 = Math.floor(top / TILE_SIZE);
  const r1 = Math.floor((top + h - 0.01) / TILE_SIZE);
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      if (isTileSolid(map, c, r)) return true;
    }
  }

  for (const rect of colliders) {
    if (rectsOverlap(left, top, w, h, rect)) return true;
  }
  return false;
}

/**
 * Smooth Stardew/Eastward Sliding AABB motion:
 * Resolves X and Y independently so brushing against a wall, fence, or canal bank slides smoothly.
 */
export function moveWithSlidingCollision(
  map: WorldMap2D,
  px: number,
  py: number,
  dx: number,
  dy: number,
  colliders: readonly CollisionRect[]
): Vec2 {
  let nx = px;
  let ny = py;
  if (dx !== 0) {
    const tryX = px + dx;
    if (!isPositionBlocked(map, tryX, ny, colliders)) {
      nx = tryX;
    }
  }
  if (dy !== 0) {
    const tryY = py + dy;
    if (!isPositionBlocked(map, nx, tryY, colliders)) {
      ny = tryY;
    }
  }
  return { x: nx, y: ny };
}

/**
 * Precomputed boolean walkability grid (1 cell = 1 tile 32x32) for ultra-fast <0.4ms A* pathfinding.
 */
export function buildWalkableGrid(map: WorldMap2D): Uint8Array {
  const grid = new Uint8Array(map.cols * map.rows);
  const colliders = getAllMapColliders(map);
  for (let r = 0; r < map.rows; r++) {
    for (let c = 0; c < map.cols; c++) {
      const cx = c * TILE_SIZE + TILE_SIZE / 2;
      const cy = r * TILE_SIZE + TILE_SIZE / 2;
      grid[r * map.cols + c] = isPositionBlocked(map, cx, cy, colliders) ? 0 : 1;
    }
  }
  return grid;
}

function findNearestWalkableCell(
  cols: number,
  rows: number,
  grid: Uint8Array,
  sc: number,
  sr: number
): { c: number; r: number } | null {
  const clampedC = Math.max(0, Math.min(cols - 1, sc));
  const clampedR = Math.max(0, Math.min(rows - 1, sr));
  if (grid[clampedR * cols + clampedC] === 1) return { c: clampedC, r: clampedR };

  for (let radius = 1; radius <= 6; radius++) {
    let best: { c: number; r: number; dist: number } | null = null;
    for (let dr = -radius; dr <= radius; dr++) {
      for (let dc = -radius; dc <= radius; dc++) {
        if (Math.abs(dr) !== radius && Math.abs(dc) !== radius) continue;
        const nc = clampedC + dc;
        const nr = clampedR + dr;
        if (nc < 0 || nr < 0 || nc >= cols || nr >= rows) continue;
        if (grid[nr * cols + nc] === 1) {
          const dist = dc * dc + dr * dr;
          if (!best || dist < best.dist) best = { c: nc, r: nr, dist };
        }
      }
    }
    if (best) return { c: best.c, r: best.r };
  }
  return null;
}

const DIRS = [
  { dc: 1, dr: 0, cost: 1 },
  { dc: -1, dr: 0, cost: 1 },
  { dc: 0, dr: 1, cost: 1 },
  { dc: 0, dr: -1, cost: 1 },
  { dc: 1, dr: 1, cost: 1.414 },
  { dc: -1, dr: 1, cost: 1.414 },
  { dc: 1, dr: -1, cost: 1.414 },
  { dc: -1, dr: -1, cost: 1.414 },
];

/**
 * 8-direction corner-safe A* pathfinder on tile grid:
 * Lets the player click across a canal, fountain, or building and automatically walk around obstacles & over bridges!
 */
export function findGridPath(
  map: WorldMap2D,
  grid: Uint8Array,
  startX: number,
  startY: number,
  goalX: number,
  goalY: number
): Vec2[] {
  const startCell = findNearestWalkableCell(
    map.cols,
    map.rows,
    grid,
    Math.floor(startX / TILE_SIZE),
    Math.floor(startY / TILE_SIZE)
  );
  const goalCell = findNearestWalkableCell(
    map.cols,
    map.rows,
    grid,
    Math.floor(goalX / TILE_SIZE),
    Math.floor(goalY / TILE_SIZE)
  );
  if (!startCell || !goalCell) return [];
  const startIdx = startCell.r * map.cols + startCell.c;
  const goalIdx = goalCell.r * map.cols + goalCell.c;
  if (startIdx === goalIdx) {
    return [{ x: goalX, y: goalY }];
  }

  const total = map.cols * map.rows;
  const gScore = new Float32Array(total).fill(Number.POSITIVE_INFINITY);
  const fScore = new Float32Array(total).fill(Number.POSITIVE_INFINITY);
  const cameFrom = new Int32Array(total).fill(-1);
  const closed = new Uint8Array(total);
  const inOpen = new Uint8Array(total);
  const open: number[] = [startIdx];

  gScore[startIdx] = 0;
  fScore[startIdx] = Math.hypot(goalCell.c - startCell.c, goalCell.r - startCell.r);
  inOpen[startIdx] = 1;

  let expanded = 0;
  while (open.length > 0 && expanded < 2400) {
    expanded++;
    // Pop lowest fScore from open list
    let bestPos = 0;
    let bestF = fScore[open[0]];
    for (let i = 1; i < open.length; i++) {
      const f = fScore[open[i]];
      if (f < bestF) {
        bestF = f;
        bestPos = i;
      }
    }
    const curr = open[bestPos];
    open[bestPos] = open[open.length - 1];
    open.pop();
    inOpen[curr] = 0;

    if (curr === goalIdx) {
      // Reconstruct world-space path
      const raw: Vec2[] = [];
      let trace = curr;
      while (trace !== -1 && trace !== startIdx) {
        const tc = trace % map.cols;
        const tr = Math.floor(trace / map.cols);
        raw.push({
          x: tc * TILE_SIZE + TILE_SIZE / 2,
          y: tr * TILE_SIZE + TILE_SIZE / 2,
        });
        trace = cameFrom[trace];
      }
      raw.reverse();
      // Snap exact final point if walkable
      const colliders = getAllMapColliders(map);
      if (raw.length > 0 && !isPositionBlocked(map, goalX, goalY, colliders)) {
        raw[raw.length - 1] = { x: goalX, y: goalY };
      }
      return raw;
    }

    closed[curr] = 1;
    const cc = curr % map.cols;
    const cr = Math.floor(curr / map.cols);

    for (const d of DIRS) {
      const nc = cc + d.dc;
      const nr = cr + d.dr;
      if (nc < 0 || nr < 0 || nc >= map.cols || nr >= map.rows) continue;
      const nIdx = nr * map.cols + nc;
      if (closed[nIdx] || grid[nIdx] === 0) continue;
      // Prevent diagonal corner clipping through solid walls or canal edges!
      if (d.dc !== 0 && d.dr !== 0) {
        if (grid[cr * map.cols + nc] === 0 || grid[nr * map.cols + cc] === 0) continue;
      }
      const tentativeG = gScore[curr] + d.cost;
      if (tentativeG < gScore[nIdx]) {
        cameFrom[nIdx] = curr;
        gScore[nIdx] = tentativeG;
        fScore[nIdx] = tentativeG + Math.hypot(goalCell.c - nc, goalCell.r - nr);
        if (!inOpen[nIdx]) {
          open.push(nIdx);
          inOpen[nIdx] = 1;
        }
      }
    }
  }

  return [];
}

/** Smoothly updates 2D camera viewport `(camX, camY)` clamped within map bounds */
export function updateCamera2D(
  camX: number,
  camY: number,
  targetX: number,
  targetY: number,
  viewW: number,
  viewH: number,
  mapW: number,
  mapH: number,
  dt: number
): Vec2 {
  const maxCamX = Math.max(0, mapW - viewW);
  const maxCamY = Math.max(0, mapH - viewH);
  const desiredX = Math.max(0, Math.min(maxCamX, targetX - viewW / 2));
  const desiredY = Math.max(0, Math.min(maxCamY, targetY - viewH / 2));
  const lerp = Math.min(1, 8.5 * dt);
  return {
    x: camX + (desiredX - camX) * lerp,
    y: camY + (desiredY - camY) * lerp,
  };
}
