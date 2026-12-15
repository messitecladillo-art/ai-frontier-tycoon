import { TILE_SIZE, type TileKind } from './tilemapTypes';

/** Deterministic pixel hash for organic Stardew × Eastward surface texture dithering */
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

/** Draws a hand-pixelled 3-blade grass tuft with shaded root and sunlit tips */
function drawGrassTuft(ctx: CanvasRenderingContext2D, gx: number, gy: number, tall: boolean) {
  ctx.fillStyle = '#3d6f32';
  ctx.fillRect(gx, gy + 2, 4, 1);
  ctx.fillStyle = '#4e873c';
  ctx.fillRect(gx, gy + 1, 1, 1);
  ctx.fillRect(gx + 2, gy, 1, 2);
  ctx.fillRect(gx + 3, gy + 1, 1, 1);
  ctx.fillStyle = '#7ec054';
  ctx.fillRect(gx, gy, 1, 1);
  ctx.fillRect(gx + 2, gy - (tall ? 1 : 0), 1, 1);
  if (tall) {
    ctx.fillStyle = '#9fd364';
    ctx.fillRect(gx + 2, gy - 1, 1, 1);
  }
}

/** Draws a cozy 3-leaf clover rosette in warm meadow greens */
function drawCloverCluster(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  ctx.fillStyle = '#35622c';
  ctx.fillRect(cx - 1, cy + 1, 4, 2);
  ctx.fillStyle = '#6db34c';
  ctx.fillRect(cx - 1, cy, 2, 1);
  ctx.fillRect(cx + 1, cy, 2, 1);
  ctx.fillRect(cx, cy - 1, 2, 1);
  ctx.fillStyle = '#98cf60';
  ctx.fillRect(cx, cy - 1, 1, 1);
  ctx.fillRect(cx + 1, cy, 1, 1);
}

/** Draws a tiny rounded limestone pebble nestled in meadow grass */
function drawTinyPebble(ctx: CanvasRenderingContext2D, px: number, py: number, big: boolean) {
  ctx.fillStyle = '#3e6d32';
  ctx.fillRect(px, py + (big ? 2 : 1), big ? 4 : 3, 1);
  ctx.fillStyle = '#948674';
  ctx.fillRect(px, py, big ? 4 : 3, big ? 2 : 1);
  ctx.fillStyle = '#c8baa4';
  ctx.fillRect(px, py, big ? 3 : 2, 1);
  ctx.fillStyle = '#e5dac7';
  ctx.fillRect(px, py, 1, 1);
}

/** Draws a hand-crafted Stardew wildflower with leafy stem, shaded petals & golden stamen */
function drawWildflower(
  ctx: CanvasRenderingContext2D,
  fx: number,
  fy: number,
  petalDark: string,
  petalLight: string,
  center: string
) {
  // Ground leaf rosette & stem
  ctx.fillStyle = '#34632c';
  ctx.fillRect(fx - 1, fy + 2, 3, 2);
  ctx.fillStyle = '#539441';
  ctx.fillRect(fx - 2, fy + 2, 1, 1);
  ctx.fillRect(fx + 2, fy + 2, 1, 1);
  ctx.fillRect(fx, fy + 1, 1, 2);
  // Shaded outer petals
  ctx.fillStyle = petalDark;
  ctx.fillRect(fx - 1, fy, 3, 2);
  ctx.fillRect(fx, fy - 1, 1, 3);
  // Sunlit upper petals
  ctx.fillStyle = petalLight;
  ctx.fillRect(fx - 1, fy, 1, 1);
  ctx.fillRect(fx, fy - 1, 1, 1);
  ctx.fillRect(fx + 1, fy, 1, 1);
  // Warm stamen core
  ctx.fillStyle = center;
  ctx.fillRect(fx, fy, 1, 1);
}

