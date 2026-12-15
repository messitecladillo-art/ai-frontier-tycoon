import { OFFICE_MEMENTOS } from '@/engine/game/storyData';
import {
  EAST_COMPANIES,
  FRONTIER_COMPANIES,
  WEST_COMPANIES,
  type CompanySceneDef,
} from '@/engine/game/worldData';
import type { CharacterSpriteId, GameState } from '@/engine/game/types';

export const RPG_W = 640;
export const RPG_H = 360;

export type TimePeriod = 'morning' | 'day' | 'sunset' | 'night';

export function getTimePeriod(minutes: number): TimePeriod {
  if (minutes < 690) return 'morning'; // 08:00 - 11:30
  if (minutes < 1020) return 'day'; // 11:30 - 17:00
  if (minutes < 1170) return 'sunset'; // 17:00 - 19:30
  return 'night'; // 19:30 - 24:00
}

export function formatGameClock(minutes: number): string {
  const clamped = Math.max(0, Math.min(1439, Math.floor(minutes)));
  const hh = Math.floor(clamped / 60);
  const mm = Math.floor((clamped % 60) / 5) * 5;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function getSkyPalette(
  period: TimePeriod,
  district: 'west' | 'east' | 'frontier'
): [string, string, string, string] {
  if (period === 'morning') {
    return district === 'east'
      ? ['#263a6b', '#4d6596', '#9b7b9e', '#f2b880']
      : ['#1f3a6e', '#3c68a3', '#7ea4c7', '#f7cf92'];
  }
  if (period === 'day') {
    return district === 'frontier'
      ? ['#1c4d7a', '#2f72a8', '#5fa2cf', '#a8d5ee']
      : ['#215596', '#377bc4', '#69a7e0', '#b2d8f5'];
  }
  if (period === 'sunset') {
    // Classic To the Moon / Stardew golden-violet dusk
    return ['#241942', '#5b2b5e', '#b84b62', '#f59c5b'];
  }
  // Starry indigo night
  return district === 'east'
    ? ['#090a1c', '#121330', '#1d1c45', '#2a2252']
    : ['#070b1a', '#0d1530', '#162247', '#212e59'];
}

export function drawPixelSprite(
  ctx: CanvasRenderingContext2D,
  sprites: Partial<Record<CharacterSpriteId, HTMLImageElement>>,
  id: CharacterSpriteId,
  centerX: number,
  footY: number,
  row: 0 | 1,
  frame: number,
  fallbackColor: string,
  highlight = false
) {
  const img = sprites[id];
  const drawX = Math.round(centerX - 32);
  const drawY = Math.round(footY - 58);

  // Soft oval pixel shadow grounded under shoes
  ctx.fillStyle = 'rgba(5, 8, 18, 0.48)';
  ctx.fillRect(Math.round(centerX - 13), Math.round(footY - 3), 26, 5);
  ctx.fillRect(Math.round(centerX - 10), Math.round(footY - 4), 20, 7);

  if (highlight) {
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(Math.round(centerX - 16), Math.round(footY - 6), 32, 10);
  }

  if (img && img.complete && img.naturalWidth >= 256) {
    ctx.drawImage(img, frame * 64, row * 64, 64, 64, drawX, drawY, 64, 64);
  } else {
    ctx.fillStyle = '#000000';
    ctx.fillRect(Math.round(centerX - 11), Math.round(footY - 40), 22, 38);
    ctx.fillStyle = fallbackColor;
    ctx.fillRect(Math.round(centerX - 9), Math.round(footY - 38), 18, 34);
  }
}

export function drawSpeechBubble(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topY: number,
  text: string,
  borderColor: string
) {
  ctx.font = 'bold 10px "Noto Sans SC", monospace';
  const padX = 7;
  const textW = ctx.measureText(text).width;
  const boxW = Math.ceil(textW + padX * 2);
  const boxH = 19;
  const bx = Math.max(8, Math.min(RPG_W - boxW - 8, Math.round(cx - boxW / 2)));
  const by = Math.max(8, Math.round(topY));

  ctx.fillStyle = 'rgba(11, 15, 31, 0.94)';
  ctx.fillRect(bx, by, boxW, boxH);
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 2;
  ctx.strokeRect(bx + 1, by + 1, boxW - 2, boxH - 2);

  const tipX = Math.max(bx + 6, Math.min(bx + boxW - 6, Math.round(cx)));
  ctx.fillStyle = borderColor;
  ctx.fillRect(tipX - 2, by + boxH, 4, 3);

  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, bx + padX, by + boxH / 2 + 0.5);
}

