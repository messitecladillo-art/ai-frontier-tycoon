import { TILE_SIZE, type TileKind } from './tilemapTypes';

/** Deterministic pixel hash for organic Stardew-style surface texture dithering */
function hash2(x: number, y: number, seed: number): number {
  let n = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  n = (n ^ (n >> 13)) * 1274126177;
  return ((n ^ (n >> 16)) >>> 0) / 4294967296;
}

export interface BakedTileset {
  variants: Record<TileKind, HTMLCanvasElement[]>;
  waterFrames: HTMLCanvasElement[];
}

function makeOffscreen(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = TILE_SIZE;
  c.height = TILE_SIZE;
  return c;
}

function bakeGrassTile(seed: number, withFlowers: boolean): HTMLCanvasElement {
  const c = makeOffscreen();
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  // Sunlit warm Stardew meadow emerald base
  ctx.fillStyle = '#5c9449';
  ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);

  // Subtle 2px pixel turf variation & sunlit patches
  for (let y = 0; y < TILE_SIZE; y += 2) {
    for (let x = 0; x < TILE_SIZE; x += 2) {
      const h = hash2(x, y, seed);
      if (h < 0.18) {
        ctx.fillStyle = '#528742';
        ctx.fillRect(x, y, 2, 2);
      } else if (h > 0.84) {
        ctx.fillStyle = '#6ba353';
        ctx.fillRect(x, y, 2, 2);
      }
    }
  }

  // Hand-pixelled grass tufts (warm highlights + dark root)
  for (let i = 0; i < 4; i++) {
    const gx = 3 + Math.floor(hash2(i, 1, seed) * 24);
    const gy = 4 + Math.floor(hash2(i, 2, seed) * 24);
    ctx.fillStyle = '#426e37';
    ctx.fillRect(gx, gy + 2, 3, 1);
    ctx.fillStyle = '#7bb35c';
    ctx.fillRect(gx, gy, 1, 2);
    ctx.fillRect(gx + 2, gy - 1, 1, 3);
  }

  if (withFlowers) {
    const petalColors = ['#fde047', '#fda4af', '#f8fafc', '#93c5fd'];
    for (let i = 0; i < 3; i++) {
      const fx = 4 + Math.floor(hash2(i, 11, seed) * 23);
      const fy = 4 + Math.floor(hash2(i, 17, seed) * 23);
      const petal = petalColors[(seed + i) % petalColors.length];
      ctx.fillStyle = '#3f6e33';
      ctx.fillRect(fx, fy + 2, 2, 2);
      ctx.fillStyle = petal;
      ctx.fillRect(fx - 1, fy, 1, 1);
      ctx.fillRect(fx + 1, fy, 1, 1);
      ctx.fillRect(fx, fy - 1, 1, 1);
      ctx.fillRect(fx, fy + 1, 1, 1);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(fx, fy, 1, 1);
    }
  }
  return c;
}

function bakeCobbleTile(seed: number): HTMLCanvasElement {
  const c = makeOffscreen();
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  // Warm Eastward/Stardew sand-mortar bed
  ctx.fillStyle = '#8b7965';
  ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);

  // Staggered hand-beveled cobblestone bricks
  const stones = [
    { x: 1, y: 1, w: 14, h: 9 },
    { x: 16, y: 1, w: 15, h: 9 },
    { x: 0, y: 11, w: 8, h: 9 },
    { x: 9, y: 11, w: 14, h: 9 },
    { x: 24, y: 11, w: 8, h: 9 },
    { x: 1, y: 21, w: 15, h: 10 },
    { x: 17, y: 21, w: 14, h: 10 },
  ];
  const fills = ['#cbb79d', '#c3ae93', '#d2c0a8', '#baa58b'];
  stones.forEach((s, idx) => {
    const tone = fills[Math.floor(hash2(idx, 3, seed) * fills.length)];
    ctx.fillStyle = tone;
    ctx.fillRect(s.x, s.y, s.w, s.h);
    // Warm sunlit top highlight
    ctx.fillStyle = '#e0d2bc';
    ctx.fillRect(s.x + 1, s.y, Math.max(1, s.w - 2), 1);
    // Crisp lower bevel shadow
    ctx.fillStyle = '#9e8a73';
    ctx.fillRect(s.x, s.y + s.h - 1, s.w, 1);
  });
  return c;
}

function bakePlazaStoneTile(seed: number): HTMLCanvasElement {
  const c = makeOffscreen();
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  // Refined creamy-limestone plaza pavers
  ctx.fillStyle = '#a69888';
  ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);

  const quads = [
    { x: 1, y: 1, w: 14, h: 14 },
    { x: 17, y: 1, w: 14, h: 14 },
    { x: 1, y: 17, w: 14, h: 14 },
    { x: 17, y: 17, w: 14, h: 14 },
  ];
  const shades = ['#ded2c1', '#d6c8b5', '#e4d9ca', '#cfc0ac'];
  quads.forEach((q, idx) => {
    ctx.fillStyle = shades[Math.floor(hash2(idx, 9, seed) * shades.length)];
    ctx.fillRect(q.x, q.y, q.w, q.h);
    ctx.fillStyle = '#efe7dc';
    ctx.fillRect(q.x, q.y, q.w - 1, 1);
    ctx.fillRect(q.x, q.y, 1, q.h - 1);
    ctx.fillStyle = '#b4a593';
    ctx.fillRect(q.x, q.y + q.h - 1, q.w, 1);
    ctx.fillRect(q.x + q.w - 1, q.y, 1, q.h);
  });
  return c;
}