/** Shared sunlit meadow base so `grass` & `flower_grass` transition with ZERO seam */
function paintMeadowTurfBase(ctx: CanvasRenderingContext2D, seed: number) {
  // Harmonized with prop_park_tree.png sunlit emerald meadow
  ctx.fillStyle = '#5f9846';
  ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);

  // Soft organic mottled sunlit & shaded meadow patches (2x2 & 4x2 sweeps)
  for (let y = 0; y < TILE_SIZE; y += 2) {
    for (let x = 0; x < TILE_SIZE; x += 2) {
      const h = hash2(x, y, seed);
      if (h < 0.14) {
        ctx.fillStyle = '#538a3e';
        ctx.fillRect(x, y, 2, 2);
      } else if (h < 0.22) {
        ctx.fillStyle = '#4e823a';
        ctx.fillRect(x, y, 2, 1);
      } else if (h > 0.85) {
        ctx.fillStyle = '#6da74f';
        ctx.fillRect(x, y, 2, 2);
      } else if (h > 0.78) {
        ctx.fillStyle = '#75b254';
        ctx.fillRect(x, y, 2, 1);
      }
    }
  }

  // Soft sunlit diagonal meadow swell (subtle organic warmth)
  ctx.fillStyle = 'rgba(167, 212, 96, 0.12)';
  const patchX = 4 + Math.floor(hash2(seed, 5, 91) * 12);
  const patchY = 4 + Math.floor(hash2(seed, 9, 91) * 12);
  ctx.fillRect(patchX, patchY, 10, 4);
  ctx.fillRect(patchX + 2, patchY - 1, 6, 6);
}

function bakeGrassTile(seed: number, variantIdx: number): HTMLCanvasElement {
  const c = makeOffscreen();
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  paintMeadowTurfBase(ctx, seed);

  // Hand-pixelled sweeping grass tufts
  const tuftCount = variantIdx === 3 ? 5 : 4;
  for (let i = 0; i < tuftCount; i++) {
    const gx = 3 + Math.floor(hash2(i, 1, seed) * 24);
    const gy = 4 + Math.floor(hash2(i, 2, seed) * 23);
    drawGrassTuft(ctx, gx, gy, (i + variantIdx) % 2 === 0);
  }

  // Distinct organic micro-story per variant (zero repetitive grid!)
  if (variantIdx === 0) {
    // Cozy clover rosettes
    drawCloverCluster(ctx, 7, 11);
    drawCloverCluster(ctx, 22, 23);
  } else if (variantIdx === 1) {
    // Sun-warmed meadow pebble cluster + clover
    drawTinyPebble(ctx, 9, 19, true);
    drawTinyPebble(ctx, 14, 21, false);
    drawCloverCluster(ctx, 21, 8);
  } else if (variantIdx === 2) {
    // Delicate windblown sakura petals resting on grass
    ctx.fillStyle = '#f4a3b5';
    ctx.fillRect(8, 12, 2, 1);
    ctx.fillRect(21, 21, 2, 1);
    ctx.fillStyle = '#fde2e8';
    ctx.fillRect(8, 12, 1, 1);
    ctx.fillRect(15, 7, 1, 1);
    ctx.fillRect(22, 21, 1, 1);
    drawCloverCluster(ctx, 11, 24);
  } else {
    // Tiny sprouting buttercup bud + clover patch
    drawCloverCluster(ctx, 6, 7);
    drawCloverCluster(ctx, 23, 17);
    ctx.fillStyle = '#3d6f32';
    ctx.fillRect(16, 15, 2, 2);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(16, 14, 2, 1);
    drawTinyPebble(ctx, 19, 26, false);
  }

  return c;
}