function drawPixelTree(ctx: CanvasRenderingContext2D, x: number, y: number, now: number, period: TimePeriod) {
  const sway = Math.round(Math.sin(now / 700 + x * 0.1) * 1.2);
  // Shadow
  ctx.fillStyle = 'rgba(6, 10, 20, 0.35)';
  ctx.fillRect(x - 14, y - 3, 28, 6);
  // Trunk
  ctx.fillStyle = '#5c3a21';
  ctx.fillRect(x - 4, y - 22, 8, 22);
  ctx.fillStyle = '#3d2514';
  ctx.fillRect(x + 1, y - 22, 3, 22);
  // Layered leafy pixel crown
  const darkLeaf = period === 'sunset' ? '#2c4a3e' : period === 'night' ? '#132a2c' : '#1b5e3a';
  const midLeaf = period === 'sunset' ? '#497848' : period === 'night' ? '#1e423e' : '#2d8a4e';
  const hiLeaf = period === 'sunset' ? '#95b856' : period === 'night' ? '#2e5c52' : '#58b86a';

  ctx.fillStyle = darkLeaf;
  ctx.fillRect(x - 18 + sway, y - 44, 36, 22);
  ctx.fillRect(x - 14 + sway, y - 52, 28, 12);
  ctx.fillStyle = midLeaf;
  ctx.fillRect(x - 15 + sway, y - 46, 30, 16);
  ctx.fillRect(x - 10 + sway, y - 54, 20, 10);
  ctx.fillStyle = hiLeaf;
  ctx.fillRect(x - 10 + sway, y - 52, 12, 6);
  ctx.fillRect(x + 2 + sway, y - 44, 9, 5);
}

