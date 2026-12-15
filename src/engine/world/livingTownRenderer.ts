import type { CharacterSpriteId, WorldSceneId } from '@/engine/game/types';
import {
  drawPixelSprite,
  drawSpeechBubble,
  getTimePeriod,
  RPG_H,
  RPG_W,
  STREET_WORLD_W,
} from '@/engine/world/rpgSceneRenderer';

export interface StreetVisitorSpec {
  id: string;
  spriteId: CharacterSpriteId;
  name: string;
  quotes: string[];
  baseX: number;
  y: number;
  speedPxPerSec: number;
  dir: 1 | -1;
  accent: string;
}

/** Real studio 64x64 pixel-art visitors strolling each district promenade (matches main cast art fidelity!) */
export const DISTRICT_VISITORS: Record<'street_west' | 'street_east' | 'street_frontier', StreetVisitorSpec[]> = {
  street_west: [
    {
      id: 'vw-vc',
      spriteId: 'client_ceo',
      name: '硅谷投资人',
      quotes: [
        '买显卡前记得去 Lab 3 算清回本线！',
        '这周 AI 交易所算力板块波动不小，注意控仓~',
        '别忘了进每家大厦打卡馆藏展品，白领 +35⚡！',
      ],
      baseX: 390,
      y: 278,
      speedPxPerSec: 17,
      dir: -1,
      accent: '#38bdf8',
    },
    {
      id: 'vw-guest',
      spriteId: 'npc_mistral',
      name: '巴黎亚瑟',
      quotes: [
        '从巴黎左岸飞来硅谷逛逛，小而精的 MoE 才是浪漫！',
        '去先锋海港我的工坊喝杯咖啡、看看埃菲尔落日吧~',
      ],
      baseX: 760,
      y: 282,
      speedPxPerSec: 15,
      dir: 1,
      accent: '#fb923c',
    },
  ],
  street_east: [
    {
      id: 've-vc',
      spriteId: 'client_ceo',
      name: '创投观察员',
      quotes: [
        '东区开源生态性价比惊人，切低价 API 路由立省 70%！',
        '工作台里新开了“实时测一测我的 AI”，快去试红队注入！',
      ],
      baseX: 460,
      y: 278,
      speedPxPerSec: 16,
      dir: 1,
      accent: '#fbbf24',
    },
    {
      id: 've-guest',
      spriteId: 'npc_demis',
      name: '德米斯',
      quotes: [
        '杭州西湖的竹影真宁静，非常适合思考下一个科学突破！',
        'AI 不只会聊天，AlphaFold 正在改写生命科学。',
      ],
      baseX: 810,
      y: 282,
      speedPxPerSec: 14,
      dir: -1,
      accent: '#38bdf8',
    },
  ],
  street_frontier: [
    {
      id: 'vf-vc',
      spriteId: 'client_ceo',
      name: '海港分析师',
      quotes: [
        '先锋海港水电冷算电费超便宜，记得去交易所看跨区迁机！',
        '多模态音视频爆发了，但也记得防 3 秒 AI 声音克隆诈骗！',
      ],
      baseX: 490,
      y: 278,
      speedPxPerSec: 16,
      dir: -1,
      accent: '#2dd4bf',
    },
    {
      id: 'vf-guest',
      spriteId: 'npc_deepseek',
      name: '量化梁总',
      quotes: [
        '吹吹海风散散步，算力效率提上去，工程师就能早点下班啦~',
        '开源权重让全世界普通人都能在自己电脑上跑起大模型！',
      ],
      baseX: 780,
      y: 282,
      speedPxPerSec: 15,
      dir: 1,
      accent: '#60a5fa',
    },
  ],
};

function wrapWorldX(raw: number, span: number): number {
  return ((raw % span) + span) % span;
}

/**
 * Eastward-grade shaded autonomous AI delivery rover (multi-tone bevel, glass LIDAR dome,
 * glowing cyan/amber pixel eyes & nighttime headlight cone).
 */