function bakeFlowerGrassTile(seed: number, variantIdx: number): HTMLCanvasElement {
  const c = makeOffscreen();
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  paintMeadowTurfBase(ctx, seed);

  // Lush leafy turf tufts underneath blossoms
  for (let i = 0; i < 3; i++) {
    const gx = 3 + Math.floor(hash2(i, 3, seed) * 24);
    const gy = 4 + Math.floor(hash2(i, 7, seed) * 23);
    drawGrassTuft(ctx, gx, gy, i % 2 === 0);
  }
  drawCloverCluster(ctx, 5 + variantIdx * 4, 24 - variantIdx * 2);

  // Curated floral palettes: rose, buttercup, lavender, daisy, forget-me-not
  const palettes: Array<[string, string, string]> = [
    ['#e11d48', '#fda4af', '#fef08a'], // Wild Rose
    ['#eab308', '#fef08a', '#b45309'], // Buttercup Gold
    ['#7c3aed', '#ddd6fe', '#fef08a'], // Meadow Lavender
    ['#cbd5e1', '#ffffff', '#f59e0b'], // Sunlit Daisy
    ['#3b82f6', '#bae6fd', '#fde047'], // Forget-me-not
  ];

  // Organic floral cluster positions per variant so blossoms feel naturally scattered
  const layouts: Array<Array<[number, number, number]>> = [
    [
      [7, 8, 0],
      [13, 12, 1],
      [23, 9, 3],
      [18, 22, 0],
      [9, 25, 1],
    ],
    [
      [9, 7, 2],
      [21, 10, 3],
      [14, 17, 2],
      [25, 22, 4],
      [7, 23, 3],
    ],
    [
      [6, 11, 0],
      [15, 7, 1],
      [24, 13, 2],
      [11, 22, 3],
      [22, 25, 0],
    ],
    [
      [8, 9, 1],
      [19, 8, 4],
      [12, 18, 1],
      [25, 19, 3],
      [16, 26, 4],
    ],
  ];

  const blooms = layouts[variantIdx % layouts.length];
  for (const [fx, fy, pIdx] of blooms) {
    const [dark, light, core] = palettes[pIdx];
    drawWildflower(ctx, fx, fy, dark, light, core);
  }

  // Scattered drifting pink & cream petals on the turf
  ctx.fillStyle = '#fbcfe8';
  ctx.fillRect(4 + variantIdx * 5, 15, 1, 1);
  ctx.fillStyle = '#fef9c3';
  ctx.fillRect(26 - variantIdx * 3, 6, 1, 1);

  return c;
}

/** Draws a single beveled organic river-cobblestone with chamfered 1px corners */
function drawBeveledCobble(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  hi: string,
  shadow: string
) {
  // Main stone body with rounded pixel corners (chamfered 1px)
  ctx.fillStyle = fill;
  ctx.fillRect(x + 1, y, Math.max(1, w - 2), h);
  ctx.fillRect(x, y + 1, w, Math.max(1, h - 2));

  // Sunlit top-left beveled highlight
  ctx.fillStyle = hi;
  ctx.fillRect(x + 1, y, Math.max(1, w - 2), 1);
  ctx.fillRect(x, y + 1, 1, Math.max(1, h - 3));

  // Crisp warm-umber bottom & right bevel shadow
  ctx.fillStyle = shadow;
  ctx.fillRect(x + 1, y + h - 1, Math.max(1, w - 2), 1);
  ctx.fillRect(x + w - 1, y + 1, 1, Math.max(1, h - 2));
}