function bakeWaterFrame(frame: number): HTMLCanvasElement {
  const c = makeOffscreen();
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  // Deep luminous turquoise-cerulean canal water
  ctx.fillStyle = '#1e7496';
  ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);

  // Mid-tone horizontal currents
  ctx.fillStyle = '#2486ab';
  ctx.fillRect(0, 4, TILE_SIZE, 6);
  ctx.fillRect(0, 18, TILE_SIZE, 8);

  // Shimmering animated pixel wave crests
  const shift = frame * 10;
  ctx.fillStyle = '#53b7d4';
  ctx.fillRect((4 + shift) % 28, 6, 7, 2);
  ctx.fillRect((18 + shift) % 28, 21, 8, 2);
  ctx.fillStyle = '#bae6fd';
  ctx.fillRect((6 + shift) % 28, 6, 3, 1);
  ctx.fillRect((20 + shift) % 28, 21, 4, 1);
  ctx.fillStyle = '#165a78';
  ctx.fillRect((10 + shift) % 28, 13, 6, 1);
  return c;
}

function bakeWoodBridgeTile(seed: number): HTMLCanvasElement {
  const c = makeOffscreen();
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  // Rich warm cedar bridge planks
  ctx.fillStyle = '#5a3a24';
  ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);

  for (let x = 0; x < TILE_SIZE; x += 8) {
    const shade = hash2(x, 0, seed) > 0.5 ? '#9c6b43' : '#8f5f39';
    ctx.fillStyle = shade;
    ctx.fillRect(x + 1, 0, 6, TILE_SIZE);
    ctx.fillStyle = '#b68356';
    ctx.fillRect(x + 1, 0, 1, TILE_SIZE);
    // Nail studs
    ctx.fillStyle = '#3f2818';
    ctx.fillRect(x + 3, 3, 2, 2);
    ctx.fillRect(x + 3, TILE_SIZE - 5, 2, 2);
  }
  return c;
}

function bakeWoodDockTile(seed: number): HTMLCanvasElement {
  const c = makeOffscreen();
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  ctx.fillStyle = '#4e3320';
  ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
  for (let y = 0; y < TILE_SIZE; y += 8) {
    ctx.fillStyle = hash2(0, y, seed) > 0.5 ? '#906441' : '#825838';
    ctx.fillRect(0, y + 1, TILE_SIZE, 6);
    ctx.fillStyle = '#ad7c53';
    ctx.fillRect(0, y + 1, TILE_SIZE, 1);
  }
  return c;
}

function bakeSandTile(seed: number): HTMLCanvasElement {
  const c = makeOffscreen();
  const ctx = c.getContext('2d');
  if (!ctx) return c;
  ctx.fillStyle = '#e5cf9f';
  ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
  for (let y = 0; y < TILE_SIZE; y += 2) {
    for (let x = 0; x < TILE_SIZE; x += 2) {
      const h = hash2(x, y, seed);
      if (h < 0.16) {
        ctx.fillStyle = '#d4bc89';
        ctx.fillRect(x, y, 2, 2);
      } else if (h > 0.88) {
        ctx.fillStyle = '#f2e2bc';
        ctx.fillRect(x, y, 2, 2);
      }
    }
  }
  return c;
}

function bakeHedgeTile(seed: number): HTMLCanvasElement {
  const c = makeOffscreen();
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  // Deep forest base + rounded sunlit top foliage clusters
  ctx.fillStyle = '#254a2c';
  ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
  ctx.fillStyle = '#336637';
  ctx.fillRect(1, 2, TILE_SIZE - 2, TILE_SIZE - 6);
  ctx.fillStyle = '#498544';
  ctx.fillRect(2, 2, TILE_SIZE - 4, 16);
  ctx.fillStyle = '#68a656';
  ctx.fillRect(4, 3, 10, 6);
  ctx.fillRect(17, 4, 11, 5);
  // Tiny blossom accents
  if (seed % 2 === 0) {
    ctx.fillStyle = '#fda4af';
    ctx.fillRect(9, 10, 2, 2);
    ctx.fillRect(22, 12, 2, 2);
  }
  // Dark bottom bevel shadow
  ctx.fillStyle = '#18331e';
  ctx.fillRect(0, TILE_SIZE - 4, TILE_SIZE, 4);
  return c;
}

let cachedAtlas: BakedTileset | null = null;

export function getBakedTileset(): BakedTileset | null {
  if (typeof document === 'undefined') return null;
  if (cachedAtlas) return cachedAtlas;

  cachedAtlas = {
    variants: {
      grass: [bakeGrassTile(1, false), bakeGrassTile(2, false), bakeGrassTile(3, false)],
      flower_grass: [bakeGrassTile(11, true), bakeGrassTile(12, true)],
      cobble: [bakeCobbleTile(21), bakeCobbleTile(22)],
      plaza_stone: [bakePlazaStoneTile(31), bakePlazaStoneTile(32)],
      canal_water: [bakeWaterFrame(0)],
      wood_bridge: [bakeWoodBridgeTile(41), bakeWoodBridgeTile(42)],
      wood_dock: [bakeWoodDockTile(51)],
      sand: [bakeSandTile(61), bakeSandTile(62)],
      hedge: [bakeHedgeTile(71), bakeHedgeTile(72)],
    },
    waterFrames: [bakeWaterFrame(0), bakeWaterFrame(1), bakeWaterFrame(2)],
  };
  return cachedAtlas;
}
