import { HQ_EXHIBITS } from '@/engine/world/companyInteriorData';
import { OFFICE_MEMENTOS } from '@/engine/game/storyData';
import {
  EAST_COMPANIES,
  FRONTIER_COMPANIES,
  WEST_COMPANIES,
  type CompanySceneDef,
} from '@/engine/game/worldData';
import type { CharacterSpriteId, CompanyId, GameState, WorldSceneId } from '@/engine/game/types';

export const RPG_W = 640;
export const RPG_H = 360;
export const STREET_WORLD_W = 960;
export const STREET_WORLD_H = 540;
export const STREET_CAM_Y = 172; // crops 360px viewport spanning y=172..532 cleanly across skyline+buildings+promenade

export type SceneArtId =
  | 'home_lv1'
  | 'home_lv2'
  | 'home_lv3'
  | 'plaza_festival'
  | 'interior_cafe'
  | 'interior_compute'
  | 'interior_lab'
  | 'street_west'
  | 'street_east'
  | 'street_frontier'
  | 'hq_nvidia'
  | 'hq_openai'
  | 'hq_anthropic'
  | 'hq_deepmind'
  | 'hq_meta_hf'
  | 'hq_deepseek'
  | 'hq_qwen'
  | 'hq_kimi'
  | 'hq_zhipu'
  | 'hq_doubao'
  | 'hq_xai'
  | 'hq_mistral'
  | 'hq_minimax'
  | 'hq_stepfun';

export const ALL_SCENE_ART_IDS: SceneArtId[] = [
  'home_lv1',
  'home_lv2',
  'home_lv3',
  'plaza_festival',
  'interior_cafe',
  'interior_compute',
  'interior_lab',
  'street_west',
  'street_east',
  'street_frontier',
  'hq_nvidia',
  'hq_openai',
  'hq_anthropic',
  'hq_deepmind',
  'hq_meta_hf',
  'hq_deepseek',
  'hq_qwen',
  'hq_kimi',
  'hq_zhipu',
  'hq_doubao',
  'hq_xai',
  'hq_mistral',
  'hq_minimax',
  'hq_stepfun',
];

// Exact measured door X centers on our 960x540 studio pixel street panoramas!
export const STREET_DOOR_X: Record<CompanyId, number> = {
  // West Silicon Valley Boulevard (5 buildings)
  nvidia: 122,
  openai: 312,
  anthropic: 496,
  deepmind: 668,
  meta_hf: 846,
  // East Jiangnan AI Avenue (5 buildings)
  deepseek: 114,
  qwen: 302,
  kimi: 486,
  zhipu: 668,
  doubao: 848,
  // Frontier Coastal Harbor Boulevard (4 buildings)
  xai: 136,
  mistral: 374,
  minimax: 602,
  stepfun: 844,
};

export type TimePeriod = 'morning' | 'day' | 'sunset' | 'night';
export type GameSeason = 'spring' | 'summer' | 'autumn' | 'winter';

export interface SeasonMeta {
  id: GameSeason;
  emoji: string;
  label: string;
  accent: string;
}

export function getGameSeason(week: number): SeasonMeta {
  const mod = ((Math.max(1, week) - 1) % 12) + 1;
  if (mod <= 3) return { id: 'spring', emoji: '🌸', label: '算力初春', accent: '#f9a8d4' };
  if (mod <= 6) return { id: 'summer', emoji: '☀️', label: '开源盛夏', accent: '#fde047' };
  if (mod <= 9) return { id: 'autumn', emoji: '🍁', label: '对齐金秋', accent: '#fb923c' };
  return { id: 'winter', emoji: '❄️', label: '奇点瑞雪', accent: '#bae6fd' };
}

export function getTimePeriod(minutes: number): TimePeriod {
  if (minutes < 690) return 'morning';
  if (minutes < 1020) return 'day';
  if (minutes < 1170) return 'sunset';
  return 'night';
}