function bakeCobbleTile(seed: number, variantIdx: number): HTMLCanvasElement {
  const c = makeOffscreen();
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  // Warm Eastward × Stardew sand-ochre mortar bed
  ctx.fillStyle = '#7e6b58';
  ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
  // Subtle mortar texture flecks
  for (let i = 0; i < 16; i++) {
    const mx = Math.floor(hash2(i, 1, seed) * TILE_SIZE);
    const my = Math.floor(hash2(i, 2, seed) * TILE_SIZE);
    ctx.fillStyle = i % 2 === 0 ? '#6d5b4a' : '#8d7a66';
    ctx.fillRect(mx, my, 2, 1);
  }

  // Varied organic stone bond layouts across variants to break any repeating grid feel
  const layouts: Array<Array<{ x: number; y: number; w: number; h: number }>> = [
    [
      { x: 1, y: 1, w: 13, h: 9 },
      { x: 15, y: 1, w: 16, h: 9 },
      { x: 0, y: 11, w: 8, h: 9 },
      { x: 9, y: 11, w: 13, h: 9 },
      { x: 23, y: 11, w: 9, h: 9 },
      { x: 1, y: 21, w: 15, h: 10 },
      { x: 17, y: 21, w: 14, h: 10 },
    ],
    [
      { x: 1, y: 1, w: 10, h: 9 },
      { x: 12, y: 1, w: 11, h: 9 },
      { x: 24, y: 1, w: 7, h: 9 },
      { x: 1, y: 11, w: 15, h: 10 },
      { x: 17, y: 11, w: 14, h: 10 },
      { x: 0, y: 22, w: 9, h: 9 },
      { x: 10, y: 22, w: 13, h: 9 },
      { x: 24, y: 22, w: 8, h: 9 },
    ],
    [
      { x: 1, y: 1, w: 16, h: 9 },
      { x: 18, y: 1, w: 13, h: 9 },
      { x: 1, y: 11, w: 9, h: 9 },
      { x: 11, y: 11, w: 10, h: 9 },
      { x: 22, y: 11, w: 9, h: 9 },
      { x: 1, y: 21, w: 12, h: 10 },
      { x: 14, y: 21, w: 17, h: 10 },
    ],
    [
      { x: 0, y: 1, w: 9, h: 9 },
      { x: 10, y: 1, w: 12, h: 9 },
      { x: 23, y: 1, w: 9, h: 9 },
      { x: 1, y: 11, w: 14, h: 9 },
      { x: 16, y: 11, w: 15, h: 9 },
      { x: 1, y: 21, w: 11, h: 10 },
      { x: 13, y: 21, w: 9, h: 10 },
      { x: 23, y: 21, w: 8, h: 10 },
    ],
  ];

  const tones: Array<[string, string, string]> = [
    ['#d5c3aa', '#ebe0cf', '#9c8870'],
    ['#cbb69b', '#e2d3bd', '#927e67'],
    ['#decbb4', '#f2e8d9', '#a6937c'],
    ['#c2ac90', '#d9c8b0', '#8a7660'],
    ['#d1b79c', '#e8d4bc', '#987e66'], // Subtle warm terracotta-limestone accent
  ];

  const stones = layouts[variantIdx % layouts.length];
  stones.forEach((s, idx) => {
    const toneIdx = variantIdx === 2 && idx === 3 ? 4 : Math.floor(hash2(idx, 3, seed) * 4);
    const [fill, hi, sh] = tones[toneIdx];
    drawBeveledCobble(ctx, s.x, s.y, s.w, s.h, fill, hi, sh);

    // Subtle hand-worn grit speckles on top of stone
    if (hash2(idx, 19, seed) > 0.45) {
      ctx.fillStyle = sh;
      ctx.fillRect(s.x + 3, s.y + 3, 2, 1);
      ctx.fillStyle = hi;
      ctx.fillRect(s.x + Math.max(2, s.w - 4), s.y + 2, 1, 1);
    }
  });

  // Organic mossy seams, pebble clusters & tiny clover blades across variants
  if (variantIdx === 1) {
    // Emerald moss tucked into horizontal mortar joints
    ctx.fillStyle = '#4c7e3b';
    ctx.fillRect(10, 10, 5, 2);
    ctx.fillRect(20, 21, 4, 2);
    ctx.fillStyle = '#75b052';
    ctx.fillRect(11, 10, 3, 1);
    ctx.fillRect(21, 21, 2, 1);
  } else if (variantIdx === 2) {
    // Tiny nested pebbles in mortar corners
    ctx.fillStyle = '#9c8a75';
    ctx.fillRect(17, 9, 2, 2);
    ctx.fillRect(10, 20, 3, 2);
    ctx.fillStyle = '#e6dac8';
    ctx.fillRect(17, 9, 1, 1);
    ctx.fillRect(10, 20, 2, 1);
  } else if (variantIdx === 3) {
    // Tiny stray meadow sprout & subtle weathered hairline crack
    ctx.fillStyle = '#53893e';
    ctx.fillRect(14, 19, 2, 2);
    ctx.fillStyle = '#85bf58';
    ctx.fillRect(14, 18, 1, 1);
    ctx.fillStyle = '#8c7863';
    ctx.fillRect(5, 14, 3, 1);
    ctx.fillRect(7, 15, 2, 1);
  }

  return c;
}