function drawAutonomousBot(
  ctx: CanvasRenderingContext2D,
  sx: number,
  y: number,
  dir: 1 | -1,
  now: number,
  isLit: boolean,
  accent: string
) {
  if (sx < -36 || sx > RPG_W + 36) return;
  const x = Math.round(sx);
  const ry = Math.round(y);
  const wheelShift = Math.floor(now / 140) % 2;

  // Soft oval contact shadow
  ctx.fillStyle = 'rgba(7, 10, 22, 0.42)';
  ctx.fillRect(x - 13, ry - 2, 26, 4);
  ctx.fillRect(x - 10, ry - 3, 20, 6);

  // 3 shaded rubber tires with subtle hub glint
  [-9, -1, 7].forEach((ox) => {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x + ox - 1, ry - 4, 5, 4);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(x + ox + wheelShift, ry - 3, 2, 2);
  });

  // Rounded dark pixel outline + multi-tone pearl chassis
  ctx.fillStyle = '#090d1a';
  ctx.fillRect(x - 12, ry - 16, 24, 13);
  ctx.fillRect(x - 10, ry - 18, 20, 2);
  // Top bevel highlight
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x - 10, ry - 17, 20, 2);
  // Main chassis body
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(x - 11, ry - 15, 22, 8);
  // Lower metallic skirt shading
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(x - 11, ry - 7, 22, 3);
  // Brand accent racing stripe
  ctx.fillStyle = accent;
  ctx.fillRect(x - 11, ry - 10, 22, 2);

  // Cute glossy front visor + animated LED pixel eyes facing travel direction
  const visorX = dir > 0 ? x + 2 : x - 10;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(visorX, ry - 15, 8, 5);
  const blink = Math.floor(now / 1800) % 7 === 0;
  ctx.fillStyle = blink ? '#fbbf24' : '#38bdf8';
  ctx.fillRect(visorX + 1, ry - 13, 2, blink ? 1 : 2);
  ctx.fillRect(visorX + 5, ry - 13, 2, blink ? 1 : 2);

  // Rotating glass LIDAR dome + blinking safety beacon
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(x - 3, ry - 21, 6, 3);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(x - 2 + (Math.floor(now / 220) % 3), ry - 20, 2, 1);

  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(x - 5, ry - 26, 1, 8);
  const flagBlink = Math.floor(now / 420) % 2 === 0;
  ctx.fillStyle = flagBlink ? '#fbbf24' : accent;
  ctx.fillRect(x - 6, ry - 28, 3, 2);

  // Soft headlight cone at sunset/night
  if (isLit) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const lx = dir > 0 ? x + 12 : x - 34;
    const grad = ctx.createLinearGradient(dir > 0 ? x + 12 : x - 12, ry - 10, dir > 0 ? x + 36 : x - 36, ry - 10);
    grad.addColorStop(0, 'rgba(254, 240, 138, 0.32)');
    grad.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(lx, ry - 13, 22, 8);
    ctx.restore();
  }
}

/**
 * Renders living background life (ships, blimps, seagulls, delivery drones, swaying lanterns,
 * fountain water arcs, espresso steam & cozy cafe candles) behind actors.
 */