export function formatGameClock(minutes: number): string {
  const clamped = Math.max(0, Math.min(1439, Math.floor(minutes)));
  const hh = Math.floor(clamped / 60);
  const mm = Math.floor((clamped % 60) / 5) * 5;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function getCompanyInteriorArtId(companyId: CompanyId): SceneArtId {
  return `hq_${companyId}`;
}

export function getHomeStage(gs: GameState): 1 | 2 | 3 | 4 {
  if (gs.market?.ownModel?.launched) return 4;
  if (gs.cashRmb >= 120000 || gs.completedLabs.lab5) return 3;
  if (gs.cashRmb >= 20000 || gs.stack.ownedGpuIds.length > 0) return 2;
  return 1;
}

export function getSceneArtId(scene: WorldSceneId, gs?: GameState): SceneArtId {
  if (scene === 'home') {
    const stage = gs ? getHomeStage(gs) : 1;
    return stage === 1 ? 'home_lv1' : stage === 2 ? 'home_lv2' : 'home_lv3';
  }
  if (scene === 'street_west') return 'street_west';
  if (scene === 'street_east') return 'street_east';
  if (scene === 'street_frontier') return 'street_frontier';
  if (scene === 'starlight_cafe') return 'interior_cafe';
  if (scene === 'festival_plaza' || scene === 'town_hub') return 'plaza_festival';
  return getCompanyInteriorArtId(scene);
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

  // Soft oval grounded pixel shadow
  ctx.fillStyle = 'rgba(5, 8, 18, 0.45)';
  ctx.fillRect(Math.round(centerX - 13), Math.round(footY - 3), 26, 5);
  ctx.fillRect(Math.round(centerX - 10), Math.round(footY - 4), 20, 7);

  if (highlight) {
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.92)';
    ctx.lineWidth = 2;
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
  borderColor: string,
  viewportW = RPG_W
) {
  ctx.font = '12px "FusionPixelZH", "Noto Sans SC", monospace';
  const padX = 8;
  const textW = ctx.measureText(text).width;
  const boxW = Math.ceil(textW + padX * 2);
  const boxH = 20;
  const bx = Math.max(8, Math.min(viewportW - boxW - 8, Math.round(cx - boxW / 2)));
  const by = Math.max(8, Math.round(topY));

  // Soft ground drop shadow
  ctx.fillStyle = 'rgba(3, 6, 16, 0.55)';
  ctx.fillRect(bx + 2, by + 2, boxW, boxH);

  // Translucent twilight glass backing
  ctx.fillStyle = 'rgba(11, 16, 33, 0.88)';
  ctx.fillRect(bx, by, boxW, boxH);
  // Subtle luminous top bevel line
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.fillRect(bx + 1, by + 1, boxW - 2, 1);

  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(bx + 0.5, by + 0.5, boxW - 1, boxH - 1);

  const tipX = Math.max(bx + 6, Math.min(bx + boxW - 6, Math.round(cx)));
  ctx.fillStyle = borderColor;
  ctx.fillRect(tipX - 2, by + boxH, 4, 3);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(4, 7, 18, 0.85)';
  ctx.fillText(text, bx + padX + 1, by + boxH / 2 + 1);
  ctx.fillStyle = '#f8fafc';
  ctx.fillText(text, bx + padX, by + boxH / 2);
}

export function drawEmoteBubble(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topY: number,
  emote: string,
  now: number
) {
  const bob = Math.round(Math.sin(now / 200) * 2);
  const bx = Math.round(cx - 12);
  const by = Math.round(topY + bob);
  ctx.fillStyle = '#fffbeb';
  ctx.fillRect(bx, by, 24, 18);
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2;
  ctx.strokeRect(bx, by, 24, 18);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(cx - 2, by + 18, 4, 3);
  ctx.font = 'bold 11px "FusionPixelZH", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = emote === '♥' ? '#e11d48' : emote === '💧' ? '#0284c7' : '#d97706';
  ctx.fillText(emote, cx, by + 9.5);
}

export function drawStudioBackground(
  ctx: CanvasRenderingContext2D,
  sceneArt: Partial<Record<SceneArtId, HTMLImageElement>>,
  artId: SceneArtId,
  camX = 0,
  camY = 0
): boolean {
  const img = sceneArt[artId];
  if (img && img.complete && img.naturalWidth > 0) {
    if (img.naturalWidth > RPG_W) {
      // Smooth scrollable camera crop from 960x540 street panorama!
      const sx = Math.max(0, Math.min(img.naturalWidth - RPG_W, Math.round(camX)));
      const sy = Math.max(0, Math.min(img.naturalHeight - RPG_H, Math.round(camY)));
      ctx.drawImage(img, sx, sy, RPG_W, RPG_H, 0, 0, RPG_W, RPG_H);
    } else {
      ctx.drawImage(img, 0, 0, RPG_W, RPG_H);
    }
    return true;
  }
  ctx.fillStyle = '#12172b';
  ctx.fillRect(0, 0, RPG_W, RPG_H);
  return false;
}

export function drawHomeDynamicOverlays(
  ctx: CanvasRenderingContext2D,
  gs: GameState,
  now: number,
  nearZoneId: string | null
) {
  const stage = getHomeStage(gs);

  // 1. Render glowing pixel mini-mementos on the studio wall trophy shelf!
  const allMementos = Object.values(OFFICE_MEMENTOS);
  const shelfBaseX = stage === 1 ? 316 : stage === 2 ? 260 : 272;
  const shelfBaseY = stage === 1 ? 90 : stage === 2 ? 78 : 56;
  allMementos.forEach((m) => {
    if (!gs.unlockedMementos.includes(m.companyId)) return;
    const row = m.shelfSlot < 7 ? 0 : 1;
    const col = m.shelfSlot % 7;
    const mx = shelfBaseX + col * 15;
    const my = shelfBaseY + row * 16;
    ctx.fillStyle = m.color;
    ctx.fillRect(mx, my, 9, 9);
    ctx.strokeStyle = '#090d1a';
    ctx.lineWidth = 1;
    ctx.strokeRect(mx, my, 9, 9);
    if (Math.floor(now / 450 + m.shelfSlot) % 4 === 0) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(mx + 2, my + 2, 2, 2);
    }
  });

  // 2. Live emerald / red OOM LED pulse on GPU Rack
  if (gs.stack.ownedGpuIds.length > 0) {
    const rackX = stage === 1 ? 452 : stage === 2 ? 416 : 426;
    const rackY = stage === 1 ? 154 : stage === 2 ? 124 : 108;
    const blink = Math.floor(now / 260) % 2 === 0;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = gs.stack.isOom
      ? blink
        ? 'rgba(251, 113, 133, 0.5)'
        : 'rgba(225, 29, 72, 0.2)'
      : blink
      ? 'rgba(132, 204, 22, 0.35)'
      : 'rgba(34, 211, 238, 0.2)';
    ctx.fillRect(rackX, rackY, 34, 52);
    ctx.restore();
  }

  // 2b. Wave 22: Animated Diegetic Stock & Compute Wall Monitors (LV.2 Dual Screens / LV.3 Curved Wall)
  if (stage >= 2 && gs.market) {
    const idxVal = gs.market.globalComputeIndex ?? 100;
    const bull = idxVal >= 100;
    const scanPhase = (now / 42) % 1;
    const pulseAlpha = 0.28 + ((Math.sin(now / 380) + 1) / 2) * 0.36;
    const mainGlow = bull
      ? `rgba(52, 211, 153, ${pulseAlpha.toFixed(2)})`
      : `rgba(251, 113, 133, ${pulseAlpha.toFixed(2)})`;
    const scanLineColor = bull ? 'rgba(110, 231, 183, 0.42)' : 'rgba(253, 164, 175, 0.42)';

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (stage === 2) {
      // LV.2 Dual Wall Monitors: [484..537, 92..123] and [551..603, 92..123]
      const scanX1 = 486 + Math.floor(((now / 36) % 48));
      const scanX2 = 553 + Math.floor(((now / 36 + 24) % 48));
      ctx.fillStyle = scanLineColor;
      ctx.fillRect(scanX1, 93, 2, 28);
      ctx.fillRect(scanX2, 93, 2, 28);
      // Glowing live dot at latest candlestick tip
      ctx.fillStyle = mainGlow;
      ctx.fillRect(531, bull ? 98 : 114, 4, 4);
      ctx.fillRect(598, bull ? 98 : 114, 4, 4);
    } else {
      // LV.3 Curved Panoramic Wall Screen: main chart [492..570, 66..126]
      const scanX = 494 + Math.floor(((now / 32) % 74));
      ctx.fillStyle = scanLineColor;
      ctx.fillRect(scanX, 68, 2, 54);
      // Animated 6-bar mini live compute volume meter on lower right
      for (let b = 0; b < 6; b++) {
        const bh = 4 + Math.floor(((Math.sin(now / 260 + b * 1.1) + 1) / 2) * 9);
        ctx.fillStyle = mainGlow;
        ctx.fillRect(496 + b * 12, 121 - bh, 6, bh);
      }
      // Corner status beacon
      ctx.fillStyle = bull ? '#34d399' : '#fb7185';
      ctx.fillRect(594, 78 + Math.round(scanPhase * 2), 3, 3);
    }
    ctx.restore();
  }

  // 3. Dew sparkle on watered monstera plant!
  if (gs.wateredPlantToday && Math.floor(now / 350) % 2 === 0) {
    const px = stage === 1 ? 252 : 212;
    ctx.fillStyle = '#7dd3fc';
    ctx.fillRect(px, 140, 3, 3);
    ctx.fillRect(px + 12, 152, 3, 3);
  }

  // 3b. Purchased Cozy Studio Decor (live diegetic pixel art inside Home!)
  const decors = gs.ownedDecorIds ?? [];
  if (decors.includes('fairy_vinyl_corner')) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 12; i++) {
      const lx = 58 + i * 48;
      const ly = 36 + Math.round(Math.sin(i * 0.9) * 4);
      const glow = 0.32 + ((Math.sin(now / 420 + i * 1.4) + 1) / 2) * 0.48;
      ctx.fillStyle = i % 2 === 0 ? `rgba(253, 224, 71, ${glow.toFixed(2)})` : `rgba(251, 146, 60, ${glow.toFixed(2)})`;
      ctx.fillRect(lx, ly, 2, 2);
      ctx.fillStyle = `rgba(254, 240, 138, ${(glow * 0.28).toFixed(2)})`;
      ctx.fillRect(lx - 2, ly - 2, 6, 6);
    }
    ctx.restore();
  }

  if (decors.includes('espresso_machine')) {
    const steamY = 174 - (Math.floor(now / 180) % 10);
    ctx.fillStyle = 'rgba(241, 245, 249, 0.72)';
    ctx.fillRect(386, steamY, 2, 3);
    ctx.fillRect(390, steamY - 4, 2, 3);
  }

  if (decors.includes('matcha_tea_table')) {
    const teaGlow = 0.25 + ((Math.sin(now / 520) + 1) / 2) * 0.3;
    ctx.fillStyle = `rgba(52, 211, 153, ${teaGlow.toFixed(2)})`;
    ctx.fillRect(154, 266, 18, 12);
    ctx.fillStyle = '#065f46';
    ctx.fillRect(158, 268, 10, 7);
    ctx.fillStyle = '#a7f3d0';
    ctx.fillRect(160, 269, 6, 3);
  }

  if (decors.includes('orange_cat_turing')) {
    // Adorable breathing pixel orange tabby cat "图灵" curled on the cozy rug edge!
    const cx = 224;
    const cy = 296;
    const breathe = Math.floor(now / 650) % 2;
    // Soft shadow
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(cx - 11, cy + 2, 22, 5);
    // Orange body & stripes
    ctx.fillStyle = '#f97316';
    ctx.fillRect(cx - 9, cy - 6 - breathe, 18, 9 + breathe);
    ctx.fillStyle = '#c2410c';
    ctx.fillRect(cx - 5, cy - 6 - breathe, 2, 4);
    ctx.fillRect(cx + 1, cy - 6 - breathe, 2, 4);
    // Cat head & tiny ears
    ctx.fillStyle = '#fb923c';
    ctx.fillRect(cx - 11, cy - 10, 9, 8);
    ctx.fillRect(cx - 11, cy - 12, 3, 2);
    ctx.fillRect(cx - 5, cy - 12, 3, 2);
    // Cute closed sleeping eyes + nose
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(cx - 9, cy - 7, 2, 1);
    ctx.fillRect(cx - 5, cy - 7, 2, 1);
    ctx.fillStyle = '#fda4af';
    ctx.fillRect(cx - 7, cy - 5, 2, 1);
    // Curled tail
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(cx + 8, cy - 4, 4, 3);
    // Floating zZ or ♥
    ctx.font = 'bold 9px "FusionPixelZH", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = gs.pettedCatToday ? '#fb7185' : '#bae6fd';
    ctx.fillText(gs.pettedCatToday ? '♥' : breathe ? 'z' : 'Z', cx + 4, cy - 16 - breathe * 2);
  }

  // 4. Crisp Native-12px Diegetic Labels for Interactive Props (clean, zero overlap, glowing when near!)
  const drawPropTag = (x: number, y: number, text: string, id: string, color: string) => {
    const active = nearZoneId === id;
    ctx.font = '12px "FusionPixelZH", "Noto Sans SC", monospace';
    const w = Math.ceil(ctx.measureText(text).width + 12);
    const bx = Math.round(x - w / 2);
    const by = Math.round(y - 9);
    ctx.fillStyle = 'rgba(3, 6, 16, 0.45)';
    ctx.fillRect(bx + 1, by + 2, w, 17);
    ctx.fillStyle = active ? 'rgba(15, 23, 42, 0.94)' : 'rgba(10, 14, 28, 0.72)';
    ctx.fillRect(bx, by, w, 17);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.fillRect(bx + 1, by + 1, w - 2, 1);
    ctx.strokeStyle = active ? '#fde047' : color;
    ctx.lineWidth = active ? 1.5 : 1;
    ctx.strokeRect(bx + 0.5, by + 0.5, w - 1, 16);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(4, 7, 18, 0.85)';
    ctx.fillText(text, x + 1, y + 1);
    ctx.fillStyle = active ? '#fef08a' : '#f1f5f9';
    ctx.fillText(text, x, y);
  };

  drawPropTag(84, 166, '睡觉结算', 'bed', '#38bdf8');
  drawPropTag(stage === 1 ? 236 : 210, 134, gs.wateredPlantToday ? '已浇水' : '浇水', 'plant', '#34d399');
  drawPropTag(356, 114, `工作台 (${gs.unlockedMementos.length}/14)`, 'desk', '#f472b6');
  drawPropTag(464, 134, gs.stack.ownedGpuIds.length > 0 ? `机柜(${gs.stack.ownedGpuIds.length}卡)` : '空机柜', 'rack', '#84cc16');
  drawPropTag(558, 148, '全球交易所', 'exchange', '#22d3ee');
  drawPropTag(320, 298, '出门前往小镇', 'exit_town', '#fbbf24');
}