function bakePlazaStoneTile(seed: number, variantIdx: number): HTMLCanvasElement {
  const c = makeOffscreen();
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  // Warm recessed limestone mortar harmonized with bldg_fountain.png
  ctx.fillStyle = '#9b8c79';
  ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);

  // Interlocking European ashlar flagstone geometry (avoids sterile 2x2 gray squares!)
  const layouts: Array<Array<{ x: number; y: number; w: number; h: number }>> = [
    [
      { x: 1, y: 1, w: 18, h: 14 },
      { x: 20, y: 1, w: 11, h: 14 },
      { x: 1, y: 16, w: 11, h: 15 },
      { x: 13, y: 16, w: 18, h: 15 },
    ],
    [
      { x: 1, y: 1, w: 14, h: 14 },
      { x: 16, y: 1, w: 15, h: 14 },
      { x: 1, y: 16, w: 14, h: 15 },
      { x: 16, y: 16, w: 15, h: 15 },
    ],
    [
      { x: 1, y: 1, w: 12, h: 18 },
      { x: 14, y: 1, w: 17, h: 11 },
      { x: 14, y: 13, w: 17, h: 18 },
      { x: 1, y: 20, w: 12, h: 11 },
    ],
    [
      { x: 1, y: 1, w: 30, h: 10 },
      { x: 1, y: 12, w: 15, h: 19 },
      { x: 17, y: 12, w: 14, h: 19 },
    ],
  ];

  const shades = ['#e7dcc9', '#dfd1bc', '#ede4d5', '#d5c5ae'];
  const slabs = layouts[variantIdx % layouts.length];
  slabs.forEach((s, idx) => {
    const base = shades[Math.floor(hash2(idx, 9, seed) * shades.length)];
    ctx.fillStyle = base;
    ctx.fillRect(s.x, s.y, s.w, s.h);
    // Warm ivory top-left bevel highlight
    ctx.fillStyle = '#f6efe3';
    ctx.fillRect(s.x, s.y, s.w - 1, 1);
    ctx.fillRect(s.x, s.y, 1, s.h - 1);
    // Carved warm-taupe bottom-right shadow
    ctx.fillStyle = '#b9aa96';
    ctx.fillRect(s.x, s.y + s.h - 1, s.w, 1);
    ctx.fillRect(s.x + s.w - 1, s.y, 1, s.h);
    // Subtle limestone grain speckle
    if (hash2(idx, 23, seed) > 0.35) {
      ctx.fillStyle = '#cabba5';
      ctx.fillRect(s.x + 3, s.y + 4, 2, 1);
      ctx.fillRect(s.x + Math.max(2, s.w - 5), s.y + Math.max(2, s.h - 4), 2, 1);
    }
  });

  // Inlaid golden-slate compass diamond medallion at center seam on Variant 1!
  if (variantIdx === 1) {
    ctx.fillStyle = '#756a5d';
    ctx.fillRect(14, 14, 3, 3);
    ctx.fillStyle = '#d4b06a';
    ctx.fillRect(15, 14, 1, 3);
    ctx.fillRect(14, 15, 3, 1);
    ctx.fillStyle = '#f3dca2';
    ctx.fillRect(15, 15, 1, 1);
  } else if (variantIdx === 2) {
    // Subtle sunlit moss accent in corner mortar
    ctx.fillStyle = '#609349';
    ctx.fillRect(12, 18, 3, 2);
    ctx.fillStyle = '#85be5c';
    ctx.fillRect(13, 18, 1, 1);
  } else if (variantIdx === 3) {
    // Delicate antique-gold accent fleck along horizontal ashlar seam
    ctx.fillStyle = '#c8a666';
    ctx.fillRect(15, 11, 3, 1);
    ctx.fillStyle = '#a89986';
    ctx.fillRect(6, 5, 4, 1);
  }

  return c;
}

function bakeWaterFrame(frame: number): HTMLCanvasElement {
  const c = makeOffscreen();
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  // Layered deep teal -> cerulean -> sparkling turquoise canal depth gradient
  const bandColors = [
    '#175f7d',
    '#1a6a8a',
    '#1e779a',
    '#2385a9',
    '#2992b5',
    '#2588ac',
    '#1f799b',
    '#196787',
  ];
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = bandColors[i];
    ctx.fillRect(0, i * 4, TILE_SIZE, 4);
  }

  // Smooth 4-frame modulo-32 flowing water phase (8px drift per frame)
  const shift = (frame * 8) % TILE_SIZE;
  const drawWrapped = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    const wx = ((x % TILE_SIZE) + TILE_SIZE) % TILE_SIZE;
    ctx.fillRect(wx, y, Math.min(w, TILE_SIZE - wx), h);
    if (wx + w > TILE_SIZE) {
      ctx.fillRect(0, y, wx + w - TILE_SIZE, h);
    }
  };

  // Undulating mid-current ribbons
  drawWrapped(2 + shift, 5, 12, 2, '#2d9cc0');
  drawWrapped(18 + shift, 13, 14, 2, '#34a7ca');
  drawWrapped(8 + shift, 22, 13, 2, '#2c99bd');

  // Deep teal ripple troughs for dimensional depth
  drawWrapped(10 + shift, 9, 8, 1, '#134e69');
  drawWrapped(24 + shift, 18, 9, 1, '#145572');
  drawWrapped(4 + shift, 27, 7, 1, '#124b65');

  // Diagonal sunlight glints & sparkling surface crests
  drawWrapped(4 + shift, 6, 7, 1, '#67cfe3');
  drawWrapped(6 + shift, 5, 3, 1, '#ccf3ff');
  drawWrapped(20 + shift, 14, 8, 1, '#6fd4e7');
  drawWrapped(22 + shift, 13, 4, 1, '#e0f8ff');
  drawWrapped(10 + shift, 23, 6, 1, '#5bc5dc');
  drawWrapped(12 + shift, 22, 2, 1, '#bae6fd');

  // Twinkling diagonal sunlight flecks that alternate cleanly across the 4 frames
  const glintA = frame === 0 || frame === 2;
  drawWrapped((glintA ? 14 : 28) + shift, 3, 2, 1, '#e0f7ff');
  drawWrapped((glintA ? 26 : 12) + shift, 19, 2, 1, '#ffffff');
  drawWrapped((glintA ? 3 : 19) + shift, 28, 3, 1, '#9be4f5');

  return c;
}

