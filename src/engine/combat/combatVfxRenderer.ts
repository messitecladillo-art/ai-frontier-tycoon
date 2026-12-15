import type { CharacterSpriteId } from '@/engine/game/types';
import { drawPixelSprite, RPG_H, RPG_W } from '@/engine/world/rpgSceneRenderer';
import { EQUIPMENT_BY_ID, GEAR_RARITY_META } from './equipmentCatalog';
import { RPG_CLASSES, type RpgClassId } from './rpgClasses';
import type {
  BossLaserState,
  CombatantUnit,
  CombatProjectile,
  CombatSessionState,
  CombatSummon,
  CombatVfx,
  StyleRank,
  TelegraphCircle,
} from './actionCombatEngine';

export interface CombatArtAssets {
  bg?: HTMLImageElement;
  bg_mine?: HTMLImageElement;
  bg_library?: HTMLImageElement;
  bg_abyss?: HTMLImageElement;
  bg_tower?: HTMLImageElement;
  mob_miner_mech?: HTMLImageElement;
  mob_hallucination_mage?: HTMLImageElement;
  mob_neutral_drone?: HTMLImageElement;
  boss_oom_behemoth?: HTMLImageElement;
  boss_hallucination_lord?: HTMLImageElement;
  boss_paperclip_god?: HTMLImageElement;
  boss_singularity_mecha?: HTMLImageElement;
}

const STYLE_RANK_VISUAL: Record<
  StyleRank,
  { color: string; glow: string; subtitle: string; bonusPct: number; minScore: number; nextScore: number }
> = {
  D: { color: '#94a3b8', glow: '#64748b', subtitle: 'DRAFT', bonusPct: 0, minScore: 0, nextScore: 60 },
  C: { color: '#38bdf8', glow: '#0284c7', subtitle: 'COMPUTE', bonusPct: 4, minScore: 60, nextScore: 140 },
  B: { color: '#4ade80', glow: '#16a34a', subtitle: 'BRUTAL', bonusPct: 8, minScore: 140, nextScore: 240 },
  A: { color: '#c084fc', glow: '#9333ea', subtitle: 'ALIGNED', bonusPct: 12, minScore: 240, nextScore: 360 },
  S: { color: '#facc15', glow: '#ea580c', subtitle: 'SAVAGE!', bonusPct: 16, minScore: 360, nextScore: 490 },
  SS: { color: '#fb923c', glow: '#e11d48', subtitle: 'SINGULARITY!!', bonusPct: 20, minScore: 490, nextScore: 630 },
  SSS: { color: '#fb7185', glow: '#fde047', subtitle: 'SUPERCOMPUTING!!!', bonusPct: 25, minScore: 630, nextScore: 760 },
};