function drawStreetLamp(ctx: CanvasRenderingContext2D, x: number, y: number, isLit: boolean) {
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(x - 2, y - 54, 4, 54);
  ctx.fillRect(x - 6, y - 4, 12, 4);
  ctx.fillRect(x - 7, y - 56, 14, 4);
  ctx.fillStyle = isLit ? '#fef08a' : '#64748b';
  ctx.fillRect(x - 4, y - 52, 8, 6);

  if (isLit) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const grad = ctx.createRadialGradient(x, y - 44, 4, x, y - 18, 56);
    grad.addColorStop(0, 'rgba(253, 224, 71, 0.34)');
    grad.addColorStop(0.55, 'rgba(251, 146, 60, 0.14)');
    grad.addColorStop(1, 'rgba(251, 146, 60, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y - 24, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function drawHomeStudioBase(
  ctx: CanvasRenderingContext2D,
  gs: GameState,
  now: number,
  nearZoneId: string | null
) {
  const period = getTimePeriod(gs.timeOfDayMinutes);
  const stage = gs.market?.ownModel?.launched
    ? 4
    : gs.cashRmb >= 120000 || gs.completedLabs.lab5
    ? 3
    : gs.cashRmb >= 20000 || gs.stack.ownedGpuIds.length > 0
    ? 2
    : 1;

  // Back wall (warm cozy timber / modern slate depending on evolution stage)
  const wallBg = stage === 1 ? '#292238' : stage === 2 ? '#1e2740' : stage === 3 ? '#152038' : '#1b1d33';
  const wallTrim = stage === 4 ? '#d97706' : stage >= 2 ? '#38bdf8' : '#7c628c';
  ctx.fillStyle = '#090c18';
  ctx.fillRect(0, 0, RPG_W, RPG_H);

  // Room outer frame & warm walls
  ctx.fillStyle = wallBg;
  ctx.fillRect(28, 30, RPG_W - 56, 152);
  // Subtle wallpaper paneling
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let x = 36; x < RPG_W - 44; x += 28) {
    ctx.fillRect(x, 38, 22, 134);
  }
  // Baseboard molding
  ctx.fillStyle = '#3b2b22';
  ctx.fillRect(28, 174, RPG_W - 56, 10);
  ctx.fillStyle = '#574031';
  ctx.fillRect(28, 172, RPG_W - 56, 3);

  // Warm Stardew wood plank floor (y = 184 .. 340)
  for (let py = 184; py < 340; py += 12) {
    const rowIdx = Math.floor((py - 184) / 12);
    ctx.fillStyle = rowIdx % 2 === 0 ? '#5b3f2b' : '#523725';
    ctx.fillRect(28, py, RPG_W - 56, 12);
    ctx.fillStyle = '#3e291b';
    ctx.fillRect(28, py + 11, RPG_W - 56, 1);
    const offset = (rowIdx % 3) * 24;
    for (let px = 40 + offset; px < RPG_W - 36; px += 64) {
      ctx.fillRect(px, py, 1, 11);
    }
  }

  // Cozy woven center rug (upgrades visually with studio stage!)
  const rugMain = stage === 4 ? '#7c2d12' : stage === 3 ? '#1e3a5f' : stage === 2 ? '#1f4959' : '#6b3346';
  const rugBorder = stage === 4 ? '#fbbf24' : stage >= 2 ? '#38bdf8' : '#d99b66';
  ctx.fillStyle = rugMain;
  ctx.fillRect(198, 232, 244, 72);
  ctx.strokeStyle = rugBorder;
  ctx.lineWidth = 3;
  ctx.strokeRect(202, 236, 236, 64);
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 1;
  ctx.strokeRect(210, 244, 220, 48);

  // Room outer border walls
  ctx.strokeStyle = wallTrim;
  ctx.lineWidth = 3;
  ctx.strokeRect(28, 30, RPG_W - 56, 310);

  // ---- Large Live Sky Window (x=54..152, y=54..130) ----
  const sky = getSkyPalette(period, 'west');
  sky.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.fillRect(58, 58 + i * 17, 92, 18);
  });
  // Sun / Moon & Stars inside window
  if (period === 'night') {
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(126, 68, 10, 10);
    ctx.fillStyle = sky[0];
    ctx.fillRect(130, 68, 6, 8);
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 8; i++) {
      if (Math.floor(now / 500 + i) % 2 === 0) {
        ctx.fillRect(64 + i * 10, 64 + ((i * 13) % 24), 2, 2);
      }
    }
  } else if (period === 'sunset') {
    ctx.fillStyle = '#fde047';
    ctx.fillRect(96, 98, 16, 16);
  } else {
    ctx.fillStyle = '#fffbeb';
    ctx.fillRect(72 + Math.floor((now / 120) % 50), 70, 20, 6);
  }
  // Rain streaks on window if rainy week (e.g. week 1 prologue mood or safety scandal)
  if (gs.week % 3 === 1) {
    ctx.fillStyle = 'rgba(148, 210, 255, 0.45)';
    for (let i = 0; i < 10; i++) {
      const rx = 62 + ((i * 11 + Math.floor(now / 60)) % 84);
      const ry = 60 + ((i * 17 + Math.floor(now / 35)) % 60);
      ctx.fillRect(rx, ry, 1, 6);
    }
  }
  // Wooden window frame & mullions
  ctx.strokeStyle = '#785032';
  ctx.lineWidth = 4;
  ctx.strokeRect(56, 56, 96, 72);
  ctx.fillStyle = '#785032';
  ctx.fillRect(102, 56, 4, 72);
  ctx.fillRect(56, 90, 96, 4);

  // Slanted atmospheric light beam onto wood floor!
  ctx.save();
  ctx.fillStyle =
    period === 'morning'
      ? 'rgba(253, 224, 71, 0.14)'
      : period === 'sunset'
      ? 'rgba(251, 146, 60, 0.16)'
      : period === 'night'
      ? 'rgba(125, 211, 252, 0.09)'
      : 'rgba(255, 255, 255, 0.09)';
  ctx.beginPath();
  ctx.moveTo(58, 128);
  ctx.lineTo(150, 128);
  ctx.lineTo(192, 232);
  ctx.lineTo(78, 232);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // ---- Studio Stage Plaque ----
  const stageName =
    stage === 1
      ? 'LV.1 城中村雨夜小窝'
      : stage === 2
      ? 'LV.2 极客算力车库'
      : stage === 3
      ? 'LV.3 霓虹智算总部'
      : `LV.4 全球第 15 巨头总部 · Arena #${gs.market?.ownModel?.arenaRank ?? 1}`;
  ctx.fillStyle = '#0c1022';
  ctx.fillRect(204, 42, 232, 22);
  ctx.strokeStyle = stage >= 3 ? '#fbbf24' : '#38bdf8';
  ctx.lineWidth = 2;
  ctx.strokeRect(204, 42, 232, 22);
  ctx.fillStyle = stage >= 3 ? '#fde68a' : '#7dd3fc';
  ctx.font = 'bold 10px "Noto Sans SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(stageName, 320, 53);

  // ---- Physical Trophy Shelf Displaying All 14 Unlocked Memory Mementos! (x=200..440, y=94..148) ----
  const nearShelf = nearZoneId === 'mementos';
  ctx.fillStyle = '#3e271a';
  ctx.fillRect(196, 92, 248, 56);
  ctx.strokeStyle = nearShelf ? '#ffffff' : '#855838';
  ctx.lineWidth = 2;
  ctx.strokeRect(196, 92, 248, 56);
  ctx.fillStyle = '#5c3c26';
  ctx.fillRect(200, 118, 240, 4);
  ctx.fillRect(200, 144, 240, 4);

  const allMementos = Object.values(OFFICE_MEMENTOS);
  allMementos.forEach((m) => {
    const unlocked = gs.unlockedMementos.includes(m.companyId);
    const row = m.shelfSlot < 7 ? 0 : 1;
    const col = m.shelfSlot % 7;
    const mx = 210 + col * 32;
    const my = row === 0 ? 100 : 126;
    if (unlocked) {
      ctx.fillStyle = m.color;
      ctx.fillRect(mx, my + 2, 16, 14);
      ctx.strokeStyle = '#090d1a';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(mx, my + 2, 16, 14);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(mx + 3, my + 4, 4, 4);
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(mx + 2, my + 5, 12, 10);
    }
  });
  ctx.fillStyle = nearShelf ? '#fef08a' : '#cbd5e1';
  ctx.font = 'bold 9px "Noto Sans SC", sans-serif';
  ctx.fillText(`记忆信物陈列架 (${gs.unlockedMementos.length}/14)`, 320, 84);

  // ---- Interactive Cozy Bed (x=54..122, y=188..244) ----
  const nearBed = nearZoneId === 'bed';
  ctx.fillStyle = '#5c3a21';
  ctx.fillRect(54, 186, 62, 54);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(58, 192, 24, 16); // pillow
  ctx.fillStyle = nearBed ? '#38bdf8' : '#2563eb';
  ctx.fillRect(58, 208, 54, 28); // quilt
  ctx.fillStyle = '#60a5fa';
  ctx.fillRect(58, 208, 54, 6); // quilt fold
  ctx.strokeStyle = nearBed ? '#ffffff' : '#1e293b';
  ctx.lineWidth = 2;
  ctx.strokeRect(54, 186, 62, 54);
  ctx.fillStyle = '#bae6fd';
  ctx.fillText('🛏 睡觉结算下一周', 85, 178);

  // ---- Waterable Monstera Plant (x=152..182, y=184..216) ----
  const nearPlant = nearZoneId === 'plant';
  ctx.fillStyle = '#b45309';
  ctx.fillRect(156, 202, 20, 14);
  ctx.fillStyle = gs.wateredPlantToday ? '#22c55e' : '#15803d';
  ctx.fillRect(152, 186, 28, 16);
  ctx.fillRect(158, 178, 16, 10);
  if (gs.wateredPlantToday && Math.floor(now / 350) % 2 === 0) {
    ctx.fillStyle = '#7dd3fc';
    ctx.fillRect(160, 184, 3, 3);
    ctx.fillRect(170, 190, 3, 3);
  }
  if (nearPlant) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(150, 176, 32, 42);
  }

  // ---- Main Developer Workstation Desk (x=236..336, y=184..222) ----
  const nearDesk = nearZoneId === 'desk';
  ctx.fillStyle = '#6b472d';
  ctx.fillRect(236, 196, 100, 26);
  ctx.strokeStyle = nearDesk ? '#ffffff' : '#3d2514';
  ctx.lineWidth = 2;
  ctx.strokeRect(236, 196, 100, 26);
  // Dual Glowing Monitors
  ctx.fillStyle = '#090f20';
  ctx.fillRect(248, 168, 36, 26);
  ctx.fillRect(290, 168, 36, 26);
  ctx.strokeStyle = nearDesk ? '#fef08a' : '#22d3ee';
  ctx.strokeRect(248, 168, 36, 26);
  ctx.strokeRect(290, 168, 36, 26);
  ctx.fillStyle = '#34d399';
  ctx.fillRect(253, 175, 20, 3);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(253, 181, 26, 3);
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(295, 176, 18, 8);
  ctx.fillStyle = '#f9a8d4';
  ctx.fillText('💻 订单/实验工作台', 286, 160);

  // ---- Evolving GPU Server Rack (x=414..470, y=144..222) ----
  const hasGpu = gs.stack.ownedGpuIds.length > 0;
  const nearRack = nearZoneId === 'rack';
  ctx.fillStyle = hasGpu ? '#142336' : '#131726';
  ctx.fillRect(416, 146, 52, 76);
  ctx.strokeStyle = gs.stack.isOom
    ? '#fb7185'
    : nearRack
    ? '#ffffff'
    : hasGpu
    ? '#76b900'
    : '#475569';
  ctx.lineWidth = 2;
  ctx.strokeRect(416, 146, 52, 76);
  for (let r = 0; r < 4; r++) {
    const occupied = r < gs.stack.ownedGpuIds.length;
    const ry = 154 + r * 16;
    ctx.fillStyle = occupied ? '#1f3b26' : '#1b2036';
    ctx.fillRect(422, ry, 40, 11);
    const blink = Math.floor(now / 260 + r) % 2 === 0;
    ctx.fillStyle = gs.stack.isOom
      ? blink
        ? '#fb7185'
        : '#7f1d1d'
      : occupied
      ? blink
        ? '#84cc16'
        : '#22d3ee'
      : '#334155';
    ctx.fillRect(452, ry + 3, 6, 5);
  }
  ctx.fillStyle = hasGpu ? '#bef264' : '#94a3b8';
  ctx.fillText(hasGpu ? `🖥 老黄机柜 (${gs.stack.ownedGpuIds.length}卡)` : '空机位(Lab 3)', 442, 138);

  // ---- Glowing Bloomberg Exchange Wall Terminal (x=504..584, y=146..220) ----
  const nearExchange = nearZoneId === 'exchange';
  ctx.fillStyle = '#091628';
  ctx.fillRect(506, 148, 78, 72);
  ctx.strokeStyle = nearExchange ? '#ffffff' : '#22d3ee';
  ctx.lineWidth = 2;
  ctx.strokeRect(506, 148, 78, 72);
  for (let i = 0; i < 7; i++) {
    const h = 10 + Math.round(((Math.sin(now / 280 + i * 1.15) + 1) / 2) * 30);
    ctx.fillStyle = i % 3 === 1 ? '#fb7185' : '#34d399';
    ctx.fillRect(514 + i * 9, 202 - h, 6, h);
  }
  ctx.fillStyle = '#67e8f9';
  ctx.fillText('📈 全球智算交易所', 545, 138);

  // ---- 3 Subway Welcome Mats Along Bottom Exit Edge (y=322..338) ----
  const drawDoorMat = (cx: number, label: string, color: string, id: string) => {
    const active = nearZoneId === id;
    ctx.fillStyle = active ? color : '#1e293b';
    ctx.fillRect(cx - 46, 322, 92, 18);
    ctx.strokeStyle = active ? '#ffffff' : color;
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - 46, 322, 92, 18);
    ctx.fillStyle = active ? '#090d1a' : '#f8fafc';
    ctx.font = 'bold 10px "Noto Sans SC", sans-serif';
    ctx.fillText(label, cx, 331);
  };
  drawDoorMat(152, '🌆 出门 · 西区硅谷', '#38bdf8', 'exit_west');
  drawDoorMat(320, '🏮 出门 · 东区国产', '#f59e0b', 'exit_east');
  drawDoorMat(488, '🚀 出门 · 先锋超算', '#fb7185', 'exit_frontier');
}