function bakeWoodBridgeTile(seed: number): HTMLCanvasElement {
  const c = makeOffscreen();
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  // Deep espresso plank seams
  ctx.fillStyle = '#3f2416';
  ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);

  // Warm red-cedar timber planks with sunlit bevels, wood grain & iron rivets
  const plankColors = ['#a6623a', '#965632', '#b26d42', '#8c4e2c'];
  for (let idx = 0; idx < 4; idx++) {
    const x = idx * 8;
    const base = plankColors[(idx + seed) % plankColors.length];
    ctx.fillStyle = base;
    ctx.fillRect(x + 1, 0, 6, TILE_SIZE);

    // Sunlit left bevel edge
    ctx.fillStyle = '#cf8c5c';
    ctx.fillRect(x + 1, 0, 1, TILE_SIZE);
    // Shaded right edge
    ctx.fillStyle = '#733e22';
    ctx.fillRect(x + 6, 0, 1, TILE_SIZE);

    // Subtle organic wood grain streaks
    ctx.fillStyle = '#804727';
    const gy = 6 + ((idx * 7 + seed * 3) % 16);
    ctx.fillRect(x + 3, gy, 1, 7);
    ctx.fillRect(x + 5, (gy + 11) % 24, 1, 5);

    // Wrought-iron rivet plates at top & bottom of each cedar plank
    for (const ry of [3, TILE_SIZE - 5]) {
      ctx.fillStyle = '#242c38';
      ctx.fillRect(x + 3, ry, 2, 2);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(x + 3, ry, 1, 1);
    }
  }
  return c;
}

function bakeWoodDockTile(seed: number): HTMLCanvasElement {
  const c = makeOffscreen();
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  ctx.fillStyle = '#402617';
  ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
  const plankTones = ['#94643f', '#875937', '#a17048', '#7d5232'];
  for (let idx = 0; idx < 4; idx++) {
    const y = idx * 8;
    ctx.fillStyle = plankTones[(idx + seed) % plankTones.length];
    ctx.fillRect(0, y + 1, TILE_SIZE, 6);
    // Sunlit top bevel
    ctx.fillStyle = '#be8c60';
    ctx.fillRect(0, y + 1, TILE_SIZE, 1);
    // Shaded lower edge
    ctx.fillStyle = '#684228';
    ctx.fillRect(0, y + 6, TILE_SIZE, 1);
    // Wood grain + iron nail studs
    ctx.fillStyle = '#272f3b';
    ctx.fillRect(3, y + 3, 2, 2);
    ctx.fillRect(TILE_SIZE - 5, y + 3, 2, 2);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(3, y + 3, 1, 1);
  }
  return c;
}