function seededRand(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

function isImgReady(img?: HTMLImageElement): img is HTMLImageElement {
  return Boolean(img && img.complete && img.naturalWidth > 0);
}

function resolveStageBackdrop(
  stageId: CombatSessionState['stage']['id'],
  art?: CombatArtAssets
): HTMLImageElement | undefined {
  if (!art) return undefined;
  if (stageId.startsWith('spire_f')) {
    const floor = Math.max(1, Number.parseInt(stageId.slice(7), 10) || 1);
    const cycle = [art.bg_mine, art.bg_library, art.bg_abyss, art.bg_tower];
    const picked = cycle[(floor - 1) % cycle.length];
    return isImgReady(picked) ? picked : art.bg;
  }
  switch (stageId) {
    case 'mine_huaqiangbei':
      return isImgReady(art.bg_mine) ? art.bg_mine : art.bg;
    case 'mist_library':
      return isImgReady(art.bg_library) ? art.bg_library : art.bg;
    case 'jailbreak_abyss':
      return isImgReady(art.bg_abyss) ? art.bg_abyss : art.bg;
    case 'singularity_tower':
      return isImgReady(art.bg_tower) ? art.bg_tower : art.bg;
    default:
      return art.bg;
  }
}

function resolveBossSprite(bossId: string, art?: CombatArtAssets): HTMLImageElement | undefined {
  if (!art) return undefined;
  if (bossId === 'boss_oom_behemoth' && isImgReady(art.boss_oom_behemoth)) {
    return art.boss_oom_behemoth;
  }
  if (bossId === 'boss_hallucination_lord' && isImgReady(art.boss_hallucination_lord)) {
    return art.boss_hallucination_lord;
  }
  if (bossId === 'boss_paperclip_god' && isImgReady(art.boss_paperclip_god)) {
    return art.boss_paperclip_god;
  }
  return art.boss_singularity_mecha;
}

function drawArenaBackdrop(
  ctx: CanvasRenderingContext2D,
  s: CombatSessionState,
  now: number,
  art?: CombatArtAssets
) {
  const bg = resolveStageBackdrop(s.stage.id, art);
  if (isImgReady(bg)) {
    ctx.drawImage(bg, 0, 0, RPG_W, RPG_H);
    // Subtle dungeon room mood tint
    ctx.save();
    ctx.fillStyle = s.stage.themeAccent;
    ctx.globalAlpha = s.roomIndex === 2 ? 0.11 : 0.06;
    ctx.fillRect(0, 0, RPG_W, RPG_H);
    ctx.restore();
  } else {
    // Rich procedural cathedral/cyber-floor fallback with depth grid
    const skyGrad = ctx.createLinearGradient(0, 0, 0, 146);
    skyGrad.addColorStop(0, '#070914');
    skyGrad.addColorStop(1, s.stage.themeBgTop);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, RPG_W, 146);

    const floorGrad = ctx.createLinearGradient(0, 142, 0, RPG_H);
    floorGrad.addColorStop(0, s.stage.themeBgFloor);
    floorGrad.addColorStop(1, '#090b16');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, 142, RPG_W, RPG_H - 142);

    // Subtle perspective combat lane grid
    ctx.save();
    ctx.strokeStyle = s.stage.themeAccent;
    ctx.globalAlpha = 0.12;
    ctx.lineWidth = 1;
    for (let row = 0; row < 6; row++) {
      const y = 148 + row * 34;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(RPG_W, y);
      ctx.stroke();
    }
    for (let col = -4; col <= 12; col++) {
      const topX = col * 64 + 16;
      const botX = (topX - RPG_W / 2) * 1.42 + RPG_W / 2;
      ctx.beginPath();
      ctx.moveTo(topX, 144);
      ctx.lineTo(botX, RPG_H);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Horizon plasma conduit strip separating back wall & walkable floor
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const conduitGrad = ctx.createLinearGradient(0, 140, RPG_W, 140);
  conduitGrad.addColorStop(0, 'rgba(255,255,255,0)');
  conduitGrad.addColorStop(0.5, s.stage.themeAccent);
  conduitGrad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = conduitGrad;
  ctx.globalAlpha = 0.25 + Math.sin(now / 360) * 0.08;
  ctx.fillRect(0, 140, RPG_W, 2);

  // Drifting ambient dungeon data/ember motes
  ctx.fillStyle = s.stage.themeAccent;
  for (let i = 0; i < 14; i++) {
    const mx = ((seededRand(i * 19 + s.roomIndex * 7) * RPG_W + now * (0.012 + (i % 3) * 0.006)) % RPG_W);
    const my = 46 + seededRand(i * 31 + 3) * 260 + Math.sin(now / 500 + i) * 7;
    const sz = i % 3 === 0 ? 2 : 1.5;
    ctx.globalAlpha = 0.18 + ((Math.sin(now / 260 + i * 2) + 1) / 2) * 0.28;
    ctx.fillRect(Math.round(mx), Math.round(my), sz, sz);
  }
  ctx.restore();

  // Boss Phase-2 Enrage crimson perimeter glow!
  const enragedBoss = s.units.find((u) => u.kind === 'boss' && u.bossPhase === 2 && u.hp > 0);
  if (enragedBoss) {
    const pulse = 0.14 + ((Math.sin(now / 150) + 1) / 2) * 0.14;
    ctx.save();
    const edgeGrad = ctx.createRadialGradient(RPG_W / 2, RPG_H / 2, 170, RPG_W / 2, RPG_H / 2, 370);
    edgeGrad.addColorStop(0, 'rgba(225, 29, 72, 0)');
    edgeGrad.addColorStop(1, `rgba(225, 29, 72, ${pulse.toFixed(3)})`);
    ctx.fillStyle = edgeGrad;
    ctx.fillRect(0, 0, RPG_W, RPG_H);
    ctx.restore();
  }
}

function drawGroundScorch(ctx: CanvasRenderingContext2D, fx: CombatVfx) {
  const r = fx.radius ?? 36;
  const ry = r * 0.52;
  const fade = Math.min(1, fx.life / Math.max(0.7, fx.maxLife * 0.35));
  const heat = Math.max(0, (fx.life / fx.maxLife - 0.35) / 0.65);
  const seedBase = fx.seed ?? fx.id;

  ctx.save();
  // Dark char crater pit
  ctx.globalAlpha = 0.72 * fade;
  const charGrad = ctx.createRadialGradient(fx.x, fx.y, r * 0.12, fx.x, fx.y, r);
  charGrad.addColorStop(0, 'rgba(4, 6, 12, 0.92)');
  charGrad.addColorStop(0.62, 'rgba(12, 10, 18, 0.68)');
  charGrad.addColorStop(1, 'rgba(12, 10, 18, 0)');
  ctx.fillStyle = charGrad;
  ctx.beginPath();
  ctx.ellipse(fx.x, fx.y, r, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  // Deterministic radial impact fracture lines
  const crackCount = 6;
  ctx.strokeStyle = 'rgba(2, 4, 10, 0.85)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < crackCount; i++) {
    const baseAng = (Math.PI * 2 * i) / crackCount + (seededRand(seedBase + i * 11) - 0.5) * 0.45;
    const len1 = r * (0.36 + seededRand(seedBase + i * 23) * 0.2);
    const len2 = r * (0.78 + seededRand(seedBase + i * 37) * 0.28);
    const bend = (seededRand(seedBase + i * 41) - 0.5) * 0.38;
    const mx = fx.x + Math.cos(baseAng + bend) * len1;
    const my = fx.y + Math.sin(baseAng + bend) * len1 * 0.52;
    const ex = fx.x + Math.cos(baseAng) * len2;
    const ey = fx.y + Math.sin(baseAng) * len2 * 0.52;

    ctx.beginPath();
    ctx.moveTo(fx.x, fx.y);
    ctx.lineTo(mx, my);
    ctx.lineTo(ex, ey);
    ctx.stroke();

    // Molten glowing veins inside fresh cracks
    if (heat > 0.05) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = heat * 0.72 * fade;
      ctx.strokeStyle = fx.color;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(fx.x, fx.y);
      ctx.lineTo(mx, my);
      ctx.lineTo(ex * 0.85 + fx.x * 0.15, ey * 0.85 + fx.y * 0.15);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Glowing scorched ember core
  if (heat > 0.02) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = heat * 0.45 * fade;
    ctx.fillStyle = fx.color;
    ctx.beginPath();
    ctx.ellipse(fx.x, fx.y, r * 0.46, ry * 0.46, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawTelegraphCircle(ctx: CanvasRenderingContext2D, tg: TelegraphCircle, now: number) {
  const pct = Math.max(0, Math.min(1, tg.elapsed / tg.duration));
  const ry = tg.radius * 0.62;
  ctx.save();
  // Outer translucent danger zone
  ctx.fillStyle = 'rgba(244, 63, 94, 0.16)';
  ctx.beginPath();
  ctx.ellipse(tg.x, tg.y, tg.radius, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  // Expanding inner detonation fill
  ctx.fillStyle = pct > 0.82 ? 'rgba(251, 113, 133, 0.52)' : 'rgba(244, 63, 94, 0.34)';
  ctx.beginPath();
  ctx.ellipse(tg.x, tg.y, tg.radius * pct, ry * pct, 0, 0, Math.PI * 2);
  ctx.fill();

  // Crisp outer ring & rotating dashed warning ring
  ctx.strokeStyle = pct > 0.8 ? '#fef08a' : '#fb7185';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(tg.x, tg.y, tg.radius, ry, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.setLineDash([6, 4]);
  ctx.lineDashOffset = -(now / 28);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(tg.x, tg.y, tg.radius * 0.86, ry * 0.86, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Center targeting crosshair
  ctx.strokeStyle = 'rgba(254, 240, 138, 0.85)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(tg.x - 8, tg.y);
  ctx.lineTo(tg.x + 8, tg.y);
  ctx.moveTo(tg.x, tg.y - 5);
  ctx.lineTo(tg.x, tg.y + 5);
  ctx.stroke();
  ctx.restore();
}

function drawBossLaser(
  ctx: CanvasRenderingContext2D,
  u: CombatantUnit,
  laser: BossLaserState,
  now: number
) {
  const isFiring = laser.elapsed >= laser.warnDuration;
  const ly = Math.round(laser.y);

  ctx.save();
  if (!isFiring) {
    const pct = Math.min(1, laser.elapsed / Math.max(0.01, laser.warnDuration));
    const pulse = 0.55 + Math.sin(now / 45) * 0.35;

    // Crimson warning lane across full width
    ctx.fillStyle = `rgba(244, 63, 94, ${(0.12 + pct * 0.18).toFixed(3)})`;
    ctx.fillRect(0, ly - 18, RPG_W, 36);

    // Top & bottom crisp rails
    ctx.strokeStyle = pct > 0.78 ? '#fef08a' : '#fb7185';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([8, 5]);
    ctx.lineDashOffset = -(now / 18);
    ctx.beginPath();
    ctx.moveTo(0, ly - 18);
    ctx.lineTo(RPG_W, ly - 18);
    ctx.moveTo(0, ly + 18);
    ctx.lineTo(RPG_W, ly + 18);
    ctx.stroke();

    // Central laser sightline shrinking into razor lock
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = '#ffffff';
    ctx.globalAlpha = pulse;
    ctx.lineWidth = 1 + pct * 2;
    ctx.beginPath();
    ctx.moveTo(0, ly);
    ctx.lineTo(RPG_W, ly);
    ctx.stroke();
    ctx.setLineDash([]);

    // Scrolling danger chevrons
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = '#fef08a';
    const scroll = (now * 0.14) % 44;
    for (let cx = -44 + scroll; cx < RPG_W + 44; cx += 44) {
      ctx.beginPath();
      ctx.moveTo(cx, ly - 6);
      ctx.lineTo(cx + 8, ly);
      ctx.lineTo(cx, ly + 6);
      ctx.lineTo(cx + 4, ly + 6);
      ctx.lineTo(cx + 12, ly);
      ctx.lineTo(cx + 4, ly - 6);
      ctx.closePath();
      ctx.fill();
    }

    // Emitter charge sphere on boss
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = laser.color;
    ctx.beginPath();
    ctx.arc(u.x, ly, 8 + pct * 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(u.x, ly, 4 + pct * 6, 0, Math.PI * 2);
    ctx.fill();

    // Clear dodge prompt
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 0.95;
    ctx.font = 'bold 12px "FusionPixelZH", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#050814';
    ctx.fillText('⚠ 毁灭激光扫射 · 按 W/S 上下躲避!', RPG_W / 2 + 1, ly - 23);
    ctx.fillStyle = '#fef08a';
    ctx.fillText('⚠ 毁灭激光扫射 · 按 W/S 上下躲避!', RPG_W / 2, ly - 24);
  } else {
    const fireP = Math.min(1, (laser.elapsed - laser.warnDuration) / Math.max(0.01, laser.fireDuration));
    const widthScale = fireP > 0.8 ? (1 - fireP) / 0.2 : 1;
    const outerH = Math.max(4, 46 * widthScale + Math.sin(now / 22) * 4);
    const midH = Math.max(3, 22 * widthScale);
    const coreH = Math.max(2, 9 * widthScale);

    ctx.globalCompositeOperation = 'lighter';
    // Outer fiery plasma bloom
    const grad = ctx.createLinearGradient(0, ly - outerH / 2, 0, ly + outerH / 2);
    grad.addColorStop(0, 'rgba(244, 63, 94, 0)');
    grad.addColorStop(0.5, laser.color);
    grad.addColorStop(1, 'rgba(244, 63, 94, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, Math.round(ly - outerH / 2), RPG_W, Math.round(outerH));

    // Mid crimson-magenta energy core
    ctx.fillStyle = '#fb7185';
    ctx.globalAlpha = 0.9;
    ctx.fillRect(0, Math.round(ly - midH / 2), RPG_W, Math.round(midH));

    // Blazing white-hot plasma center
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 1;
    ctx.fillRect(0, Math.round(ly - coreH / 2), RPG_W, Math.round(coreH));

    // Crackling plasma wave ripples along beam
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let x = 0; x <= RPG_W; x += 24) {
      const wave = Math.sin(x * 0.055 + now / 28) * (midH * 0.55);
      if (x === 0) ctx.moveTo(x, ly + wave);
      else ctx.lineTo(x, ly + wave);
    }
    ctx.stroke();

    // Blazing muzzle burst at boss
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(u.x, ly, 18 * widthScale, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawRotatingMagicCircle(ctx: CanvasRenderingContext2D, fx: CombatVfx, now: number) {
  const r = fx.radius ?? 96;
  const ry = r * 0.56;
  const fade = Math.min(1, fx.life / 0.45);
  const spin1 = now / 240;
  const spin2 = -now / 360;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = fade;

  if (fx.kind === 'vortex') {
    // Singularity inner gravity well
    const well = ctx.createRadialGradient(fx.x, fx.y, 4, fx.x, fx.y, r);
    well.addColorStop(0, 'rgba(255, 255, 255, 0.55)');
    well.addColorStop(0.35, fx.color);
    well.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.globalAlpha = 0.34 * fade;
    ctx.fillStyle = well;
    ctx.beginPath();
    ctx.ellipse(fx.x, fx.y, r, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    // Outer pulsing rune ring
    ctx.globalAlpha = 0.88 * fade;
    ctx.strokeStyle = fx.color;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(fx.x, fx.y, r * (0.94 + Math.sin(now / 110) * 0.05), ry * (0.94 + Math.sin(now / 110) * 0.05), 0, 0, Math.PI * 2);
    ctx.stroke();

    // Counter-rotating dashed middle ring
    ctx.setLineDash([7, 5]);
    ctx.lineDashOffset = now / 16;
    ctx.strokeStyle = fx.color2 ?? '#fde047';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(fx.x, fx.y, r * 0.78, ry * 0.78, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Rotating hexagram polygon + counter-rotating inner triangle
    ctx.strokeStyle = fx.color2 ?? '#fde047';
    ctx.lineWidth = 1.6;
    for (let t = 0; t < 2; t++) {
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const a = (t === 0 ? spin1 : spin2) + t * Math.PI + (i * Math.PI * 2) / 3;
        const px = fx.x + Math.cos(a) * r * 0.7;
        const py = fx.y + Math.sin(a) * ry * 0.7;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }

    // Inward-pulling spiral energy filaments
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.1;
    for (let i = 0; i < 6; i++) {
      const a = spin1 * 1.4 + (i * Math.PI * 2) / 6;
      const sx = fx.x + Math.cos(a) * r * 0.88;
      const sy = fx.y + Math.sin(a) * ry * 0.88;
      const ex = fx.x + Math.cos(a + 0.55) * r * 0.25;
      const ey = fx.y + Math.sin(a + 0.55) * ry * 0.25;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
    }
  } else {
    // Paladin Alignment Sanctuary Grand Multi-Ring Hexagram
    ctx.strokeStyle = fx.color;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(fx.x, fx.y, r, ry, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = fx.color2 ?? '#38bdf8';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(fx.x, fx.y, r * 0.88, ry * 0.88, 0, 0, Math.PI * 2);
    ctx.stroke();

    // 12 Radiant compass ticks on perimeter
    for (let i = 0; i < 12; i++) {
      const a = spin2 * 0.5 + (i * Math.PI * 2) / 12;
      ctx.beginPath();
      ctx.moveTo(fx.x + Math.cos(a) * r * 0.88, fx.y + Math.sin(a) * ry * 0.88);
      ctx.lineTo(fx.x + Math.cos(a) * r, fx.y + Math.sin(a) * ry);
      ctx.stroke();
    }

    // Sacred counter-rotating Star of Alignment
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2;
    for (let tri = 0; tri < 2; tri++) {
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const a = spin1 * 0.7 + tri * Math.PI + (i * Math.PI * 2) / 3;
        const px = fx.x + Math.cos(a) * r * 0.84;
        const py = fx.y + Math.sin(a) * ry * 0.84;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }

    // Inner sanctum ring
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(fx.x, fx.y, r * 0.36, ry * 0.36, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawDungeonGoGate(ctx: CanvasRenderingContext2D, s: CombatSessionState, now: number) {
  if (!s.goGateOpen) return;
  const isBossNext = s.roomIndex + 1 >= s.stage.waves.length;
  const primary = isBossNext ? '#f43f5e' : '#22d3ee';
  const secondary = isBossNext ? '#fde047' : '#a3e635';
  const pulse = 0.7 + Math.sin(now / 150) * 0.3;

  // 1. Dimensional Portal Arch on Right Wall Boundary
  const gateX = RPG_W - 24;
  const gateY = 236;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // Glowing floor threshold ellipse
  ctx.fillStyle = primary;
  ctx.globalAlpha = 0.25 * pulse;
  ctx.beginPath();
  ctx.ellipse(gateX - 18, gateY + 12, 34, 48, 0, 0, Math.PI * 2);
  ctx.fill();

  // Vertical swirling energy portal curtain
  const portalGrad = ctx.createLinearGradient(gateX - 30, gateY, RPG_W, gateY);
  portalGrad.addColorStop(0, 'rgba(255,255,255,0)');
  portalGrad.addColorStop(0.55, primary);
  portalGrad.addColorStop(1, secondary);
  ctx.fillStyle = portalGrad;
  ctx.globalAlpha = 0.68 * pulse;
  ctx.fillRect(gateX - 28, 152, 52, 168);

  // Swirling portal elliptical rings
  ctx.strokeStyle = secondary;
  ctx.lineWidth = 2.2;
  ctx.globalAlpha = 0.9 * pulse;
  ctx.beginPath();
  ctx.ellipse(gateX - 6, gateY, 16 + Math.sin(now / 120) * 3, 66, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(gateX - 4, gateY, 9, 46, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Rising portal sparkle streaks
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 8; i++) {
    const py = 310 - ((now * 0.08 + i * 24) % 154);
    const px = gateX - 20 + seededRand(i * 17) * 26;
    ctx.globalAlpha = 0.85;
    ctx.fillRect(Math.round(px), Math.round(py), 2, 6);
  }
  ctx.restore();

  // 2. Classic DNF Flashing Arcade "GO ➔" / "BOSS ➔" Floating Banner!
  const bobX = Math.round(Math.sin(now / 140) * 8);
  const bx = RPG_W - 118 + bobX;
  const by = 114;

  ctx.save();
  // Dark skewed plate
  ctx.fillStyle = 'rgba(6, 10, 22, 0.86)';
  ctx.beginPath();
  ctx.moveTo(bx - 42, by - 16);
  ctx.lineTo(bx + 44, by - 16);
  ctx.lineTo(bx + 56, by);
  ctx.lineTo(bx + 44, by + 16);
  ctx.lineTo(bx - 42, by + 16);
  ctx.lineTo(bx - 34, by);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = primary;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Triple animated trailing chevrons
  for (let i = 0; i < 3; i++) {
    const stepAlpha = ((Math.floor(now / 140) + i) % 3 === 0) ? 1 : 0.35;
    ctx.fillStyle = secondary;
    ctx.globalAlpha = stepAlpha;
    const cx = bx + 26 + i * 7;
    ctx.beginPath();
    ctx.moveTo(cx, by - 7);
    ctx.lineTo(cx + 6, by);
    ctx.lineTo(cx, by + 7);
    ctx.lineTo(cx + 3, by + 7);
    ctx.lineTo(cx + 9, by);
    ctx.lineTo(cx + 3, by - 7);
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.font = 'bold 14px "Silkscreen", "FusionPixelZH", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#040712';
  ctx.fillText(isBossNext ? 'BOSS' : 'GO!', bx - 26, by + 1);
  ctx.fillStyle = secondary;
  ctx.fillText(isBossNext ? 'BOSS' : 'GO!', bx - 27, by);

  ctx.font = '11px "FusionPixelZH", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(241, 245, 249, 0.92)';
  ctx.fillText('向右进门 / 按F', bx + 4, by + 26);
  ctx.restore();
}

function drawHeroInHandWeapon(
  ctx: CanvasRenderingContext2D,
  s: CombatSessionState,
  now: number
) {
  const cls = RPG_CLASSES[s.profile.classId];
  const dir = s.facing === 0 ? 1 : -1;
  const wColor = s.weaponColor || cls.accentColor;
  const wColor2 = cls.secondaryColor;
  const bob = Math.sin(now / 150) * 1.5;
  const attacking = s.attackAnimSec > 0 && s.attackAnimMaxSec > 0;
  const swingT = attacking ? Math.min(1, 1 - s.attackAnimSec / s.attackAnimMaxSec) : 0;
  const handX = Math.round(s.px + dir * 10);
  const handY = Math.round(s.py - 24 + bob);

  ctx.save();

  if (s.profile.classId === 'compute_blademaster') {
    // Glowing Emerald-Cyan Liquid-Cooled Energy Katana / Greatsword!
    let localAngle = -0.75; // ready shoulder angle
    let scaleLen = 1.0;
    if (attacking) {
      const ease = 1 - Math.pow(1 - swingT, 3);
      if (s.weaponSwingKind === 'down') {
        localAngle = -2.25 + ease * 3.45;
      } else if (s.weaponSwingKind === 'up') {
        localAngle = 1.25 - ease * 3.35;
      } else if (s.weaponSwingKind === 'cross') {
        localAngle = swingT < 0.5 ? -2.0 + swingT * 6.2 : 1.1 - (swingT - 0.5) * 6.2;
        scaleLen = 1.15;
      } else {
        // Heavy finisher / ground slam massive cleave
        localAngle = -2.55 + ease * 3.9;
        scaleLen = 1.38;
      }
    }

    ctx.translate(handX, handY);
    ctx.scale(dir, 1);
    ctx.rotate(localAngle);

    // Motion smear wedge behind blade during active swing!
    if (attacking) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = (1 - swingT) * 0.55;
      ctx.fillStyle = wColor;
      ctx.beginPath();
      ctx.moveTo(8, 0);
      ctx.lineTo(34 * scaleLen, -14);
      ctx.lineTo(36 * scaleLen, 3);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Dark titanium grip & pommel
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-8, -2, 10, 4);
    ctx.fillStyle = wColor2;
    ctx.fillRect(-9, -2, 2, 4);
    // Glowing crossguard
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(1, -6, 4, 12);
    ctx.fillStyle = wColor;
    ctx.fillRect(2, -4, 2, 8);

    // Additive plasma blade aura
    const bladeLen = Math.round(28 * scaleLen);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = wColor;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.moveTo(5, -4);
    ctx.lineTo(5 + bladeLen, -3);
    ctx.lineTo(11 + bladeLen, 0);
    ctx.lineTo(5 + bladeLen, 4);
    ctx.lineTo(5, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Solid pixel energy katana blade + white bevel spine
    ctx.fillStyle = wColor;
    ctx.beginPath();
    ctx.moveTo(5, -2.5);
    ctx.lineTo(4 + bladeLen, -2);
    ctx.lineTo(9 + bladeLen, 0);
    ctx.lineTo(4 + bladeLen, 2.5);
    ctx.lineTo(5, 2.5);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(6, -1, bladeLen - 1, 1.5);
  } else if (s.profile.classId === 'prompt_archmage') {
    // Floating Runic Starlight Staff with spinning crystal orb & cast runes!
    const floatX = Math.round(s.px + dir * (attacking ? 20 : 15));
    const floatY = Math.round(s.py - 28 + Math.sin(now / 180) * 3.5);
    const tilt = attacking ? dir * (0.28 + Math.sin(swingT * Math.PI) * 0.42) : dir * 0.1;

    ctx.translate(floatX, floatY);
    ctx.rotate(tilt);

    // Ornate obsidian-gold staff shaft
    ctx.fillStyle = '#1e1b4b';
    ctx.fillRect(-2, -12, 4, 34);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(-3, -13, 6, 3);
    ctx.fillRect(-3, 18, 6, 3);

    // Crescent starlight cradle
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, -18, 7, 0.25 * Math.PI, 0.75 * Math.PI, true);
    ctx.stroke();

    // Spinning crystal orb & runic ring
    const orbSpin = now / 220;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = wColor;
    ctx.globalAlpha = attacking ? 0.95 : 0.65;
    ctx.beginPath();
    ctx.arc(0, -19, attacking ? 9 : 6.5, 0, Math.PI * 2);
    ctx.fill();

    // Spinning mini diamond crystal
    ctx.translate(0, -19);
    ctx.rotate(orbSpin);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-2.5, -2.5, 5, 5);

    // Orbiting arcane runes
    ctx.strokeStyle = wColor2;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 4, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (s.profile.classId === 'agent_summoner') {
    // Dual Holo-Command Gauntlets + Holographic Targeting HUD!
    const gx = Math.round(s.px + dir * 11);
    const gy = Math.round(s.py - 24 + bob);

    // Rear gauntlet glow
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(Math.round(s.px - dir * 12) - 3, gy - 3, 6, 7);
    ctx.fillStyle = wColor2;
    ctx.fillRect(Math.round(s.px - dir * 12) - 2, gy - 2, 4, 3);

    // Front command gauntlet
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(gx - 4, gy - 4, 8, 8);
    ctx.fillStyle = wColor;
    ctx.fillRect(gx - 3, gy - 3, 6, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(gx - 1, gy - 2, 2, 2);

    // Projecting Holographic Targeting HUD Ring in front of hand!
    const hudX = gx + dir * (attacking ? 18 : 13);
    const hudY = gy - 2;
    const rad = attacking ? 11 + Math.sin(swingT * Math.PI) * 5 : 8.5;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.translate(hudX, hudY);
    ctx.rotate(now / 320);
    ctx.strokeStyle = wColor;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(0, 0, rad, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Corner holo-lock brackets
    ctx.strokeStyle = wColor2;
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (rad - 3), Math.sin(a) * (rad - 3));
      ctx.lineTo(Math.cos(a) * (rad + 2), Math.sin(a) * (rad + 2));
      ctx.stroke();
    }
    if (attacking) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else {
    // Alignment Paladin: Radiant Golden Aegis Tower Shield + RLHF Heavy War Hammer!
    // 1. War Hammer swing behind/over hero
    let hammerAngle = -1.1;
    if (attacking) {
      const ease = 1 - Math.pow(1 - swingT, 2.4);
      hammerAngle = s.weaponSwingKind === 'up' ? 1.15 - ease * 2.85 : -2.2 + ease * 3.55;
    }
    ctx.save();
    ctx.translate(Math.round(s.px - dir * 2), Math.round(s.py - 25 + bob));
    ctx.scale(dir, 1);
    ctx.rotate(hammerAngle);
    // Haft
    ctx.fillStyle = '#78350f';
    ctx.fillRect(-3, -2, 24, 4);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(15, -3, 4, 6);
    // Heavy chamfered war hammer head
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(19, -9, 12, 18);
    ctx.fillStyle = wColor;
    ctx.fillRect(20, -8, 10, 16);
    ctx.fillStyle = '#fef9c3';
    ctx.fillRect(22, -6, 6, 12);
    ctx.fillStyle = wColor2;
    ctx.fillRect(24, -4, 2, 8);
    ctx.restore();

    // 2. Radiant Golden Aegis Tower Shield held forward
    const sx = Math.round(s.px + dir * (attacking ? 15 : 12));
    const sy = Math.round(s.py - 24 + bob);
    const shieldBoost = s.shield > 0 ? 1.12 : 1;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(shieldBoost, shieldBoost);
    // Shield outer radiant aura
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = '#fbbf24';
    ctx.globalAlpha = s.shield > 0 ? 0.52 : 0.25;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(9, -10);
    ctx.lineTo(8, 5);
    ctx.lineTo(0, 14);
    ctx.lineTo(-8, 5);
    ctx.lineTo(-9, -10);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Tower shield plate
    ctx.fillStyle = '#451a03';
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(7, -9);
    ctx.lineTo(6, 4);
    ctx.lineTo(0, 12);
    ctx.lineTo(-6, 4);
    ctx.lineTo(-7, -9);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(5.5, -7.5);
    ctx.lineTo(4.8, 3);
    ctx.lineTo(0, 10);
    ctx.lineTo(-4.8, 3);
    ctx.lineTo(-5.5, -7.5);
    ctx.closePath();
    ctx.fill();

    // Radiant alignment cross emblem
    ctx.fillStyle = '#fef9c3';
    ctx.fillRect(-1, -7, 2, 13);
    ctx.fillRect(-4, -3, 8, 2);
    ctx.restore();
  }

  ctx.restore();
}

function drawDetailedMob(
  ctx: CanvasRenderingContext2D,
  u: CombatantUnit,
  now: number,
  stageBossId: string,
  art?: CombatArtAssets
) {
  const sx = Math.round(u.x);
  const sy = Math.round(u.y - u.z);
  const bob = Math.round(Math.sin(now / 180 + u.x * 0.04) * 2.5);

  // Ground contact shadow stays anchored on arena floor y (shrinks gently when juggled airborne!)
  const airScale = Math.max(0.55, 1 - u.z / 210);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
  ctx.beginPath();
  ctx.ellipse(sx, Math.round(u.y) - 1, u.radius * 1.15 * airScale, 6 * airScale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Boss Phase-2 pulsing crimson-gold enrage ground aura
  if (u.kind === 'boss' && u.bossPhase === 2) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const pulse = 0.72 + Math.sin(now / 90) * 0.28;
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 2.5;
    ctx.globalAlpha = 0.85 * pulse;
    ctx.beginPath();
    ctx.ellipse(sx, Math.round(u.y), u.radius * 1.65, 14, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(sx, Math.round(u.y), u.radius * 1.28, 10, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Neutral Rescue Target glowing emerald-gold protection ring
  if (u.allegiance === 'neutral' && u.isRescueTarget) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.ellipse(sx, Math.round(u.y), 24, 10, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  const img =
    u.kind === 'boss'
      ? resolveBossSprite(stageBossId, art)
      : u.kind === 'neutral_unit'
      ? art?.mob_neutral_drone
      : u.kind === 'hallucination_tome' || u.kind === 'poison_spider' || u.kind === 'voice_assassin'
      ? art?.mob_hallucination_mage
      : art?.mob_miner_mech;

  const targetH = u.kind === 'boss' ? 118 : u.kind === 'neutral_unit' ? 46 : 58;
  let topY: number;

  if (isImgReady(img)) {
    const aspect = img.naturalWidth / img.naturalHeight;
    const drawW = Math.round(targetH * aspect);
    const drawH = targetH;
    topY = sy - drawH + bob;

    ctx.save();
    const flipX = u.kind === 'neutral_unit' ? u.facing === 1 : u.facing === 0;
    ctx.translate(sx, Math.round(sy - drawH / 2 + bob));
    if (flipX) ctx.scale(-1, 1);

    // Subtle squash/lean during melee windup charge!
    if ((u.windupSec ?? 0) > 0) {
      ctx.scale(1.06, 0.94);
    }
    ctx.drawImage(img, Math.round(-drawW / 2), Math.round(-drawH / 2), drawW, drawH);

    // Crisp additive white hit-flash, amber windup flash, or Boss BREAK golden shimmer!
    if (u.hitFlashSec > 0) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.7;
      ctx.drawImage(img, Math.round(-drawW / 2), Math.round(-drawH / 2), drawW, drawH);
    } else if ((u.windupSec ?? 0) > 0 && Math.floor(now / 65) % 2 === 0) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.42;
      ctx.drawImage(img, Math.round(-drawW / 2), Math.round(-drawH / 2), drawW, drawH);
    }
    ctx.restore();

    if (u.allegiance === 'provoked') {
      ctx.save();
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(sx, Math.round(u.y) - 1, u.radius * 1.35, 8, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  } else {
    const bodyFill = u.hitFlashSec > 0 ? '#ffffff' : (u.windupSec ?? 0) > 0 ? '#fbbf24' : u.color;
    const r = u.radius;
    ctx.fillStyle = '#090d1a';
    ctx.fillRect(sx - r - 1, sy - r * 2 - 4 + bob, r * 2 + 2, r * 2 + 4);
    ctx.fillStyle = bodyFill;
    ctx.fillRect(sx - r + 1, sy - r * 2 - 2 + bob, r * 2 - 2, r * 2);
    topY = sy - r * 2 - 6 + bob;
  }

  // Melee Windup Amber Telegraph Badge (`!`)
  if ((u.windupSec ?? 0) > 0) {
    ctx.save();
    ctx.fillStyle = '#050814';
    ctx.beginPath();
    ctx.arc(sx, topY - 22, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.font = 'bold 13px "Silkscreen", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fef08a';
    ctx.fillText('!', sx, topY - 21);
    ctx.restore();
  }

  // Allegiance + HP Bar cleanly above sprite head
  const bw = u.kind === 'boss' ? 92 : 38;
  const by = Math.round(topY - 9);
  ctx.fillStyle = 'rgba(7, 10, 22, 0.9)';
  ctx.fillRect(sx - bw / 2 - 1, by - 1, bw + 2, 6);
  const ratio = Math.max(0, u.hp / u.maxHp);
  ctx.fillStyle =
    u.allegiance === 'neutral'
      ? '#facc15'
      : u.kind === 'boss'
      ? u.bossPhase === 2
        ? '#e11d48'
        : '#f43f5e'
      : '#fb923c';
  ctx.fillRect(sx - bw / 2, by, Math.round(bw * ratio), 4);

  // Mini Boss Stagger/Break Bar directly below Boss overhead HP bar
  if (u.kind === 'boss' && u.bossMaxStagger) {
    const syBar = by + 6;
    ctx.fillStyle = 'rgba(7, 10, 22, 0.9)';
    ctx.fillRect(sx - bw / 2 - 1, syBar - 1, bw + 2, 4);
    if ((u.bossBreakSec ?? 0) > 0) {
      const brRatio = Math.max(0, (u.bossBreakSec ?? 0) / 2.6);
      ctx.fillStyle = Math.floor(now / 80) % 2 === 0 ? '#22d3ee' : '#fde047';
      ctx.fillRect(sx - bw / 2, syBar, Math.round(bw * brRatio), 2);
    } else {
      const stRatio = Math.max(0, Math.min(1, (u.bossStagger ?? 0) / u.bossMaxStagger));
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(sx - bw / 2, syBar, Math.round(bw * stRatio), 2);
    }
  }

  if (u.allegiance === 'neutral' || u.kind === 'boss') {
    const tag =
      u.allegiance === 'neutral'
        ? u.isRescueTarget
          ? '◆ 营救目标'
          : '◆ 中立单位'
        : u.bossPhase === 2
        ? `🔥 ${u.name}`
        : u.name;
    ctx.font = '12px "FusionPixelZH", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(4,7,18,0.88)';
    ctx.fillText(tag, sx + 1, by - 5);
    ctx.fillStyle =
      u.allegiance === 'neutral'
        ? u.isRescueTarget
          ? '#6ee7b7'
          : '#fef08a'
        : u.bossPhase === 2
        ? '#fde047'
        : '#fda4af';
    ctx.fillText(tag, sx, by - 6);
  }

  if ((u.bossBreakSec ?? 0) > 0) {
    ctx.font = 'bold 12px "FusionPixelZH", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#040712';
    ctx.fillText('💥 BREAK 1.5x!', sx + 1, by - 19);
    ctx.fillStyle = '#22d3ee';
    ctx.fillText('💥 BREAK 1.5x!', sx, by - 20);
  } else if (u.stunSec > 0) {
    ctx.font = '12px "FusionPixelZH", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fde047';
    ctx.fillText('★ 眩晕', sx, by - 19);
  }
}

function drawDetailedSummon(ctx: CanvasRenderingContext2D, sm: CombatSummon, now: number) {
  const sx = Math.round(sm.x);
  const sy = Math.round(sm.y);

  if (sm.kind === 'turret') {
    // Ground contact shadow & glowing holo-pad
    ctx.save();
    ctx.fillStyle = 'rgba(2, 6, 16, 0.55)';
    ctx.beginPath();
    ctx.ellipse(sx, sy + 1, 14, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = sm.color;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(sx, sy + 1, 13, 4.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Metallic 3-leg tripod base
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 10);
    ctx.lineTo(sx - 10, sy + 1);
    ctx.moveTo(sx, sy - 10);
    ctx.lineTo(sx + 10, sy + 1);
    ctx.moveTo(sx, sy - 10);
    ctx.lineTo(sx, sy + 3);
    ctx.stroke();

    // Armored chassis pedestal
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(sx - 9, sy - 23, 18, 14);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(sx - 7, sy - 21, 14, 10);

    // Pulsing cyber reactor core
    const pulse = 0.72 + Math.sin(now / 110 + sm.id) * 0.28;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = sm.color;
    ctx.globalAlpha = pulse;
    ctx.beginPath();
    ctx.arc(sx, sy - 16, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(sx, sy - 16, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Rotating Cyber Aiming Barrel!
    const aim = sm.angle ?? 0;
    ctx.save();
    ctx.translate(sx, sy - 17);
    ctx.rotate(aim);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(2, -4, 15, 8);
    ctx.fillStyle = '#475569';
    ctx.fillRect(3, -3, 13, 6);
    ctx.fillStyle = sm.color;
    ctx.fillRect(6, -1, 10, 2);

    // Blazing muzzle flash on shot!
    if ((sm.muzzleFlashSec ?? 0) > 0) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = sm.color;
      ctx.beginPath();
      ctx.arc(18, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(18, 0, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Remaining lifetime bar
    const lr = Math.max(0, sm.life / sm.maxLife);
    ctx.fillStyle = 'rgba(7, 10, 22, 0.8)';
    ctx.fillRect(sx - 10, sy + 5, 20, 3);
    ctx.fillStyle = sm.color;
    ctx.fillRect(sx - 10, sy + 5, Math.round(20 * lr), 2);
  } else if (sm.kind === 'butterfly') {
    // Detailed 32-bit Animated Neon Multimodal Butterfly!
    const flap = Math.sin(now / 42 + sm.id * 1.9);
    const wingSpread = 0.35 + Math.abs(flap) * 0.65;
    const tilt = Math.atan2(sm.vy, sm.vx) * 0.25;

    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(tilt);
    ctx.globalCompositeOperation = 'lighter';

    // Dual upper & lower scalloped neon gradient wings (left & right)
    for (const side of [-1, 1]) {
      const wx = side * 9 * wingSpread;
      // Upper wing
      const grad = ctx.createLinearGradient(0, 0, wx, -8);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.4, sm.color);
      grad.addColorStop(1, sm.accent);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, -1);
      ctx.quadraticCurveTo(wx * 1.25, -10, wx, -1);
      ctx.quadraticCurveTo(wx * 0.7, 2, 0, 1);
      ctx.closePath();
      ctx.fill();

      // Lower wing
      ctx.fillStyle = sm.accent;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.moveTo(0, 1);
      ctx.quadraticCurveTo(wx * 0.9, 8, wx * 0.55, 6);
      ctx.quadraticCurveTo(wx * 0.25, 4, 0, 3);
      ctx.closePath();
      ctx.fill();
    }

    // Glowing white thorax core
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-1, -4, 2, 8);
    ctx.restore();
  } else {
    // Aerial Neutral Faction Orbital Support Drone!
    const hover = Math.sin(now / 95 + sm.id) * 3;
    const dy = Math.round(sy + hover);
    ctx.save();
    // Thruster glow plumes
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = sm.accent;
    ctx.globalAlpha = 0.75;
    ctx.beginPath();
    ctx.moveTo(sx - 9, dy + 6);
    ctx.lineTo(sx - 6, dy + 16 + (now % 4));
    ctx.lineTo(sx - 3, dy + 6);
    ctx.moveTo(sx + 3, dy + 6);
    ctx.lineTo(sx + 6, dy + 16 + ((now + 2) % 4));
    ctx.lineTo(sx + 9, dy + 6);
    ctx.fill();

    // Drone hull
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(sx - 18, dy);
    ctx.lineTo(sx - 7, dy - 7);
    ctx.lineTo(sx + 10, dy - 7);
    ctx.lineTo(sx + 20, dy + 1);
    ctx.lineTo(sx + 8, dy + 7);
    ctx.lineTo(sx - 10, dy + 7);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = sm.color;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Glowing cockpit visor
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx + 3, dy - 3, 9, 4);
    ctx.fillStyle = sm.color;
    ctx.fillRect(sx - 8, dy - 2, 8, 3);
    ctx.restore();
  }
}

function drawTaperedSlashRibbon(ctx: CanvasRenderingContext2D, fx: CombatVfx) {
  const r = fx.radius ?? 44;
  const p = 1 - fx.life / fx.maxLife;
  const fade = Math.max(0, 1 - p * p);
  const dir = fx.facing === 0 ? 1 : -1;
  const baseAngle = (dir === 1 ? 0 : Math.PI) + (fx.angle ?? 0);
  const sweep = 2.25;
  const startAng = baseAngle - sweep * 0.5;
  const endAng = baseAngle + sweep * 0.5;
  const maxThick = (fx.thickness ?? 16) * (1.12 - p * 0.45);
  const steps = 14;

  const drawRibbonPass = (thickMul: number, radOffset: number, fillStyle: string, alpha: number) => {
    const outerPts: Array<[number, number]> = [];
    const innerPts: Array<[number, number]> = [];
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const a = startAng + (endAng - startAng) * u;
      // Smooth sine taper -> razor tips at both ends, aggressive thick belly!
      const taper = Math.pow(Math.sin(u * Math.PI), 0.72);
      const t = maxThick * thickMul * taper;
      const rOut = r + radOffset + t * 0.45;
      const rIn = Math.max(6, r + radOffset - t * 0.65);
      outerPts.push([fx.x + Math.cos(a) * rOut, fx.y + Math.sin(a) * rOut * 0.78]);
      innerPts.push([fx.x + Math.cos(a) * rIn, fx.y + Math.sin(a) * rIn * 0.78]);
    }

    ctx.globalAlpha = alpha * fade;
    ctx.fillStyle = fillStyle;
    ctx.beginPath();
    ctx.moveTo(outerPts[0][0], outerPts[0][1]);
    for (let i = 1; i < outerPts.length; i++) {
      ctx.lineTo(outerPts[i][0], outerPts[i][1]);
    }
    for (let i = innerPts.length - 1; i >= 0; i--) {
      ctx.lineTo(innerPts[i][0], innerPts[i][1]);
    }
    ctx.closePath();
    ctx.fill();
  };

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  // Pass 1: Soft wide outer plasma bloom
  drawRibbonPass(1.85, 2, fx.color, 0.36);
  // Pass 2: Vivid tapered main energy ribbon
  drawRibbonPass(1.0, 0, fx.color, 0.88);
  // Pass 3: Secondary plasma highlight
  drawRibbonPass(0.58, 1.5, fx.color2 ?? '#ffffff', 0.82);
  // Pass 4: Blazing white-hot razor edge core
  drawRibbonPass(0.28, 3, '#ffffff', 0.96);

  // Trailing kinetic sparks along leading blade rim
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.4;
  ctx.globalAlpha = 0.85 * fade;
  for (let i = 0; i < 4; i++) {
    const u = 0.2 + i * 0.2;
    const a = startAng + (endAng - startAng) * u;
    const sx = fx.x + Math.cos(a) * (r + 5);
    const sy = fx.y + Math.sin(a) * (r + 5) * 0.78;
    const tang = a + (dir === 1 ? Math.PI / 2 : -Math.PI / 2);
    const len = 8 + (1 - p) * 10;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + Math.cos(tang) * len, sy + Math.sin(tang) * len * 0.78);
    ctx.stroke();
  }
  ctx.restore();
}

function drawFractalLightning(ctx: CanvasRenderingContext2D, fx: CombatVfx, now: number) {
  if (fx.x2 === undefined || fx.y2 === undefined) return;
  const p = 1 - fx.life / fx.maxLife;
  const alpha = Math.max(0, 1 - p);
  const segs = 6;
  const tickSeed = fx.id * 37 + Math.floor(now / 45) * 17;

  const dx = fx.x2 - fx.x;
  const dy = fx.y2 - fx.y;
  const dist = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy / dist;
  const ny = dx / dist;

  const pts: Array<[number, number]> = [[fx.x, fx.y]];
  for (let i = 1; i < segs; i++) {
    const t = i / segs;
    const jitter = (seededRand(tickSeed + i * 13) - 0.5) * Math.min(34, dist * 0.28);
    pts.push([fx.x + dx * t + nx * jitter, fx.y + dy * t + ny * jitter]);
  }
  pts.push([fx.x2, fx.y2]);

  // Generate 2 glowing fractal side forks off vertices 2 and 4
  const forks: Array<Array<[number, number]>> = [];
  for (const idx of [2, 4]) {
    const [bx, by] = pts[idx];
    const forkAngle = Math.atan2(dy, dx) + (idx === 2 ? 0.65 : -0.65) + (seededRand(tickSeed + idx * 29) - 0.5) * 0.4;
    const flen = Math.min(36, dist * 0.34);
    const midX = bx + Math.cos(forkAngle) * flen * 0.55 + (seededRand(tickSeed + idx * 41) - 0.5) * 8;
    const midY = by + Math.sin(forkAngle) * flen * 0.55 + (seededRand(tickSeed + idx * 43) - 0.5) * 8;
    const endX = bx + Math.cos(forkAngle) * flen;
    const endY = by + Math.sin(forkAngle) * flen;
    forks.push([
      [bx, by],
      [midX, midY],
      [endX, endY],
    ]);
  }

  const tracePath = (list: Array<[number, number]>) => {
    ctx.beginPath();
    ctx.moveTo(list[0][0], list[0][1]);
    for (let i = 1; i < list.length; i++) ctx.lineTo(list[i][0], list[i][1]);
    ctx.stroke();
  };

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Pass 1: Wide outer electric aura
  ctx.globalAlpha = alpha * 0.38;
  ctx.strokeStyle = fx.color;
  ctx.lineWidth = 8;
  tracePath(pts);

  // Pass 2: Bright mid plasma bolt + side forks
  ctx.globalAlpha = alpha * 0.92;
  ctx.strokeStyle = fx.color;
  ctx.lineWidth = 3.2;
  tracePath(pts);
  ctx.lineWidth = 1.8;
  for (const fork of forks) tracePath(fork);

  // Pass 3: Blazing white-hot core filament
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.4;
  tracePath(pts);
  ctx.lineWidth = 0.8;
  for (const fork of forks) tracePath(fork);

  // Impact starburst at target contact point
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(fx.x2, fx.y2, 5 * alpha + 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawProjectile(ctx: CanvasRenderingContext2D, pr: CombatProjectile) {
  const speed = Math.hypot(pr.vx, pr.vy);
  const ang = Math.atan2(pr.vy, pr.vx);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.translate(pr.x, pr.y);
  ctx.rotate(ang);

  if (pr.shape === 'blade_wave') {
    // Piercing Crescent Sword Wave!
    const r = pr.radius;
    ctx.fillStyle = pr.color;
    ctx.globalAlpha = 0.78;
    ctx.beginPath();
    ctx.arc(0, 0, r, -1.05, 1.05);
    ctx.quadraticCurveTo(r * 0.25, 0, Math.cos(-1.05) * r, Math.sin(-1.05) * r);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 0.95;
    ctx.beginPath();
    ctx.arc(2, 0, r * 0.74, -0.88, 0.88);
    ctx.quadraticCurveTo(r * 0.3, 0, 2 + Math.cos(-0.88) * r * 0.74, Math.sin(-0.88) * r * 0.74);
    ctx.closePath();
    ctx.fill();
  } else if (pr.shape === 'laser') {
    // Sleek velocity-stretched energy laser bolt
    const len = Math.max(16, Math.min(34, speed * 0.085));
    const grad = ctx.createLinearGradient(-len, 0, pr.radius, 0);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(0.55, pr.color);
    grad.addColorStop(1, '#ffffff');
    ctx.fillStyle = grad;
    ctx.fillRect(-len, -pr.radius * 0.55, len + pr.radius, pr.radius * 1.1);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-len * 0.45, -1.5, len * 0.45 + pr.radius * 0.7, 3);
  } else {
    // Glowing star/comet orb with trailing tail
    const tailLen = Math.min(26, speed * 0.075);
    const tailGrad = ctx.createLinearGradient(-tailLen, 0, 0, 0);
    tailGrad.addColorStop(0, 'rgba(255,255,255,0)');
    tailGrad.addColorStop(1, pr.color);
    ctx.fillStyle = tailGrad;
    ctx.beginPath();
    ctx.moveTo(-tailLen, 0);
    ctx.lineTo(0, -pr.radius * 0.75);
    ctx.lineTo(0, pr.radius * 0.75);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = pr.color;
    ctx.beginPath();
    ctx.arc(0, 0, pr.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pr.coreColor;
    ctx.beginPath();
    ctx.arc(1, 0, pr.radius * 0.52, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawStyleRankHud(ctx: CanvasRenderingContext2D, s: CombatSessionState, now: number) {
  if (s.styleScore <= 4 && s.comboCount < 2) return;
  const meta = STYLE_RANK_VISUAL[s.styleRank];
  const pop = s.styleRankFlashSec > 0 ? 1 + Math.sin((s.styleRankFlashSec / 0.35) * Math.PI) * 0.32 : 1;
  const rx = RPG_W - 22;
  const ry = 46;

  ctx.save();
  // Rank emblem plate
  ctx.translate(rx, ry);
  ctx.scale(pop, pop);

  // Glow halo behind rank letter
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = meta.glow;
  ctx.globalAlpha = s.styleRank === 'SSS' ? 0.52 + Math.sin(now / 80) * 0.2 : 0.32;
  ctx.beginPath();
  ctx.arc(-18, 2, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Stylized big Rank Letter
  ctx.font = 'bold 26px "Silkscreen", monospace';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#040712';
  ctx.fillText(s.styleRank, 2, 2);
  ctx.fillStyle = meta.color;
  ctx.fillText(s.styleRank, 0, 0);
  ctx.restore();

  // Subtitle + progress bar + bonus damage badge
  ctx.save();
  ctx.textAlign = 'right';
  ctx.font = 'bold 10px "Silkscreen", monospace';
  ctx.fillStyle = '#040712';
  ctx.fillText(meta.subtitle, rx + 1, ry + 20);
  ctx.fillStyle = meta.color;
  ctx.fillText(meta.subtitle, rx, ry + 19);

  // Style gauge progress bar
  const barW = 74;
  const pct =
    s.styleRank === 'SSS'
      ? 1
      : Math.max(0, Math.min(1, (s.styleScore - meta.minScore) / Math.max(1, meta.nextScore - meta.minScore)));
  ctx.fillStyle = 'rgba(5, 8, 20, 0.85)';
  ctx.fillRect(rx - barW, ry + 24, barW, 4);
  ctx.fillStyle = meta.color;
  ctx.fillRect(rx - barW, ry + 24, Math.round(barW * pct), 4);

  if (meta.bonusPct > 0) {
    ctx.font = 'bold 10px "FusionPixelZH", monospace';
    ctx.fillStyle = '#fef08a';
    ctx.fillText(`伤害 +${meta.bonusPct}%`, rx, ry + 38);
  }

  if (s.comboCount >= 2) {
    ctx.font = 'bold 15px "Silkscreen", monospace';
    ctx.fillStyle = '#040712';
    ctx.fillText(`${s.comboCount} HIT!`, rx + 1, ry + 56);
    ctx.fillStyle = s.comboCount >= 20 ? '#fb7185' : '#fde047';
    ctx.fillText(`${s.comboCount} HIT!`, rx, ry + 55);
  }
  ctx.restore();
}

function drawRoomProgressAndBossHud(ctx: CanvasRenderingContext2D, s: CombatSessionState, now: number) {
  // 1. Top-left Multi-Room Dungeon Node Tracker
  const totalRooms = s.stage.waves.length + 1;
  ctx.save();
  ctx.fillStyle = 'rgba(6, 10, 22, 0.82)';
  ctx.fillRect(10, 10, 134, 24);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
  ctx.lineWidth = 1;
  ctx.strokeRect(10.5, 10.5, 133, 23);

  ctx.font = 'bold 10px "FusionPixelZH", monospace';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText('房间', 16, 22);

  for (let i = 0; i < totalRooms; i++) {
    const cx = 56 + i * 32;
    const cy = 22;
    if (i < totalRooms - 1) {
      ctx.strokeStyle = i < s.roomIndex ? '#34d399' : '#475569';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx + 8, cy);
      ctx.lineTo(cx + 24, cy);
      ctx.stroke();
    }
    const isBoss = i === totalRooms - 1;
    const isActive = i === s.roomIndex;
    const isDone = i < s.roomIndex || (isActive && s.roomCleared);
    ctx.fillStyle = isDone
      ? '#10b981'
      : isActive
      ? isBoss
        ? '#f43f5e'
        : s.stage.themeAccent
      : '#1e293b';
    ctx.beginPath();
    ctx.arc(cx, cy, isActive ? 7 : 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = isActive ? '#ffffff' : '#64748b';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.font = 'bold 9px "Silkscreen", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(isBoss ? 'B' : `${i + 1}`, cx, cy + 0.5);
  }
  ctx.restore();

  // 2. Top-Center Boss Sanctuary HP + Phase + Stagger/Break Bar
  const boss = s.units.find((u) => u.kind === 'boss' && u.hp > 0);
  if (boss) {
    const bw = 276;
    const bx = Math.round(RPG_W / 2 - bw / 2);
    const by = 10;
    const hpPct = Math.max(0, Math.min(1, boss.hp / boss.maxHp));
    const isP2 = boss.bossPhase === 2;
    const isBroken = (boss.bossBreakSec ?? 0) > 0;

    ctx.save();
    ctx.fillStyle = 'rgba(7, 10, 22, 0.88)';
    ctx.fillRect(bx - 6, by - 2, bw + 12, 34);
    ctx.strokeStyle = isP2 ? '#f43f5e' : boss.color;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(bx - 5.5, by - 1.5, bw + 11, 33);

    // Boss Name & Phase Pill
    ctx.font = 'bold 11px "FusionPixelZH", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = isP2 ? '#fef08a' : '#fda4af';
    ctx.fillText(boss.name, bx, by + 1);

    ctx.textAlign = 'right';
    ctx.fillStyle = isP2 ? '#fb7185' : '#cbd5e1';
    ctx.fillText(
      isP2 ? '⚡ P2 狂暴过载' : `HP ${Math.round(boss.hp)}/${boss.maxHp}`,
      bx + bw,
      by + 1
    );

    // HP Gauge
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(bx, by + 15, bw, 8);
    const hpGrad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
    hpGrad.addColorStop(0, isP2 ? '#be123c' : '#e11d48');
    hpGrad.addColorStop(1, isP2 ? '#facc15' : '#fb923c');
    ctx.fillStyle = hpGrad;
    ctx.fillRect(bx, by + 15, Math.round(bw * hpPct), 8);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(bx, by + 15, Math.round(bw * hpPct), 2);

    // 50% Phase-2 notch
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(bx + Math.round(bw * 0.5), by + 14, 1.5, 10);

    // Stagger / BREAK Gauge
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(bx, by + 25, bw, 5);
    if (isBroken) {
      const brPct = Math.max(0, (boss.bossBreakSec ?? 0) / 2.6);
      ctx.fillStyle = Math.floor(now / 70) % 2 === 0 ? '#22d3ee' : '#fef08a';
      ctx.fillRect(bx, by + 25, Math.round(bw * brPct), 5);
    } else if (boss.bossMaxStagger) {
      const stPct = Math.max(0, Math.min(1, (boss.bossStagger ?? 0) / boss.bossMaxStagger));
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(bx, by + 25, Math.round(bw * stPct), 5);
    }
    ctx.restore();
  }
}

function drawUltimateCutIn(ctx: CanvasRenderingContext2D, s: CombatSessionState, now: number) {
  if (s.cutinSec <= 0) return;
  const cls = RPG_CLASSES[s.profile.classId];
  const topY = 58;
  const bandH = 40;
  const enter = Math.min(1, (0.95 - s.cutinSec) / 0.14);
  const exit = Math.min(1, s.cutinSec / 0.18);
  const alpha = Math.min(1, enter * exit);

  ctx.save();
  ctx.globalAlpha = alpha;

  // Deep cinematic angled banner backdrop (y = 58..98)
  const bgGrad = ctx.createLinearGradient(0, topY, RPG_W, topY + bandH);
  bgGrad.addColorStop(0, 'rgba(4, 7, 18, 0.94)');
  bgGrad.addColorStop(0.5, 'rgba(15, 23, 42, 0.88)');
  bgGrad.addColorStop(1, 'rgba(4, 7, 18, 0.94)');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, topY, RPG_W, bandH);

  // Animated diagonal anime speedlines!
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, topY, RPG_W, bandH);
  ctx.clip();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 18; i++) {
    const speed = 260 + (i % 4) * 90;
    const lx = ((i * 58 + now * speed * 0.001) % (RPG_W + 120)) - 60;
    const ly = topY + 4 + (i % 7) * 5.2;
    const len = 34 + (i % 5) * 18;
    ctx.strokeStyle = i % 3 === 0 ? '#ffffff' : s.cutinColor;
    ctx.globalAlpha = (i % 3 === 0 ? 0.55 : 0.42) * alpha;
    ctx.lineWidth = i % 4 === 0 ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.lineTo(lx + len, ly - 7);
    ctx.stroke();
  }

  // Class emblem flare sunburst on left side
  const ex = 74;
  const ey = topY + bandH / 2;
  ctx.translate(ex, ey);
  ctx.rotate(now / 180);
  ctx.strokeStyle = s.cutinColor;
  ctx.lineWidth = 2;
  ctx.globalAlpha = 0.9 * alpha;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const rad = i % 2 === 0 ? 18 : 8;
    if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
    else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Razor-bright neon top & bottom trim borders
  ctx.fillStyle = s.cutinColor;
  ctx.fillRect(0, topY, RPG_W, 2);
  ctx.fillRect(0, topY + bandH - 2, RPG_W, 2);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, topY + 2, RPG_W, 1);

  // Ultimate title + English class subtitle
  const slideX = Math.round((1 - enter) * -36);
  ctx.font = 'bold 16px "FusionPixelZH", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#040712';
  ctx.fillText(`⚡ ${s.cutinTitle}`, RPG_W / 2 + slideX + 2, topY + 18);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`⚡ ${s.cutinTitle}`, RPG_W / 2 + slideX, topY + 17);

  ctx.font = 'bold 10px "Silkscreen", monospace';
  ctx.fillStyle = s.cutinColor;
  ctx.fillText(`ULTIMATE OVERDRIVE · ${cls.enTitle.toUpperCase()}`, RPG_W / 2 + slideX, topY + 31);
  ctx.restore();
}

export function renderCombatArenaFrame(
  ctx: CanvasRenderingContext2D,
  s: CombatSessionState,
  sprites: Partial<Record<CharacterSpriteId, HTMLImageElement>>,
  playerSpriteId: CharacterSpriteId,
  now: number,
  art?: CombatArtAssets
) {
  ctx.save();
  if (s.shakeMag > 0.3) {
    const ox = (Math.random() - 0.5) * s.shakeMag * 2;
    const oy = (Math.random() - 0.5) * s.shakeMag * 2;
    ctx.translate(Math.round(ox), Math.round(oy));
  }

  // 1. Backdrop + Per-Dungeon Atmosphere + Phase-2 Enrage Rim
  drawArenaBackdrop(ctx, s, now, art);

  // 2. Persistent Ground Scorch Craters & Fracture Decals
  for (const fx of s.vfx) {
    if (fx.kind === 'ground_scorch') {
      drawGroundScorch(ctx, fx);
    }
  }

  // 3. Ground Layer: Telegraphs, Sweeping Boss Lasers, Ranged Aim Lines, & Rotating Magic Circles
  for (const u of s.units) {
    if (u.telegraph) drawTelegraphCircle(ctx, u.telegraph, now);
    if (u.secondaryTelegraphs) {
      for (const st of u.secondaryTelegraphs) drawTelegraphCircle(ctx, st, now);
    }
    if (u.bossLaser) drawBossLaser(ctx, u, u.bossLaser, now);
    if (u.aimLine) {
      const al = u.aimLine;
      const pct = Math.min(1, al.elapsed / Math.max(0.01, al.duration));
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = pct > 0.78 ? '#fef08a' : al.color;
      ctx.lineWidth = 1.2 + pct * 1.4;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(al.x1, al.y1);
      ctx.lineTo(al.x2, al.y2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(al.x2, al.y2, 7 * (1 - pct * 0.4), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  for (const fx of s.vfx) {
    const p = 1 - fx.life / fx.maxLife;
    if (fx.kind === 'vortex' || fx.kind === 'sanctuary_hex') {
      drawRotatingMagicCircle(ctx, fx, now);
    } else if (fx.kind === 'ring_wave' && fx.radius) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.max(0, 1 - p);
      ctx.strokeStyle = fx.color;
      ctx.lineWidth = 4.5 * (1 - p) + 1;
      ctx.beginPath();
      ctx.ellipse(fx.x, fx.y, fx.radius * p, fx.radius * p * 0.56, 0, 0, Math.PI * 2);
      ctx.stroke();
      if (fx.color2) {
        ctx.strokeStyle = fx.color2;
        ctx.lineWidth = 2 * (1 - p) + 0.6;
        ctx.beginPath();
        ctx.ellipse(fx.x, fx.y, fx.radius * p * 0.82, fx.radius * p * 0.46, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // 4. Animated Glowing "GO ➔" / "BOSS ➔" Dungeon Portal Gate
  drawDungeonGoGate(ctx, s, now);

  // 5. DNF Glowing Abyssal Light-Beam Loot Drops
  for (const b of s.lootBeacons) {
    const rm = GEAR_RARITY_META[b.item.rarity];
    const tpl = EQUIPMENT_BY_ID[b.item.templateId];
    const pulse = 0.65 + ((Math.sin(now / 170 + b.x) + 1) / 2) * 0.35;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const beamH = b.item.rarity === 'mythic' ? 156 : b.item.rarity === 'epic' ? 116 : 78;
    const grad = ctx.createLinearGradient(b.x, b.y - beamH, b.x, b.y);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(1, rm.beamColor);
    ctx.fillStyle = grad;
    ctx.globalAlpha = pulse;
    ctx.fillRect(Math.round(b.x - 10), Math.round(b.y - beamH), 20, beamH);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.round(b.x - 2), Math.round(b.y - beamH * 0.75), 4, beamH * 0.75);

    // Pulsing floor rarity ring
    ctx.strokeStyle = rm.color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(b.x, b.y, 14 + Math.sin(now / 150) * 2, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#090d1a';
    ctx.fillRect(Math.round(b.x - 7), Math.round(b.y - 10), 14, 12);
    ctx.fillStyle = rm.color;
    ctx.fillRect(Math.round(b.x - 6), Math.round(b.y - 9), 12, 10);
    ctx.font = '12px "FusionPixelZH", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#040712';
    ctx.fillText(`[${rm.label}] ${tpl?.name ?? '装备'}`, b.x + 1, b.y - 17);
    ctx.fillStyle = rm.color;
    ctx.fillText(`[${rm.label}] ${tpl?.name ?? '装备'}`, b.x, b.y - 18);
  }

  // 6. Y-Sorted Actors (Afterimages + Units + Summons + Hero w/ In-Hand Pixel Weapons)
  const drawList: Array<{ y: number; render: () => void }> = [];

  for (const fx of s.vfx) {
    if (fx.kind === 'afterimage') {
      drawList.push({
        y: fx.y - 1,
        render: () => {
          ctx.save();
          ctx.globalAlpha = (fx.life / fx.maxLife) * 0.55;
          drawPixelSprite(ctx, sprites, playerSpriteId, fx.x, fx.y, fx.facing ?? 0, 1, fx.color);
          ctx.restore();
        },
      });
    }
  }

  for (const u of s.units) {
    drawList.push({ y: u.y, render: () => drawDetailedMob(ctx, u, now, s.stage.boss.id, art) });
  }

  for (const sm of s.summons) {
    drawList.push({
      y: sm.kind === 'orbital_mech' ? 400 : sm.y,
      render: () => drawDetailedSummon(ctx, sm, now),
    });
  }

  const walkFrame = Math.floor(now / 135) % 4;
  drawList.push({
    y: s.py,
    render: () => {
      const cls = RPG_CLASSES[s.profile.classId];
      // Energy shield shimmering hex bubble around hero
      if (s.shield > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.72 + Math.sin(now / 140) * 0.2;
        ctx.beginPath();
        ctx.arc(s.px, s.py - 24, 24, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(251, 191, 36, 0.12)';
        ctx.fill();
        ctx.restore();
      }

      ctx.save();
      if (s.invulnSec > 0 && Math.floor(now / 55) % 2 === 0) {
        ctx.globalAlpha = 0.62;
      }
      drawPixelSprite(
        ctx,
        sprites,
        playerSpriteId,
        Math.round(s.px),
        Math.round(s.py),
        s.facing,
        s.attackAnimSec > 0 ? 2 : walkFrame,
        cls.accentColor
      );
      ctx.restore();

      // Detailed animated class-specific & weapon-colored pixel weapon in hero's hand!
      drawHeroInHandWeapon(ctx, s, now);
    },
  });

  drawList.sort((a, b) => a.y - b.y);
  for (const item of drawList) item.render();

  // 7. Foreground High-Impact Additive VFX (Tapered Slash Ribbons, Fractal Lightning, Sky Beams, Laser Tracers, Particles)
  for (const fx of s.vfx) {
    const p = 1 - fx.life / fx.maxLife;
    if (fx.kind === 'slash_arc') {
      drawTaperedSlashRibbon(ctx, fx);
    } else if (fx.kind === 'lightning_bolt') {
      drawFractalLightning(ctx, fx, now);
    } else if (fx.kind === 'laser_tracer' && fx.x2 !== undefined && fx.y2 !== undefined) {
      const alpha = Math.max(0, 1 - p);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = fx.color;
      ctx.globalAlpha = alpha * 0.7;
      ctx.lineWidth = (fx.width ?? 5) * alpha + 1.5;
      ctx.beginPath();
      ctx.moveTo(fx.x, fx.y);
      ctx.lineTo(fx.x2, fx.y2);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();
    } else if (fx.kind === 'sky_beam' && fx.radius) {
      const alpha = Math.sin((1 - p) * Math.PI);
      const w = Math.max(4, fx.radius * 0.45 * (1.2 - p * 0.55));
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.max(0, alpha * 0.94);

      const beamGrad = ctx.createLinearGradient(fx.x - w, 0, fx.x + w, 0);
      beamGrad.addColorStop(0, 'rgba(255,255,255,0)');
      beamGrad.addColorStop(0.5, fx.color);
      beamGrad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = beamGrad;
      ctx.fillRect(Math.round(fx.x - w), 0, Math.round(w * 2), Math.round(fx.y));

      // Spiraling plasma helix ribbon around beam column
      ctx.strokeStyle = fx.color2 ?? '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let y = 0; y <= fx.y; y += 14) {
        const hx = fx.x + Math.sin(y * 0.055 - now / 45) * w * 0.85;
        if (y === 0) ctx.moveTo(hx, y);
        else ctx.lineTo(hx, y);
      }
      ctx.stroke();

      // Blazing white core
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(fx.x - 2), 0, 4, Math.round(fx.y));

      // Glowing elliptical impact shockwave crater
      ctx.strokeStyle = fx.color2 ?? '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(fx.x, fx.y, w * (1.7 + p * 1.5), w * (0.62 + p * 0.55), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(fx.x, fx.y, w * 0.8, w * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (fx.kind === 'particle') {
      const alpha = Math.max(0, 1 - p);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = alpha;
      const spd = Math.hypot(fx.vx ?? 0, fx.vy ?? 0);
      if (spd > 65) {
        // Velocity-stretched kinetic spark streak!
        ctx.strokeStyle = fx.color;
        ctx.lineWidth = Math.max(1.2, (fx.radius ?? 2.4) * 0.7);
        ctx.beginPath();
        ctx.moveTo(fx.x, fx.y);
        ctx.lineTo(fx.x - (fx.vx ?? 0) * 0.038, fx.y - (fx.vy ?? 0) * 0.038);
        ctx.stroke();
      } else {
        ctx.fillStyle = fx.color;
        const sz = fx.radius ?? 3;
        ctx.fillRect(Math.round(fx.x - sz / 2), Math.round(fx.y - sz / 2), Math.round(sz), Math.round(sz));
      }
      ctx.restore();
    }
  }

  for (const pr of s.projectiles) {
    drawProjectile(ctx, pr);
  }

  // 8. Floating Damage & Crit Numbers (Pop-In Scale!)
  for (const f of s.floaters) {
    const age = f.maxLife - f.life;
    const popScale = age < 0.09 ? 1.32 - (age / 0.09) * 0.32 : 1;
    ctx.save();
    ctx.globalAlpha = Math.min(1, f.life / 0.28);
    ctx.translate(Math.round(f.x), Math.round(f.y));
    ctx.scale(popScale, popScale);
    ctx.font = f.crit ? 'bold 14px "FusionPixelZH", monospace' : '12px "FusionPixelZH", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#040712';
    ctx.fillText(f.text, 1, 1);
    ctx.fillText(f.text, -1, 0);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, 0, 0);
    ctx.restore();
  }

  // 9. Canvas Combat HUD Overlays: Room Progress, Boss Bar, Style Rank, Wave Banner & Anime Cut-In!
  drawRoomProgressAndBossHud(ctx, s, now);
  drawStyleRankHud(ctx, s, now);

  if (s.waveBannerSec > 0) {
    const fade = Math.min(1, s.waveBannerSec / 0.35);
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.fillStyle = 'rgba(7, 11, 24, 0.9)';
    ctx.fillRect(RPG_W / 2 - 188, 46, 376, 26);
    ctx.strokeStyle = s.stage.themeAccent;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(RPG_W / 2 - 187.5, 46.5, 375, 25);
    ctx.font = 'bold 12px "FusionPixelZH", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fef08a';
    ctx.fillText(s.waveBannerText, RPG_W / 2, 59);
    ctx.restore();
  }

  drawUltimateCutIn(ctx, s, now);

  // 10. Room Transition Warp Flash
  if (s.roomTransitionFlashSec > 0) {
    ctx.save();
    ctx.fillStyle = '#e0f2fe';
    ctx.globalAlpha = Math.min(0.65, (s.roomTransitionFlashSec / 0.45) * 0.65);
    ctx.fillRect(0, 0, RPG_W, RPG_H);
    ctx.restore();
  }

  ctx.restore();
}

export type { RpgClassId };