export function drawTownStreet(
  ctx: CanvasRenderingContext2D,
  district: 'west' | 'east' | 'frontier',
  gs: GameState,
  now: number,
  nearZoneId: string | null
) {
  const period = getTimePeriod(gs.timeOfDayMinutes);
  const isLit = period === 'sunset' || period === 'night';
  const companies: CompanySceneDef[] =
    district === 'west'
      ? WEST_COMPANIES
      : district === 'east'
      ? EAST_COMPANIES
      : FRONTIER_COMPANIES;

  // 1. Rich Sky Gradient (0..136)
  const sky = getSkyPalette(period, district);
  sky.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.fillRect(0, i * 34, RPG_W, 35);
  });

  // Sun / Moon & Clouds / Stars
  if (period === 'night') {
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(558, 22, 16, 16);
    ctx.fillStyle = sky[0];
    ctx.fillRect(564, 22, 10, 12);
    ctx.fillStyle = '#e2e8f0';
    for (let i = 0; i < 32; i++) {
      const sx = (i * 53 + (district === 'east' ? 19 : 7)) % RPG_W;
      const sy = (i * 17 + 8) % 86;
      if (Math.floor(now / 520 + i) % 3 !== 0) ctx.fillRect(sx, sy, 2, 2);
    }
  } else if (period === 'sunset') {
    ctx.fillStyle = '#fde047';
    ctx.fillRect(300, 88, 36, 36);
    ctx.fillStyle = 'rgba(253, 224, 71, 0.25)';
    ctx.fillRect(284, 76, 68, 52);
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    for (let i = 0; i < 4; i++) {
      const cx = Math.floor(((now / 85 + i * 175) % (RPG_W + 90)) - 60);
      const cy = 22 + (i % 2) * 24;
      ctx.fillRect(cx, cy, 42, 10);
      ctx.fillRect(cx + 8, cy - 6, 24, 8);
    }
  }

  // 2. Distant Parallax City Skyline
  ctx.fillStyle =
    period === 'night' ? '#0c1226' : period === 'sunset' ? '#3b2042' : '#3a5780';
  for (let x = 0; x < RPG_W; x += 30) {
    const h = 28 + ((x * 17 + (district === 'east' ? 11 : 3)) % 46);
    ctx.fillRect(x, 146 - h, 26, h + 60);
    if (isLit) {
      ctx.fillStyle = 'rgba(254, 240, 138, 0.28)';
      ctx.fillRect(x + 6, 146 - h + 8, 4, 4);
      ctx.fillRect(x + 14, 146 - h + 18, 4, 4);
      ctx.fillStyle = period === 'night' ? '#0c1226' : '#3b2042';
    }
  }

  // 3. Cobblestone Pedestrian Plaza (y = 202..314) & Avenue Road (y = 314..360)
  ctx.fillStyle = period === 'night' ? '#252d44' : '#58627a';
  ctx.fillRect(0, 202, RPG_W, 112);
  // Brick cobblestone grid
  ctx.fillStyle = 'rgba(0,0,0,0.14)';
  for (let ty = 206; ty < 312; ty += 14) {
    ctx.fillRect(0, ty, RPG_W, 1);
    const off = ((ty / 14) % 2) * 14;
    for (let tx = off; tx < RPG_W; tx += 28) {
      ctx.fillRect(tx, ty, 1, 14);
    }
  }
  // Curb border
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(0, 312, RPG_W, 4);
  // Asphalt avenue
  ctx.fillStyle = '#181e2e';
  ctx.fillRect(0, 316, RPG_W, 44);
  ctx.fillStyle = district === 'west' ? '#38bdf8' : district === 'east' ? '#fbbf24' : '#2dd4bf';
  for (let x = 16; x < RPG_W; x += 40) {
    ctx.fillRect(x, 336, 20, 3);
  }

  // Passing Pixel Shuttle Cars along Avenue!
  const car1X = Math.floor(((now / 14) % (RPG_W + 120)) - 60);
  ctx.fillStyle = district === 'west' ? '#38bdf8' : district === 'east' ? '#f59e0b' : '#fb7185';
  ctx.fillRect(car1X, 322, 34, 12);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(car1X + 6, 317, 18, 6);
  ctx.fillStyle = '#090d1a';
  ctx.fillRect(car1X + 5, 332, 6, 4);
  ctx.fillRect(car1X + 22, 332, 6, 4);
  if (isLit) {
    ctx.fillStyle = 'rgba(254, 240, 138, 0.45)';
    ctx.fillRect(car1X + 34, 324, 18, 8);
  }

  // 4. Storefront Landmarks (5 or 4 AI Giants!)
  const bw = district === 'frontier' ? 108 : 92;
  companies.forEach((c) => {
    const bx = c.streetX - bw / 2;
    const bh = 114;
    const by = 206 - bh;
    const isNear = nearZoneId === `company_${c.id}`;
    const taskDone = gs.completedAppTaskIds.includes(c.appTask.id);
    const hearts = gs.friendship[c.id] ?? 0;

    // Building shadow
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.fillRect(bx + 4, 206, bw, 7);

    // Building facade & roof
    ctx.fillStyle = c.wallColor;
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = c.roofColor;
    ctx.fillRect(bx - 4, by - 12, bw + 8, 16);
    ctx.strokeStyle = isNear ? '#ffffff' : c.accentColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, by, bw, bh);

    // Live Stock Ticker Roof Sign
    const asset = gs.market?.companies?.[c.id];
    const tickerText = asset
      ? `${asset.ticker} ${asset.weeklyChangePct >= 0 ? '+' : ''}${asset.weeklyChangePct}%`
      : c.iconGlyph;
    ctx.fillStyle = '#090d1a';
    ctx.fillRect(c.streetX - 32, by - 26, 64, 17);
    ctx.strokeStyle = c.accentColor;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(c.streetX - 32, by - 26, 64, 17);
    ctx.fillStyle = asset
      ? asset.weeklyChangePct >= 0
        ? '#34d399'
        : '#fb7185'
      : c.accentColor;
    ctx.font = 'bold 8px "Silkscreen", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tickerText, c.streetX, by - 17);

    // Glowing architectural windows
    for (let wx = bx + 10; wx <= bx + bw - 22; wx += 22) {
      ctx.fillStyle = isLit ? 'rgba(254, 240, 138, 0.32)' : 'rgba(186, 230, 253, 0.18)';
      ctx.fillRect(wx, by + 16, 14, 18);
      ctx.fillStyle = c.accentColor;
      ctx.globalAlpha = 0.45;
      ctx.fillRect(wx + 2, by + 18, 10, 6);
      ctx.globalAlpha = 1;
    }

    // Storefront nameplate
    ctx.fillStyle = '#0b1020';
    ctx.fillRect(bx + 5, by + 42, bw - 10, 19);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 10px "Noto Sans SC", sans-serif';
    ctx.fillText(c.shortName, c.streetX, by + 52);

    // Door & awning
    ctx.fillStyle = c.accentColor;
    ctx.fillRect(c.streetX - 20, 206 - 44, 40, 6);
    ctx.fillStyle = isNear ? c.accentColor : '#162033';
    ctx.globalAlpha = isNear ? 0.5 : 1;
    ctx.fillRect(c.streetX - 15, 206 - 38, 30, 38);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = c.accentColor;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(c.streetX - 15, 206 - 38, 30, 38);

    // Quest ! or ✓ + Friendship Hearts mini badge
    if (!taskDone) {
      const bob = Math.floor((now / 320) % 2) * -3;
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(c.streetX + bw / 2 - 18, by - 26 + bob, 14, 14);
      ctx.fillStyle = '#090d1a';
      ctx.font = 'bold 11px monospace';
      ctx.fillText('!', c.streetX + bw / 2 - 11, by - 18.5 + bob);
    } else {
      ctx.fillStyle = '#10b981';
      ctx.fillRect(c.streetX + bw / 2 - 18, by - 25, 14, 14);
      ctx.fillStyle = '#052e16';
      ctx.font = 'bold 10px monospace';
      ctx.fillText('✓', c.streetX + bw / 2 - 11, by - 17.5);
    }
    if (hearts > 0) {
      ctx.fillStyle = '#fb7185';
      ctx.font = 'bold 9px monospace';
      ctx.fillText('♥'.repeat(hearts), c.streetX, by + 68);
    }
  });

  // 5. Lush Street Trees & Glowing Streetlamps!
  drawPixelTree(ctx, 42, 212, now, period);
  drawPixelTree(ctx, 598, 212, now, period);
  drawStreetLamp(ctx, 152, 210, isLit);
  drawStreetLamp(ctx, 320, 210, isLit);
  drawStreetLamp(ctx, 488, 210, isLit);

  // District Metro Gates on Left & Right Edges
  const drawMetroSign = (gx: number, top: string, bot: string, col: string, id: string) => {
    const near = nearZoneId === id;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(gx - 22, 238, 44, 52);
    ctx.strokeStyle = near ? '#ffffff' : col;
    ctx.lineWidth = 2;
    ctx.strokeRect(gx - 22, 238, 44, 52);
    ctx.fillStyle = col;
    ctx.font = 'bold 9px "Noto Sans SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(top, gx, 256);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(bot, gx, 274);
  };

  if (district === 'west') {
    drawMetroSign(24, '← 基地', '回小窝', '#38bdf8', 'gate_left');
    drawMetroSign(616, '东区 →', '国产街', '#f59e0b', 'gate_right');
  } else if (district === 'east') {
    drawMetroSign(24, '← 西区', '硅谷街', '#38bdf8', 'gate_left');
    drawMetroSign(616, '先锋 →', '超算街', '#fb7185', 'gate_right');
  } else {
    drawMetroSign(24, '← 东区', '国产街', '#f59e0b', 'gate_left');
    drawMetroSign(616, '基地 →', '回小窝', '#34d399', 'gate_right');
  }
}