function bakeSandTile(seed: number): HTMLCanvasElement {
  const c = makeOffscreen();
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  ctx.fillStyle = '#e7d1a4';
  ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
  for (let y = 0; y < TILE_SIZE; y += 2) {
    for (let x = 0; x < TILE_SIZE; x += 2) {
      const h = hash2(x, y, seed);
      if (h < 0.16) {
        ctx.fillStyle = '#d4ba88';
        ctx.fillRect(x, y, 2, 2);
      } else if (h > 0.86) {
        ctx.fillStyle = '#f5e6c5';
        ctx.fillRect(x, y, 2, 2);
      }
    }
  }
  // Tiny beach pebbles
  drawTinyPebble(ctx, 7 + (seed % 5) * 2, 11, false);
  drawTinyPebble(ctx, 20, 22, false);
  return c;
}

function bakeHedgeTile(seed: number): HTMLCanvasElement {
  const c = makeOffscreen();
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  // Deep forest umber-green hedge base matching prop_park_tree.png
  ctx.fillStyle = '#1b3821';
  ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);

  // Shaded lower bush volume
  ctx.fillStyle = '#27512d';
  ctx.fillRect(1, 2, TILE_SIZE - 2, TILE_SIZE - 6);

  // Mid leafy rounded foliage mounds
  ctx.fillStyle = '#3b7339';
  ctx.fillRect(2, 2, TILE_SIZE - 4, 20);
  ctx.fillRect(0, 5, TILE_SIZE, 14);

  // Sunlit rounded leaf clusters (Stardew sculpted hedge top!)
  ctx.fillStyle = '#5c9844';
  ctx.fillRect(3, 3, 11, 9);
  ctx.fillRect(16, 2, 13, 10);
  ctx.fillRect(8, 11, 16, 7);

  // Warm sun-dappled crown highlights
  ctx.fillStyle = '#85be55';
  ctx.fillRect(5, 3, 6, 4);
  ctx.fillRect(18, 3, 8, 4);
  ctx.fillRect(12, 11, 7, 3);
  ctx.fillStyle = '#a7d668';
  ctx.fillRect(6, 3, 3, 2);
  ctx.fillRect(20, 3, 4, 2);

  // Dappled blossom buds on manicured hedge
  if (seed % 3 === 0) {
    ctx.fillStyle = '#fda4af';
    ctx.fillRect(8, 9, 2, 2);
    ctx.fillRect(22, 14, 2, 2);
    ctx.fillStyle = '#fff1f2';
    ctx.fillRect(8, 9, 1, 1);
  } else if (seed % 3 === 1) {
    ctx.fillStyle = '#fde047';
    ctx.fillRect(14, 8, 2, 2);
    ctx.fillStyle = '#fffbeb';
    ctx.fillRect(24, 11, 2, 2);
  }

  // Ground dark shadow bevel
  ctx.fillStyle = '#142a19';
  ctx.fillRect(0, TILE_SIZE - 4, TILE_SIZE, 4);
  return c;
}

let cachedAtlas: BakedTileset | null = null;

export function getBakedTileset(): BakedTileset | null {
  if (typeof document === 'undefined') return null;
  if (cachedAtlas) return cachedAtlas;

  const waterFrames = [bakeWaterFrame(0), bakeWaterFrame(1), bakeWaterFrame(2), bakeWaterFrame(3)];

  cachedAtlas = {
    variants: {
      grass: [bakeGrassTile(1, 0), bakeGrassTile(2, 1), bakeGrassTile(3, 2), bakeGrassTile(4, 3)],
      flower_grass: [
        bakeFlowerGrassTile(11, 0),
        bakeFlowerGrassTile(12, 1),
        bakeFlowerGrassTile(13, 2),
        bakeFlowerGrassTile(14, 3),
      ],
      cobble: [
        bakeCobbleTile(21, 0),
        bakeCobbleTile(22, 1),
        bakeCobbleTile(23, 2),
        bakeCobbleTile(24, 3),
      ],
      plaza_stone: [
        bakePlazaStoneTile(31, 0),
        bakePlazaStoneTile(32, 1),
        bakePlazaStoneTile(33, 2),
        bakePlazaStoneTile(34, 3),
      ],
      canal_water: [waterFrames[0]],
      wood_bridge: [bakeWoodBridgeTile(41), bakeWoodBridgeTile(42)],
      wood_dock: [bakeWoodDockTile(51), bakeWoodDockTile(52)],
      sand: [bakeSandTile(61), bakeSandTile(62)],
      hedge: [bakeHedgeTile(71), bakeHedgeTile(72), bakeHedgeTile(73)],
    },
    waterFrames,
  };
  return cachedAtlas;
}