export function drawStreetDynamicOverlays(
  ctx: CanvasRenderingContext2D,
  district: 'west' | 'east' | 'frontier',
  gs: GameState,
  now: number,
  camX: number,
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

  // Dynamic neon signboards + live stock tickers + quest badges anchored to world X - camX!
  companies.forEach((c) => {
    const sx = Math.round(STREET_DOOR_X[c.id] - camX);
    if (sx < -80 || sx > RPG_W + 80) return;

    const isNear = nearZoneId === `company_${c.id}`;
    const taskDone = gs.completedAppTaskIds.includes(c.appTask.id);
    const hearts = gs.friendship[c.id] ?? 0;
    const asset = gs.market?.companies?.[c.id];

    // Crisp wooden/neon storefront plaque above door (native 12px bitmap font!)
    const plaqueY = 128;
    const label = `${c.shortName}`;
    ctx.font = '12px "FusionPixelZH", "Noto Sans SC", monospace';
    const boxW = Math.max(76, Math.ceil(ctx.measureText(label).width + 16));
    ctx.fillStyle = 'rgba(3, 6, 16, 0.5)';
    ctx.fillRect(sx - boxW / 2 + 1, plaqueY + 2, boxW, 20);
    ctx.fillStyle = 'rgba(10, 15, 31, 0.88)';
    ctx.fillRect(sx - boxW / 2, plaqueY, boxW, 20);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.fillRect(sx - boxW / 2 + 1, plaqueY + 1, boxW - 2, 1);
    ctx.strokeStyle = isNear ? '#fef08a' : c.accentColor;
    ctx.lineWidth = isNear ? 2 : 1.5;
    ctx.strokeRect(sx - boxW / 2 + 0.5, plaqueY + 0.5, boxW - 1, 19);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(4, 7, 18, 0.85)';
    ctx.fillText(label, sx + 1, plaqueY + 11);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, sx, plaqueY + 10);

    // Live mini stock ticker pill right above plaque
    if (asset) {
      const tick = `${asset.ticker} ${asset.weeklyChangePct >= 0 ? '+' : ''}${asset.weeklyChangePct}%`;
      ctx.font = 'bold 8px "Silkscreen", monospace';
      const tw = Math.ceil(ctx.measureText(tick).width + 10);
      ctx.fillStyle = 'rgba(7, 10, 20, 0.88)';
      ctx.fillRect(sx - tw / 2, plaqueY - 15, tw, 13);
      ctx.fillStyle = asset.weeklyChangePct >= 0 ? '#34d399' : '#fb7185';
      ctx.fillText(tick, sx, plaqueY - 8.5);
    }

    // Quest ! or ✓ marker
    if (!taskDone) {
      const bob = Math.floor((now / 320) % 2) * -3;
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(sx + boxW / 2 - 6, plaqueY - 8 + bob, 14, 14);
      ctx.strokeStyle = '#090d1a';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(sx + boxW / 2 - 6, plaqueY - 8 + bob, 14, 14);
      ctx.fillStyle = '#090d1a';
      ctx.font = 'bold 11px monospace';
      ctx.fillText('!', sx + boxW / 2 + 1, plaqueY - 1 + bob);
    } else {
      ctx.fillStyle = '#10b981';
      ctx.fillRect(sx + boxW / 2 - 6, plaqueY - 6, 14, 14);
      ctx.fillStyle = '#052e16';
      ctx.font = 'bold 10px monospace';
      ctx.fillText('✓', sx + boxW / 2 + 1, plaqueY + 1);
    }

    if (hearts > 0) {
      ctx.fillStyle = '#fb7185';
      ctx.font = 'bold 9px monospace';
      ctx.fillText('♥'.repeat(hearts), sx, plaqueY + 29);
    }
  });

  // Additive warm building window lights + streetlamp light pools at sunset/night!
  if (isLit) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // Warm glowing storefront windows & doorway spill directly on each company facade (below plaqueY=128)
    companies.forEach((c, idx) => {
      const sx = Math.round(STREET_DOOR_X[c.id] - camX);
      if (sx < -90 || sx > RPG_W + 90) return;
      const flicker = 0.24 + ((Math.sin(now / 1500 + idx * 1.7) + 1) / 2) * 0.14;

      // Soft warm ambient glow over upper storefront glass (y=158..190) — blends organically with pixel buildings
      const winGlow = ctx.createRadialGradient(sx, 174, 6, sx, 178, 36);
      winGlow.addColorStop(0, `rgba(254, 240, 138, ${(flicker * 0.85).toFixed(2)})`);
      winGlow.addColorStop(0.55, `rgba(251, 191, 36, ${(flicker * 0.36).toFixed(2)})`);
      winGlow.addColorStop(1, 'rgba(251, 146, 60, 0)');
      ctx.fillStyle = winGlow;
      ctx.beginPath();
      ctx.arc(sx, 176, 36, 0, Math.PI * 2);
      ctx.fill();

      // Soft warm doorway glow spilling onto the promenade sidewalk (y=215..248)
      const doorGlow = ctx.createRadialGradient(sx, 224, 4, sx, 238, 44);
      doorGlow.addColorStop(0, `rgba(253, 224, 71, ${(flicker * 0.92).toFixed(2)})`);
      doorGlow.addColorStop(0.55, 'rgba(251, 146, 60, 0.12)');
      doorGlow.addColorStop(1, 'rgba(251, 146, 60, 0)');
      ctx.fillStyle = doorGlow;
      ctx.beginPath();
      ctx.arc(sx, 230, 44, 0, Math.PI * 2);
      ctx.fill();
    });

    [80, 240, 410, 580, 760, 920].forEach((wx) => {
      const lx = wx - camX;
      if (lx < -60 || lx > RPG_W + 60) return;
      const grad = ctx.createRadialGradient(lx, 178, 4, lx, 206, 62);
      grad.addColorStop(0, 'rgba(253, 224, 71, 0.30)');
      grad.addColorStop(0.6, 'rgba(251, 146, 60, 0.10)');
      grad.addColorStop(1, 'rgba(251, 146, 60, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(lx, 198, 62, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  // Edge scroll arrows / district gates
  const drawEdgeBadge = (x: number, text: string, color: string, active: boolean) => {
    ctx.font = '12px "FusionPixelZH", "Noto Sans SC", monospace';
    const w = Math.ceil(ctx.measureText(text).width + 14);
    const bx = x < 100 ? 10 : RPG_W - w - 10;
    ctx.fillStyle = 'rgba(3, 6, 16, 0.45)';
    ctx.fillRect(bx + 1, 252, w, 22);
    ctx.fillStyle = 'rgba(10, 15, 31, 0.85)';
    ctx.fillRect(bx, 250, w, 22);
    ctx.strokeStyle = active ? '#fef08a' : color;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(bx + 0.5, 250.5, w - 1, 21);
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, bx + w / 2, 261);
  };

  if (camX <= 28) {
    drawEdgeBadge(
      12,
      district === 'west' ? '← 回基地' : district === 'east' ? '← 西区硅谷' : '← 东区国产',
      '#38bdf8',
      nearZoneId === 'gate_left'
    );
  }
  if (camX >= STREET_WORLD_W - RPG_W - 28) {
    drawEdgeBadge(
      RPG_W - 12,
      district === 'west' ? '东区国产 →' : district === 'east' ? '先锋超算 →' : '喷泉广场 →',
      '#fbbf24',
      nearZoneId === 'gate_right'
    );
  }
}

export function drawInteriorDynamicOverlays(
  ctx: CanvasRenderingContext2D,
  scene: WorldSceneId,
  company: CompanySceneDef | null,
  gs: GameState,
  now: number,
  nearZoneId: string | null
) {
  const drawTag = (x: number, y: number, text: string, id: string, color: string) => {
    const active = nearZoneId === id;
    ctx.font = '12px "FusionPixelZH", "Noto Sans SC", monospace';
    const w = Math.ceil(ctx.measureText(text).width + 14);
    const bx = Math.round(x - w / 2);
    const by = Math.round(y - 10);
    ctx.fillStyle = 'rgba(3, 6, 16, 0.45)';
    ctx.fillRect(bx + 1, by + 2, w, 19);
    ctx.fillStyle = active ? 'rgba(15, 23, 42, 0.94)' : 'rgba(10, 15, 31, 0.78)';
    ctx.fillRect(bx, by, w, 19);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.fillRect(bx + 1, by + 1, w - 2, 1);
    ctx.strokeStyle = active ? '#fef08a' : color;
    ctx.lineWidth = active ? 1.5 : 1;
    ctx.strokeRect(bx + 0.5, by + 0.5, w - 1, 18);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(4, 7, 18, 0.85)';
    ctx.fillText(text, x + 1, y + 0.5);
    ctx.fillStyle = active ? '#fef08a' : '#f8fafc';
    ctx.fillText(text, x, y - 0.5);
  };

  if (company) {
    const exhibit = HQ_EXHIBITS[company.id];
    // Company bespoke architectural title plaque cleanly positioned below top HUD bar
    ctx.font = '12px "FusionPixelZH", "Noto Sans SC", monospace';
    const title = `${exhibit.hallTitle}`;
    const tw = Math.ceil(ctx.measureText(title).width + 20);
    const tx = Math.round(RPG_W / 2 - tw / 2);
    ctx.fillStyle = 'rgba(3, 6, 16, 0.5)';
    ctx.fillRect(tx + 1, 32, tw, 20);
    ctx.fillStyle = 'rgba(10, 15, 31, 0.86)';
    ctx.fillRect(tx, 30, tw, 20);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.fillRect(tx + 1, 31, tw - 2, 1);
    ctx.strokeStyle = company.accentColor;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(tx + 0.5, 30.5, tw - 1, 19);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, RPG_W / 2, 40);

    drawTag(96, 178, '← 回大街', 'exit_street', '#94a3b8');
    const inspected = (gs.inspectedExhibitIds ?? []).includes(exhibit.id);
    const exBob = inspected ? 0 : Math.round(Math.sin(now / 260) * 2);
    const exX = Math.min(206, exhibit.x);
    drawTag(
      exX,
      exhibit.y - 34 + exBob,
      `${inspected ? '✓ ' : '✦ '}产品展厅`,
      'inspect_exhibit',
      inspected ? '#34d399' : '#fbbf24'
    );
    if (!inspected) {
      // Crisp diegetic pixel chevron pointing at the undiscovered HQ exhibit
      ctx.fillStyle = '#fde047';
      ctx.fillRect(Math.round(exX - 4), Math.round(exhibit.y - 22 + exBob), 8, 2);
      ctx.fillRect(Math.round(exX - 2), Math.round(exhibit.y - 20 + exBob), 4, 2);
      ctx.fillRect(Math.round(exX - 1), Math.round(exhibit.y - 18 + exBob), 2, 2);
    }
    const labDone = gs.completedLabs[company.linkedLabId];
    const pulse = Math.round(Math.sin(now / 260) * 2);
    drawTag(
      542,
      176 + pulse,
      `原理门 (${company.linkedLabId.toUpperCase()}${labDone ? ' ✓' : ''})`,
      'lab_portal',
      labDone ? '#34d399' : '#c084fc'
    );
  } else if (scene === 'starlight_cafe') {
    drawTag(320, 308, '离开星光咖啡馆', 'exit_cafe', '#fbbf24');
  } else if (scene === 'festival_plaza') {
    // Animated fountain water sparkle
    ctx.fillStyle = 'rgba(186, 230, 253, 0.85)';
    for (let i = 0; i < 6; i++) {
      const fx = 314 + ((i * 5 + Math.floor(now / 120)) % 14);
      const fy = 205 + ((i * 7 + Math.floor(now / 90)) % 22);
      ctx.fillRect(fx, fy, 2, 2);
    }
    drawTag(74, 276, '← 回基地', 'exit_plaza_home', '#38bdf8');
    drawTag(562, 276, '星光咖啡馆 →', 'exit_plaza_cafe', '#f59e0b');
  }
}