export function drawCompanyInteriorRoom(
  ctx: CanvasRenderingContext2D,
  company: CompanySceneDef,
  gs: GameState,
  now: number,
  nearZoneId: string | null
) {
  ctx.fillStyle = '#080b16';
  ctx.fillRect(0, 0, RPG_W, RPG_H);

  // Room back wall
  ctx.fillStyle = company.wallColor;
  ctx.fillRect(28, 30, RPG_W - 56, 162);
  ctx.fillStyle = company.roofColor;
  ctx.fillRect(28, 30, RPG_W - 56, 26);

  // Stylized floor tiles matching company aesthetic
  for (let py = 192; py < 340; py += 16) {
    for (let px = 28; px < RPG_W - 28; px += 32) {
      const alt = ((px / 32) + (py / 16)) % 2 === 0;
      ctx.fillStyle = alt ? '#1b2238' : '#161c2e';
      ctx.fillRect(px, py, 32, 16);
    }
  }
  // Accent carpet aisle leading to founder
  ctx.fillStyle = company.accentColor;
  ctx.globalAlpha = 0.16;
  ctx.fillRect(140, 230, 360, 62);
  ctx.globalAlpha = 1;
  ctx.strokeStyle = company.accentColor;
  ctx.lineWidth = 2;
  ctx.strokeRect(28, 30, RPG_W - 56, 310);

  // Header sign
  ctx.fillStyle = '#090d1a';
  ctx.fillRect(146, 34, 348, 22);
  ctx.strokeStyle = company.accentColor;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(146, 34, 348, 22);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px "Noto Sans SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${company.name}  ·  ${company.tributeLabel}`, 320, 45);

  // Signature Centerpiece Mural (x=166..474, y=72..168)
  ctx.fillStyle = '#0c1122';
  ctx.fillRect(166, 72, 308, 96);
  ctx.strokeStyle = company.accentColor;
  ctx.lineWidth = 2;
  ctx.strokeRect(166, 72, 308, 96);

  const pulse = Math.sin(now / 320) * 0.35 + 0.65;
  if (company.id === 'nvidia') {
    ctx.fillStyle = `rgba(118, 185, 0, ${0.28 * pulse})`;
    ctx.fillRect(186, 84, 72, 72);
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#76b900' : '#365314';
        ctx.fillRect(194 + c * 15, 92 + r * 15, 10, 10);
      }
    }
    ctx.fillStyle = '#d9f99d';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('RTX 4090 / A100 / H100', 364, 108);
    ctx.fillStyle = '#86efac';
    ctx.font = 'bold 10px monospace';
    ctx.fillText('THE MORE YOU BUY, THE MORE YOU SAVE', 364, 134);
  } else if (company.id === 'deepseek') {
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(194, 108, 52, 26);
    ctx.fillRect(246, 114, 14, 14);
    ctx.fillRect(260, 104, 10, 14);
    ctx.fillStyle = '#93c5fd';
    ctx.fillRect(202, 114, 8, 8);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('DeepSeek MoE + GRPO', 368, 108);
    ctx.fillStyle = '#34d399';
    ctx.font = 'bold 10px monospace';
    ctx.fillText('OPEN WEIGHTS · EXTREME EFFICIENCY', 368, 134);
  } else if (company.id === 'xai') {
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(216, 84, 16, 44);
    ctx.fillRect(208, 114, 32, 14);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(218, 128, 12, Math.floor(now / 120) % 2 === 0 ? 16 : 10);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('COLOSSUS 100K GPUs', 368, 108);
    ctx.fillStyle = '#fb923c';
    ctx.font = 'bold 10px monospace';
    ctx.fillText('LIQUID COOLED · REAL-TIME X', 368, 134);
  } else {
    for (let i = 0; i < 10; i++) {
      const bh = 14 + Math.round(((Math.sin(now / 260 + i * 0.75) + 1) / 2) * 44);
      ctx.fillStyle = company.accentColor;
      ctx.globalAlpha = 0.65;
      ctx.fillRect(184 + i * 13, 154 - bh, 9, bh);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 11px "Noto Sans SC", sans-serif';
    ctx.fillText(company.positioning.slice(0, 16), 392, 108);
    ctx.fillStyle = company.accentColor;
    ctx.font = 'bold 10px monospace';
    ctx.fillText(`[ ${company.iconGlyph} HQ · ONLINE ]`, 392, 134);
  }

  // Left Exit Door back to street
  const nearExit = nearZoneId === 'exit_street';
  ctx.fillStyle = nearExit ? 'rgba(255,255,255,0.18)' : '#101526';
  ctx.fillRect(46, 198, 52, 74);
  ctx.strokeStyle = nearExit ? '#ffffff' : '#64748b';
  ctx.lineWidth = 2;
  ctx.strokeRect(46, 198, 52, 74);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = 'bold 9px "Noto Sans SC", sans-serif';
  ctx.fillText('← 返回大街', 72, 188);

  // Right Glowing CS336 Principle Portal
  const labDone = gs.completedLabs[company.linkedLabId];
  const nearPortal = nearZoneId === 'lab_portal';
  ctx.fillStyle = labDone ? '#064e3b' : '#1e133a';
  ctx.fillRect(524, 146, 74, 86);
  ctx.strokeStyle = nearPortal ? '#ffffff' : labDone ? '#34d399' : '#a78bfa';
  ctx.lineWidth = 2;
  ctx.strokeRect(524, 146, 74, 86);
  const pBob = Math.round(Math.sin(now / 220) * 3);
  ctx.fillStyle = labDone ? '#34d399' : '#c084fc';
  ctx.fillRect(549, 174 + pBob, 24, 24);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(557, 182 + pBob, 8, 8);
  ctx.fillStyle = labDone ? '#a7f3d0' : '#e9d5ff';
  ctx.fillText(`🔍 原理门 (${company.linkedLabId.toUpperCase()})`, 561, 136);
}