export function drawLivingTownBackgroundLife(
  ctx: CanvasRenderingContext2D,
  scene: WorldSceneId,
  camX: number,
  rawNow: number,
  timeOfDayMinutes: number,
  reducedMotion = false
) {
  const now = reducedMotion ? 0 : rawNow;
  const period = getTimePeriod(timeOfDayMinutes);
  const isLit = period === 'sunset' || period === 'night';

  if (scene === 'street_west') {
    // Slow-drifting Silicon Valley AI Summit sky blimp across upper sky
    const blimpWorldX = wrapWorldX(160 + now * 0.014, STREET_WORLD_W + 140) - 70;
    const bx = Math.round(blimpWorldX - camX);
    const by = Math.round(24 + Math.sin(now / 1200) * 3);
    if (bx > -50 && bx < RPG_W + 50) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(bx - 17, by - 6, 34, 12);
      ctx.fillStyle = isLit ? '#334155' : '#f1f5f9';
      ctx.fillRect(bx - 16, by - 5, 32, 10);
      ctx.fillRect(bx - 12, by - 7, 24, 14);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(bx - 10, by - 1, 20, 2);
      ctx.fillStyle = '#475569';
      ctx.fillRect(bx - 4, by + 7, 8, 3);
      if (isLit && Math.floor(now / 450) % 2 === 0) {
        ctx.fillStyle = '#22d3ee';
        ctx.fillRect(bx - 15, by, 2, 2);
        ctx.fillRect(bx + 13, by, 2, 2);
      }
    }
    return;
  }

  if (scene === 'street_east') {
    // Gently glowing Jiangnan pavilion lantern accents + cruising smart delivery drone
    if (isLit) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      [196, 392, 578, 766].forEach((wx, idx) => {
        const lx = wx - camX;
        if (lx < -40 || lx > RPG_W + 40) return;
        const glow = 0.2 + ((Math.sin(now / 650 + idx * 1.4) + 1) / 2) * 0.14;
        const grad = ctx.createRadialGradient(lx, 114, 2, lx, 114, 26);
        grad.addColorStop(0, `rgba(251, 146, 60, ${glow.toFixed(2)})`);
        grad.addColorStop(1, 'rgba(251, 146, 60, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(lx, 114, 26, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    // Peaceful smart courier quadcopter cruising across East AI Avenue sky
    const droneWorldX = wrapWorldX(STREET_WORLD_W - now * 0.032, STREET_WORLD_W + 100) - 50;
    const dx = Math.round(droneWorldX - camX);
    const dy = Math.round(48 + Math.sin(now / 420) * 3);
    if (dx > -30 && dx < RPG_W + 30) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(dx - 8, dy - 2, 16, 2);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(dx - 4, dy, 8, 3);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(dx - 3, dy + 3, 6, 4);
      const rotorW = Math.floor(now / 80) % 2 === 0 ? 5 : 3;
      ctx.fillStyle = 'rgba(226, 232, 240, 0.78)';
      ctx.fillRect(dx - 10, dy - 3, rotorW, 1);
      ctx.fillRect(dx + 6, dy - 3, rotorW, 1);
    }
    return;
  }

  if (scene === 'street_frontier') {
    // Shimmering ocean glints + gliding pixel sailboat + soaring seagulls across Frontier Harbor!
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 14; i++) {
      const gx = ((i * 67 + Math.floor(now / 420) * 9) % STREET_WORLD_W) - camX;
      const gy = 54 + (i % 4) * 9;
      if (gx < 0 || gx > RPG_W) continue;
      const a = 0.25 + ((Math.sin(now / 380 + i * 1.6) + 1) / 2) * 0.4;
      ctx.fillStyle = `rgba(254, 240, 138, ${a.toFixed(2)})`;
      ctx.fillRect(Math.round(gx), gy, 6, 1);
    }
    ctx.restore();

    // Pixel Sailboat gliding serenely on the harbor horizon
    const boatWorldX = wrapWorldX(220 + now * 0.011, STREET_WORLD_W + 80) - 40;
    const bx = Math.round(boatWorldX - camX);
    const by = 66;
    if (bx > -24 && bx < RPG_W + 24) {
      ctx.fillStyle = '#7c2d12';
      ctx.fillRect(bx - 8, by, 16, 3);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(bx - 1, by - 11, 2, 11);
      ctx.fillRect(bx + 1, by - 9, 5, 7);
      ctx.fillStyle = '#fb923c';
      ctx.fillRect(bx - 5, by - 7, 4, 5);
    }

    // 3 Flapping Pixel Seagulls
    for (let g = 0; g < 3; g++) {
      const gx = Math.round(
        wrapWorldX(90 + g * 280 + now * (0.02 + g * 0.004), STREET_WORLD_W) - camX
      );
      const gy = Math.round(24 + g * 10 + Math.sin(now / 500 + g * 2) * 4);
      if (gx < -12 || gx > RPG_W + 12) continue;
      const flap = Math.floor(now / 260 + g) % 2 === 0;
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(gx, gy, 2, 1);
      ctx.fillRect(gx - 3, flap ? gy - 1 : gy + 1, 3, 1);
      ctx.fillRect(gx + 2, flap ? gy - 1 : gy + 1, 3, 1);
    }
    return;
  }

  if (scene === 'starlight_cafe') {
    // Cozy rising espresso steam + flickering warm table candle halos
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 5; i++) {
      const phase = (now / 1500 + i * 0.2) % 1;
      const sx = Math.round(278 + (i % 3) * 6 + Math.sin(phase * Math.PI * 2 + i) * 3);
      const sy = Math.round(136 - phase * 24);
      ctx.fillStyle = `rgba(248, 250, 252, ${(Math.sin(phase * Math.PI) * 0.52).toFixed(2)})`;
      ctx.fillRect(sx, sy, 2, 3);
    }
    [156, 496].forEach((tx, idx) => {
      const flicker = 0.24 + ((Math.sin(now / 290 + idx * 2.1) + 1) / 2) * 0.16;
      const grad = ctx.createRadialGradient(tx, 274, 2, tx, 274, 34);
      grad.addColorStop(0, `rgba(253, 224, 71, ${flicker.toFixed(2)})`);
      grad.addColorStop(1, 'rgba(251, 146, 60, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(tx, 274, 34, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
    return;
  }

  if (scene === 'festival_plaza') {
    ctx.fillStyle = 'rgba(186, 230, 253, 0.88)';
    for (let i = 0; i < 10; i++) {
      const p = (now / 900 + i * 0.1) % 1;
      const side = i % 2 === 0 ? 1 : -1;
      const fx = Math.round(320 + side * p * 22);
      const fy = Math.round(212 - Math.sin(p * Math.PI) * 18 + p * 12);
      ctx.fillRect(fx, fy, 2, 2);
    }
  }
}

/**
 * Renders living foreground life on the 3 outdoor boulevards using real studio 64x64 sprite sheets
 * + Eastward-shaded autonomous delivery rovers (zero crude stick figures!).
 */
export function drawLivingTownForegroundLife(
  ctx: CanvasRenderingContext2D,
  scene: WorldSceneId,
  camX: number,
  rawNow: number,
  timeOfDayMinutes: number,
  reducedMotion = false,
  sprites?: Partial<Record<CharacterSpriteId, HTMLImageElement>>,
  playerWorldX?: number,
  showProximityChatter = true
) {
  const now = reducedMotion ? 0 : rawNow;
  const period = getTimePeriod(timeOfDayMinutes);
  const isLit = period === 'sunset' || period === 'night';
  const walkFrame = reducedMotion ? 0 : Math.floor(now / 210) % 4;

  if (scene === 'street_west' || scene === 'street_east' || scene === 'street_frontier') {
    if (sprites) {
      DISTRICT_VISITORS[scene].forEach((v) => {
        const wx = wrapWorldX(v.baseX + (now / 1000) * v.speedPxPerSec * v.dir, STREET_WORLD_W);
        const sx = wx - camX;
        if (sx < -42 || sx > RPG_W + 42) return;
        const nearPlayer =
          showProximityChatter && playerWorldX !== undefined && Math.abs(playerWorldX - wx) < 58;
        const facing: 0 | 1 = nearPlayer
          ? playerWorldX! >= wx
            ? 0
            : 1
          : v.dir > 0
          ? 0
          : 1;
        drawPixelSprite(ctx, sprites, v.spriteId, sx, v.y, facing, walkFrame, v.accent);
        if (nearPlayer) {
          const quote = v.quotes[Math.floor(rawNow / 5000) % v.quotes.length];
          drawSpeechBubble(ctx, sx, v.y - 76, `${v.name}：${quote}`, v.accent);
        }
      });
    }

    const roverCfg =
      scene === 'street_west'
        ? {
            wx: wrapWorldX(210 + (now / 1000) * 26, STREET_WORLD_W),
            dir: 1 as const,
            accent: '#22d3ee',
            chirp: '🤖 嘀嘀！正在运送 NVL72 液冷模组~',
          }
        : scene === 'street_east'
        ? {
            wx: wrapWorldX(STREET_WORLD_W - (now / 1000) * 24, STREET_WORLD_W),
            dir: -1 as const,
            accent: '#f59e0b',
            chirp: '🤖 嘀嘀！江南东区算力快递准点达~',
          }
        : {
            wx: wrapWorldX(320 + (now / 1000) * 20, STREET_WORLD_W),
            dir: 1 as const,
            accent: '#2dd4bf',
            chirp: '🤖 嘀嘀！海港零碳水电快递请让行~',
          };
    const botSx = roverCfg.wx - camX;
    drawAutonomousBot(ctx, botSx, 297, roverCfg.dir, now, isLit, roverCfg.accent);
    if (
      showProximityChatter &&
      playerWorldX !== undefined &&
      Math.abs(playerWorldX - roverCfg.wx) < 48 &&
      botSx > 24 &&
      botSx < RPG_W - 24
    ) {
      drawSpeechBubble(ctx, botSx, 246, roverCfg.chirp, roverCfg.accent);
    }
  }
}

/**
 * Draws a sleek cinematic 2.4s Stardew × To-the-Moon scene title card whenever entering a new scene.
 */
export function drawSceneEntranceBanner(
  ctx: CanvasRenderingContext2D,
  title: string,
  subtitle: string,
  accentColor: string,
  elapsedMs: number,
  reducedMotion = false
) {
  const duration = 2400;
  if (elapsedMs < 0 || elapsedMs > duration || !title) return;

  let alpha = 1;
  let slideY = 0;
  if (!reducedMotion) {
    if (elapsedMs < 260) {
      const p = elapsedMs / 260;
      alpha = p;
      slideY = Math.round((1 - p) * -10);
    } else if (elapsedMs > duration - 420) {
      const p = (duration - elapsedMs) / 420;
      alpha = Math.max(0, p);
      slideY = Math.round((1 - p) * -6);
    }
  }

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = '12px "FusionPixelZH", "Noto Sans SC", monospace';
  const titleW = ctx.measureText(title).width;
  const subW = subtitle ? ctx.measureText(subtitle).width : 0;
  const boxW = Math.min(RPG_W - 80, Math.max(176, Math.ceil(Math.max(titleW, subW) + 34)));
  const boxH = subtitle ? 40 : 24;
  const bx = Math.round((RPG_W - boxW) / 2);
  const by = Math.min(RPG_H - boxH - 58, 72 + slideY);

  ctx.fillStyle = 'rgba(3, 6, 16, 0.52)';
  ctx.fillRect(bx + 2, by + 2, boxW, boxH);
  ctx.fillStyle = 'rgba(10, 15, 31, 0.88)';
  ctx.fillRect(bx, by, boxW, boxH);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.fillRect(bx + 1, by + 1, boxW - 2, 1);
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(bx + 0.5, by + 0.5, boxW - 1, boxH - 1);

  ctx.fillStyle = accentColor;
  ctx.fillRect(bx + 3, by + 3, 3, 3);
  ctx.fillRect(bx + boxW - 6, by + 3, 3, 3);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '12px "FusionPixelZH", "Noto Sans SC", monospace';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(title, RPG_W / 2, by + (subtitle ? 13 : 12));

  if (subtitle) {
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(subtitle, RPG_W / 2, by + 28);
  }
  ctx.restore();
}