export function drawWeatherAndLightingOverlay(
  ctx: CanvasRenderingContext2D,
  timeOfDayMinutes: number,
  now: number,
  options: { isOutdoors: boolean; forceRain?: boolean; forceFireflies?: boolean }
) {
  const period = getTimePeriod(timeOfDayMinutes);

  // Subtle time-of-day atmospheric color grading + warm diagonal sunlight god-rays over studio pixel artwork!
  if (period === 'morning') {
    ctx.fillStyle = 'rgba(254, 240, 138, 0.06)';
    ctx.fillRect(0, 0, RPG_W, RPG_H);
  } else if (period === 'sunset') {
    ctx.fillStyle = 'rgba(249, 115, 22, 0.13)';
    ctx.fillRect(0, 0, RPG_W, RPG_H);
  } else if (period === 'night') {
    ctx.fillStyle = options.isOutdoors ? 'rgba(10, 18, 52, 0.42)' : 'rgba(10, 16, 44, 0.18)';
    ctx.fillRect(0, 0, RPG_W, RPG_H);
  }

  // Soft Octopath/Stardew volumetric diagonal morning & golden-hour sunlight rays (when not raining or night)
  if (!options.forceRain && (period === 'morning' || period === 'day' || period === 'sunset')) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const rayColor =
      period === 'sunset' ? 'rgba(253, 186, 116, 0.065)' : 'rgba(254, 249, 195, 0.052)';
    const drift = Math.sin(now / 2600) * 6;
    ctx.fillStyle = rayColor;
    [82, 246, 438].forEach((rx, idx) => {
      const w = idx === 1 ? 74 : 54;
      ctx.beginPath();
      ctx.moveTo(rx + drift, 0);
      ctx.lineTo(rx + w + drift, 0);
      ctx.lineTo(rx + w + 96 + drift, RPG_H);
      ctx.lineTo(rx + 96 + drift, RPG_H);
      ctx.closePath();
      ctx.fill();
    });
    ctx.restore();
  }

  // Animated rain streaks + ground puddle splashes
  if (options.forceRain) {
    ctx.fillStyle = 'rgba(148, 210, 255, 0.52)';
    for (let i = 0; i < 52; i++) {
      const rx = Math.floor((i * 47 + now * 0.14) % RPG_W);
      const ry = Math.floor((i * 31 + now * 0.42) % RPG_H);
      ctx.fillRect(rx, ry, 1, 8);
    }
    // Tiny animated sidewalk puddle ripples
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.35)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 6; i++) {
      const phase = ((now / 500 + i * 0.37) % 1);
      const px = 60 + i * 105;
      const py = 290 + (i % 3) * 18;
      ctx.strokeRect(px - phase * 8, py - phase * 2, phase * 16, phase * 4);
    }
  } else if (options.forceFireflies || (options.isOutdoors && (period === 'sunset' || period === 'night'))) {
    // Warm To-the-Moon golden fireflies!
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 20; i++) {
      const fx = Math.floor((i * 73 + Math.sin(now / 950 + i) * 30 + RPG_W) % RPG_W);
      const fy = 110 + Math.floor(Math.cos(now / 800 + i * 1.4) * 44 + (i % 5) * 42);
      const alpha = (Math.sin(now / 420 + i * 2.1) + 1) / 2;
      ctx.fillStyle = `rgba(253, 224, 71, ${(0.28 + alpha * 0.65).toFixed(2)})`;
      ctx.fillRect(fx, fy, 3, 3);
    }

    // Wave 24: Subtle To-the-Moon pixel shooting star streaking across night outdoor sky every ~6.5s
    if (options.isOutdoors && period === 'night') {
      const cycle = (now % 6500) / 6500;
      if (cycle < 0.16) {
        const p = cycle / 0.16;
        const startX = 110 + (Math.floor(now / 6500) * 137) % 340;
        const sx = startX + p * 115;
        const sy = 5 + p * 16;
        const fade = Math.sin(p * Math.PI);
        ctx.strokeStyle = `rgba(254, 249, 195, ${(fade * 0.85).toFixed(2)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx - 22, sy - 4);
        ctx.stroke();
        ctx.fillStyle = `rgba(255, 255, 255, ${fade.toFixed(2)})`;
        ctx.fillRect(Math.round(sx - 1), Math.round(sy - 1), 3, 3);
      }
    }
    ctx.restore();
  }

  // Subtle Octopath/Eastward cinematic edge vignette (draws eye to warm central stage)
  const vig = ctx.createRadialGradient(
    RPG_W / 2,
    RPG_H / 2,
    RPG_H * 0.42,
    RPG_W / 2,
    RPG_H / 2,
    RPG_W * 0.64
  );
  vig.addColorStop(0, 'rgba(4, 7, 18, 0)');
  vig.addColorStop(1, 'rgba(4, 7, 18, 0.28)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, RPG_W, RPG_H);
}

export function drawAmbientWorldParticles(
  ctx: CanvasRenderingContext2D,
  scene: WorldSceneId,
  now: number,
  week = 1
) {
  const isOutdoor =
    scene === 'street_west' ||
    scene === 'street_east' ||
    scene === 'street_frontier' ||
    scene === 'festival_plaza';
  const season = getGameSeason(week).id;

  if (isOutdoor) {
    if (season === 'winter') {
      // Gentle falling pixel snowflakes across all outdoor streets & plaza!
      for (let i = 0; i < 34; i++) {
        const sx = Math.floor((i * 41 + Math.sin(now / 650 + i) * 16 + RPG_W) % RPG_W);
        const sy = Math.floor((i * 29 + now * (0.022 + (i % 3) * 0.007)) % RPG_H);
        ctx.fillStyle = i % 2 === 0 ? 'rgba(240, 249, 255, 0.9)' : 'rgba(186, 230, 253, 0.78)';
        ctx.fillRect(sx, sy, i % 3 === 0 ? 3 : 2, i % 3 === 0 ? 3 : 2);
      }
      return;
    }

    if (season === 'autumn') {
      // Crisp amber/crimson maple autumn leaves drifting on the breeze!
      const colors = ['rgba(249, 115, 22, 0.88)', 'rgba(245, 158, 11, 0.85)', 'rgba(220, 38, 38, 0.82)'];
      for (let i = 0; i < 20; i++) {
        const lx = Math.floor((i * 57 + now * (0.024 + (i % 3) * 0.006) + Math.sin(now / 600 + i) * 18) % RPG_W);
        const ly = Math.floor((i * 33 + now * (0.017 + (i % 2) * 0.008)) % (RPG_H - 36));
        ctx.fillStyle = colors[i % colors.length];
        ctx.fillRect(lx, ly, 3, 2);
        ctx.fillRect(lx + 1, ly + 1, 2, 2);
      }
      return;
    }

    if (season === 'spring' || scene === 'festival_plaza' || scene === 'street_east') {
      // Drifting pixel sakura petals in Spring or on East/Plaza cherry trees
      for (let i = 0; i < 16; i++) {
        const px = Math.floor((i * 53 + now * (0.018 + (i % 3) * 0.006) + Math.sin(now / 700 + i) * 14) % RPG_W);
        const py = Math.floor((i * 37 + now * (0.015 + (i % 2) * 0.008)) % (RPG_H - 40));
        ctx.fillStyle = i % 2 === 0 ? 'rgba(249, 168, 212, 0.85)' : 'rgba(253, 242, 248, 0.8)';
        ctx.fillRect(px, py, 3, 2);
        ctx.fillRect(px + 1, py + 1, 2, 2);
      }
      return;
    }
  }

  // Warm sunlit floating dust motes in cozy indoor spaces
  if (scene === 'home' || scene === 'starlight_cafe') {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 12; i++) {
      const mx = 70 + ((i * 49 + Math.round(Math.sin(now / 1600 + i) * 18)) % (RPG_W - 140));
      const my = 72 + ((i * 29 + Math.round(Math.cos(now / 1400 + i * 1.3) * 12)) % 175);
      const alpha = 0.16 + ((Math.sin(now / 700 + i * 1.9) + 1) / 2) * 0.28;
      ctx.fillStyle = `rgba(254, 243, 199, ${alpha.toFixed(2)})`;
      ctx.fillRect(mx, my, 2, 2);
    }
    ctx.restore();
  }

  // Subtle Octopath/Eastward cinematic edge vignette (draws eye to warm central stage)
  const vig = ctx.createRadialGradient(
    RPG_W / 2,
    RPG_H / 2,
    RPG_H * 0.42,
    RPG_W / 2,
    RPG_H / 2,
    RPG_W * 0.64
  );
  vig.addColorStop(0, 'rgba(4, 7, 18, 0)');
  vig.addColorStop(1, 'rgba(4, 7, 18, 0.28)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, RPG_W, RPG_H);
}

export function drawStreetMinimapRadar(
  ctx: CanvasRenderingContext2D,
  district: 'west' | 'east' | 'frontier',
  gs: GameState,
  camX: number,
  playerX: number,
  now: number
) {
  const list =
    district === 'west'
      ? WEST_COMPANIES
      : district === 'east'
      ? EAST_COMPANIES
      : FRONTIER_COMPANIES;

  const barW = 228;
  const barH = 22;
  const bx = Math.round((RPG_W - barW) / 2);
  const by = 28;

  ctx.fillStyle = 'rgba(8, 12, 26, 0.88)';
  ctx.fillRect(bx, by, barW, barH);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(bx, by, barW, barH);

  // Inner road rail
  const pad = 8;
  const railW = barW - pad * 2;
  const railX = bx + pad;
  const railY = by + Math.round(barH / 2);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(railX, railY - 1, railW, 2);

  // Active 640px camera viewport bracket
  const viewX = railX + Math.round((camX / STREET_WORLD_W) * railW);
  const viewW = Math.round((RPG_W / STREET_WORLD_W) * railW);
  ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
  ctx.fillRect(viewX, by + 3, viewW, barH - 6);
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.72)';
  ctx.lineWidth = 1;
  ctx.strokeRect(viewX, by + 3, viewW, barH - 6);

  // Building pins along the 960px boulevard
  list.forEach((c) => {
    const done = gs.completedAppTaskIds.includes(c.appTask.id);
    const mx = railX + Math.round((STREET_DOOR_X[c.id] / STREET_WORLD_W) * railW);
    const pulse = !done && Math.floor(now / 380) % 2 === 0;
    ctx.fillStyle = done ? '#34d399' : pulse ? '#fef08a' : '#f59e0b';
    ctx.fillRect(mx - 3, by + 5, 6, 5);
    ctx.fillStyle = '#090d1a';
    ctx.fillRect(mx - 1, by + 6, 2, 3);
  });

  // Live cyan player marker
  const px = railX + Math.round((Math.max(0, Math.min(STREET_WORLD_W, playerX)) / STREET_WORLD_W) * railW);
  ctx.fillStyle = '#22d3ee';
  ctx.fillRect(px - 2, railY + 2, 5, 5);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(px - 1, railY + 3, 3, 3);

  // Sleek Live AI Market News Ticker crawl directly underneath the minimap radar
  const tickerY = by + barH + 3;
  const tickerH = 17;
  ctx.fillStyle = 'rgba(7, 10, 22, 0.86)';
  ctx.fillRect(bx, tickerY, barW, tickerH);
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.42)';
  ctx.lineWidth = 1;
  ctx.strokeRect(bx + 0.5, tickerY + 0.5, barW - 1, tickerH - 1);

  const marketAssets = Object.values(gs.market?.companies ?? {});
  const sorted = [...marketAssets].sort((a, b) => b.weeklyChangePct - a.weeklyChangePct);
  const top = sorted[0];
  const bot = sorted[sorted.length - 1];
  const gpuSpot = Math.round((gs.market?.gpuSpotMultiplier ?? 1) * 100);
  const latestHeadline = gs.market?.chronicle?.[gs.market.chronicle.length - 1]?.headline;
  const computeIdx = Math.round(gs.market?.globalComputeIndex ?? 100);
  const crawlText = [
    top ? `领涨 ${top.ticker} ${top.weeklyChangePct >= 0 ? '+' : ''}${top.weeklyChangePct}%` : null,
    bot ? `回调 ${bot.ticker} ${bot.weeklyChangePct >= 0 ? '+' : ''}${bot.weeklyChangePct}%` : null,
    `GPU现货 ${gpuSpot}%`,
    `算力指数 ${computeIdx}`,
    latestHeadline ? `快讯: ${latestHeadline}` : null,
  ]
    .filter(Boolean)
    .join('   ◆   ');

  ctx.save();
  ctx.beginPath();
  ctx.rect(bx + 3, tickerY + 1, barW - 6, tickerH - 2);
  ctx.clip();
  ctx.font = '12px "FusionPixelZH", "Noto Sans SC", monospace';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  const textW = Math.ceil(ctx.measureText(crawlText).width) + 40;
  const offset = Math.floor((now / 36) % textW);
  ctx.fillStyle = '#fde68a';
  ctx.fillText(crawlText, bx + 4 - offset, tickerY + tickerH / 2 + 0.5);
  ctx.fillText(crawlText, bx + 4 - offset + textW, tickerY + tickerH / 2 + 0.5);
  ctx.restore();
}

export function drawBotEvolutionAura(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  footY: number,
  tier: 1 | 2 | 3,
  now: number
) {
  if (tier < 2) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const pulse = 0.45 + ((Math.sin(now / 320) + 1) / 2) * 0.45;
  ctx.strokeStyle =
    tier === 3
      ? `rgba(251, 191, 36, ${pulse.toFixed(2)})`
      : `rgba(56, 189, 248, ${pulse.toFixed(2)})`;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(Math.round(centerX - 15), Math.round(footY - 5), 30, 8);

  if (tier === 3) {
    // 3 orbiting golden starlight pixels around the Tier 3 Singularity Bot!
    for (let i = 0; i < 3; i++) {
      const ang = now / 520 + (i * Math.PI * 2) / 3;
      const ox = Math.round(centerX + Math.cos(ang) * 20);
      const oy = Math.round(footY - 26 + Math.sin(ang) * 10);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(ox - 1, oy - 1, 3, 3);
    }
  }
  ctx.restore();
}