export function drawWeatherAndLightingOverlay(
  ctx: CanvasRenderingContext2D,
  gs: GameState,
  now: number,
  isOutdoors: boolean
) {
  const period = getTimePeriod(gs.timeOfDayMinutes);

  // Weather particles outdoors (gentle rain on week%3===1, golden fireflies at sunset/night!)
  if (isOutdoors) {
    if (gs.week % 3 === 1) {
      ctx.fillStyle = 'rgba(148, 210, 255, 0.42)';
      for (let i = 0; i < 42; i++) {
        const rx = Math.floor((i * 47 + now * 0.12) % RPG_W);
        const ry = Math.floor((i * 31 + now * 0.35) % RPG_H);
        ctx.fillRect(rx, ry, 1, 7);
      }
    } else if (period === 'sunset' || period === 'night') {
      // To-the-Moon warm floating fireflies!
      for (let i = 0; i < 16; i++) {
        const fx = Math.floor((i * 73 + Math.sin(now / 900 + i) * 28 + RPG_W) % RPG_W);
        const fy = 160 + Math.floor(Math.cos(now / 750 + i * 1.3) * 42 + (i % 4) * 30);
        const alpha = (Math.sin(now / 400 + i * 2) + 1) / 2;
        ctx.fillStyle = `rgba(253, 224, 71, ${(0.25 + alpha * 0.65).toFixed(2)})`;
        ctx.fillRect(fx, fy, 3, 3);
      }
    }
  }

  // Subtle global color-grade wash synced to time of day
  if (period === 'sunset') {
    ctx.fillStyle = 'rgba(249, 115, 22, 0.08)';
    ctx.fillRect(0, 0, RPG_W, RPG_H);
  } else if (period === 'night') {
    ctx.fillStyle = isOutdoors ? 'rgba(10, 16, 42, 0.24)' : 'rgba(10, 16, 42, 0.12)';
    ctx.fillRect(0, 0, RPG_W, RPG_H);
  }
}
