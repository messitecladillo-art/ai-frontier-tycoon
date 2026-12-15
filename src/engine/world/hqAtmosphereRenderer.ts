import type { CompanyId } from '@/engine/game/types';
import { getTimePeriod, RPG_H, RPG_W } from '@/engine/world/rpgSceneRenderer';

export interface HqAtmosphereProfile {
  companyId: CompanyId;
  themeLabel: string;
  accentGlow: string;
  nightLampX: number;
  nightLampY: number;
  nightLampRadius: number;
  portalX: number;
  portalY: number;
}

export const HQ_ATMOSPHERE_PROFILES: Record<CompanyId, HqAtmosphereProfile> = {
  nvidia: {
    companyId: 'nvidia',
    themeLabel: 'NVL72 液冷绿光脉动',
    accentGlow: 'rgba(132, 204, 22, 0.24)',
    nightLampX: 224,
    nightLampY: 132,
    nightLampRadius: 72,
    portalX: 558,
    portalY: 158,
  },
  openai: {
    companyId: 'openai',
    themeLabel: '星门中庭金门晨光',
    accentGlow: 'rgba(56, 189, 248, 0.22)',
    nightLampX: 320,
    nightLampY: 112,
    nightLampRadius: 68,
    portalX: 558,
    portalY: 184,
  },
  anthropic: {
    companyId: 'anthropic',
    themeLabel: '宪章书房暖铜晶辉',
    accentGlow: 'rgba(251, 191, 36, 0.26)',
    nightLampX: 320,
    nightLampY: 162,
    nightLampRadius: 88,
    portalX: 540,
    portalY: 148,
  },
  deepmind: {
    companyId: 'deepmind',
    themeLabel: '蛋白螺旋与棋盘微光',
    accentGlow: 'rgba(56, 189, 248, 0.24)',
    nightLampX: 230,
    nightLampY: 156,
    nightLampRadius: 76,
    portalX: 552,
    portalY: 166,
  },
  meta_hf: {
    companyId: 'meta_hf',
    themeLabel: '开源车库霓虹脉冲',
    accentGlow: 'rgba(59, 130, 246, 0.24)',
    nightLampX: 314,
    nightLampY: 148,
    nightLampRadius: 74,
    portalX: 534,
    portalY: 178,
  },
  deepseek: {
    companyId: 'deepseek',
    themeLabel: '西湖茶烟与 MoE 路由脉冲',
    accentGlow: 'rgba(45, 212, 191, 0.24)',
    nightLampX: 410,
    nightLampY: 130,
    nightLampRadius: 80,
    portalX: 556,
    portalY: 162,
  },
  qwen: {
    companyId: 'qwen',
    themeLabel: '云谷明珠与琥珀灯阵',
    accentGlow: 'rgba(251, 146, 60, 0.24)',
    nightLampX: 320,
    nightLampY: 142,
    nightLampRadius: 86,
    portalX: 590,
    portalY: 188,
  },
  kimi: {
    companyId: 'kimi',
    themeLabel: '暗夜天文台星河与弯月',
    accentGlow: 'rgba(192, 132, 252, 0.24)',
    nightLampX: 320,
    nightLampY: 112,
    nightLampRadius: 94,
    portalX: 582,
    portalY: 172,
  },
  zhipu: {
    companyId: 'zhipu',
    themeLabel: '学术讲堂粉笔流光',
    accentGlow: 'rgba(129, 140, 248, 0.22)',
    nightLampX: 416,
    nightLampY: 162,
    nightLampRadius: 68,
    portalX: 526,
    portalY: 164,
  },
  doubao: {
    companyId: 'doubao',
    themeLabel: '火山创意核与声波音画墙',
    accentGlow: 'rgba(251, 113, 133, 0.24)',
    nightLampX: 322,
    nightLampY: 132,
    nightLampRadius: 84,
    portalX: 552,
    portalY: 192,
  },
  xai: {
    companyId: 'xai',
    themeLabel: '巨像十万卡液冷涌流',
    accentGlow: 'rgba(34, 211, 238, 0.24)',
    nightLampX: 312,
    nightLampY: 136,
    nightLampRadius: 82,
    portalX: 558,
    portalY: 184,
  },
  mistral: {
    companyId: 'mistral',
    themeLabel: '左岸落日微尘与火焰纹章',
    accentGlow: 'rgba(251, 146, 60, 0.26)',
    nightLampX: 442,
    nightLampY: 136,
    nightLampRadius: 76,
    portalX: 576,
    portalY: 178,
  },
  minimax: {
    companyId: 'minimax',
    themeLabel: '多模态声学频谱律动',
    accentGlow: 'rgba(244, 114, 182, 0.24)',
    nightLampX: 320,
    nightLampY: 102,
    nightLampRadius: 88,
    portalX: 582,
    portalY: 168,
  },
  stepfun: {
    companyId: 'stepfun',
    themeLabel: '星象穹顶与浑天仪微辉',
    accentGlow: 'rgba(45, 212, 191, 0.24)',
    nightLampX: 320,
    nightLampY: 198,
    nightLampRadius: 86,
    portalX: 524,
    portalY: 168,
  },
};

function drawRadialGlow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  innerColor: string
) {
  const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Renders bespoke, architecturally anchored 60 FPS pixel-art micro-animations
 * and day/night lighting on top of each of the 14 AI giant HQ backgrounds.
 */
export function drawHqBespokeAtmosphere(
  ctx: CanvasRenderingContext2D,
  companyId: CompanyId,
  rawNow: number,
  timeOfDayMinutes: number,
  reducedMotion = false
) {
  const profile = HQ_ATMOSPHERE_PROFILES[companyId];
  const now = reducedMotion ? 0 : rawNow;
  const period = getTimePeriod(timeOfDayMinutes);
  const isNight = period === 'night';
  const isSunset = period === 'sunset';

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // 1. Subtle night/sunset focal illumination halo tailored to each HQ landmark
  if (isNight || isSunset) {
    const breathe = reducedMotion ? 0.85 : 0.72 + ((Math.sin(now / 900) + 1) / 2) * 0.28;
    ctx.globalAlpha = isNight ? breathe : breathe * 0.65;
    drawRadialGlow(
      ctx,
      profile.nightLampX,
      profile.nightLampY,
      profile.nightLampRadius,
      profile.accentGlow
    );
    ctx.globalAlpha = 1;
  }

  // 2. Per-HQ bespoke ambient micro-animations anchored to actual pixel art features
  switch (companyId) {
    case 'nvidia': {
      // Liquid-cooling NVL72 green LED scan waves sweeping down 6 server columns
      const rackCols = [282, 306, 366, 396, 426, 466];
      rackCols.forEach((rx, idx) => {
        const y = 70 + Math.floor(((now * 0.045 + idx * 23) % 102));
        ctx.fillStyle = 'rgba(132, 204, 22, 0.55)';
        ctx.fillRect(rx, y, 8, 3);
        ctx.fillStyle = 'rgba(190, 242, 100, 0.85)';
        ctx.fillRect(rx + 2, y, 4, 2);
      });
      // Golden shimmer sweep over Jensen's leather jacket & trophy showcase
      const sweep = (now / 2600) % 1;
      if (sweep < 0.35) {
        const gx = Math.round(192 + (sweep / 0.35) * 62);
        ctx.fillStyle = 'rgba(254, 240, 138, 0.24)';
        ctx.fillRect(gx, 88, 5, 76);
      }
      break;
    }

    case 'openai': {
      // Holographic Stargate ring pulse + sunlit San Francisco atrium motes
      const pulse = 0.22 + ((Math.sin(now / 620) + 1) / 2) * 0.24;
      drawRadialGlow(ctx, 320, 96, 26, `rgba(125, 211, 252, ${pulse.toFixed(2)})`);
      for (let i = 0; i < 10; i++) {
        const mx = 172 + ((i * 37 + Math.round(Math.sin(now / 1500 + i) * 14)) % 280);
        const my = 152 + ((i * 23 + Math.round(Math.cos(now / 1300 + i * 1.4) * 10)) % 95);
        const a = 0.18 + ((Math.sin(now / 650 + i * 1.7) + 1) / 2) * 0.28;
        ctx.fillStyle = `rgba(254, 243, 199, ${a.toFixed(2)})`;
        ctx.fillRect(mx, my, 2, 2);
      }
      break;
    }

    case 'anthropic': {
      // Warm brass lanterns & glowing amber Constitutional crystal embers
      [242, 318, 392].forEach((lx, idx) => {
        const g = 0.16 + ((Math.sin(now / 700 + idx * 1.2) + 1) / 2) * 0.12;
        drawRadialGlow(ctx, lx, 82, 24, `rgba(253, 224, 71, ${g.toFixed(2)})`);
      });
      for (let i = 0; i < 8; i++) {
        const phase = ((now / 2200 + i * 0.14) % 1);
        const ex = Math.round(320 + Math.sin(now / 700 + i * 2.1) * 14);
        const ey = Math.round(176 - phase * 46);
        const a = Math.sin(phase * Math.PI) * 0.72;
        ctx.fillStyle = `rgba(253, 224, 71, ${a.toFixed(2)})`;
        ctx.fillRect(ex, ey, 2, 2);
      }
      break;
    }

    case 'deepmind': {
      // Rising AlphaFold DNA helix sparkles inside left glass tube + Move 37 Go stone pulse
      for (let i = 0; i < 7; i++) {
        const phase = (now / 1800 + i * 0.15) % 1;
        const hx = Math.round(230 + Math.sin(phase * Math.PI * 3 + i) * 9);
        const hy = Math.round(188 - phase * 62);
        ctx.fillStyle = i % 2 === 0 ? 'rgba(56, 189, 248, 0.78)' : 'rgba(253, 224, 71, 0.78)';
        ctx.fillRect(hx, hy, 2, 2);
      }
      // Subtle Move 37 golden highlight on right Go board
      const goPulse = 0.25 + ((Math.sin(now / 480) + 1) / 2) * 0.45;
      ctx.fillStyle = `rgba(250, 204, 21, ${goPulse.toFixed(2)})`;
      ctx.fillRect(455, 155, 4, 4);
      break;
    }

    case 'meta_hf': {
      // Neon tube breathing + blue Llama holographic glow + server packet LEDs
      const neon = 0.24 + ((Math.sin(now / 520) + 1) / 2) * 0.18;
      drawRadialGlow(ctx, 314, 148, 34, `rgba(56, 189, 248, ${neon.toFixed(2)})`);
      ctx.fillStyle = `rgba(232, 121, 249, ${(neon * 0.85).toFixed(2)})`;
      ctx.fillRect(162, 118, 66, 2);
      ctx.fillRect(386, 118, 86, 2);
      for (let i = 0; i < 6; i++) {
        const blink = Math.floor(now / 260 + i) % 3 === 0;
        if (!blink) continue;
        ctx.fillStyle = i % 2 === 0 ? '#38bdf8' : '#34d399';
        ctx.fillRect(432 + (i % 3) * 10, 150 + Math.floor(i / 3) * 14, 3, 2);
      }
      break;
    }

    case 'deepseek': {
      // 1. Delicate Longjing tea steam rising from celadon pot
      for (let i = 0; i < 4; i++) {
        const phase = (now / 1700 + i * 0.25) % 1;
        const sx = Math.round(230 + (i % 2) * 6 + Math.sin(phase * Math.PI * 2 + i) * 3);
        const sy = Math.round(180 - phase * 26);
        ctx.fillStyle = `rgba(226, 232, 240, ${(Math.sin(phase * Math.PI) * 0.55).toFixed(2)})`;
        ctx.fillRect(sx, sy, 2, 3);
      }
      // 2. Active MoE sparse-routing synaptic pulses firing on teal wall graph
      const nodes: Array<[number, number]> = [
        [376, 116],
        [406, 106],
        [442, 114],
        [388, 148],
        [420, 134],
        [448, 150],
      ];
      const activeIdx = Math.floor(now / 420) % nodes.length;
      const nextIdx = (activeIdx + 2) % nodes.length;
      const [x1, y1] = nodes[activeIdx];
      const [x2, y2] = nodes[nextIdx];
      const t = (now % 420) / 420;
      const px = Math.round(x1 + (x2 - x1) * t);
      const py = Math.round(y1 + (y2 - y1) * t);
      ctx.fillStyle = 'rgba(94, 234, 212, 0.92)';
      ctx.fillRect(px - 1, py - 1, 3, 3);
      ctx.fillStyle = 'rgba(45, 212, 191, 0.72)';
      ctx.fillRect(x1 - 2, y1 - 2, 4, 4);
      ctx.fillRect(x2 - 2, y2 - 2, 4, 4);
      // 3. Soft drifting bamboo-leaf glint across round West Lake window
      for (let i = 0; i < 4; i++) {
        const lx = Math.round(206 + ((now * 0.015 + i * 21) % 70));
        const ly = Math.round(112 + ((now * 0.012 + i * 19) % 58));
        ctx.fillStyle = 'rgba(134, 239, 172, 0.58)';
        ctx.fillRect(lx, ly, 3, 2);
      }
      break;
    }

    case 'qwen': {
      // Orbiting warm amber cloud-sparks around central orb + golden lantern pulse
      const pulse = 0.2 + ((Math.sin(now / 600) + 1) / 2) * 0.22;
      drawRadialGlow(ctx, 320, 140, 32, `rgba(251, 146, 60, ${pulse.toFixed(2)})`);
      for (let i = 0; i < 5; i++) {
        const ang = now / 900 + (i * Math.PI * 2) / 5;
        const ox = Math.round(320 + Math.cos(ang) * 20);
        const oy = Math.round(140 + Math.sin(ang) * 8);
        ctx.fillStyle = 'rgba(254, 240, 138, 0.85)';
        ctx.fillRect(ox, oy, 2, 2);
      }
      break;
    }

    case 'kimi': {
      // Twinkling deep-space stars inside arched crescent-moon observatory + silver token motes
      const stars: Array<[number, number]> = [
        [282, 86],
        [300, 72],
        [342, 76],
        [356, 98],
        [286, 136],
        [354, 142],
      ];
      stars.forEach(([sx, sy], i) => {
        const a = 0.25 + ((Math.sin(now / 420 + i * 1.9) + 1) / 2) * 0.72;
        ctx.fillStyle = `rgba(245, 208, 254, ${a.toFixed(2)})`;
        ctx.fillRect(sx, sy, 2, 2);
      });
      // Floating 2M-token memory sparkles rising near left & right purple bookshelves
      for (let i = 0; i < 6; i++) {
        const sideX = i % 2 === 0 ? 186 : 454;
        const phase = (now / 2400 + i * 0.19) % 1;
        const mx = Math.round(sideX + Math.sin(now / 800 + i) * 24);
        const my = Math.round(188 - phase * 76);
        ctx.fillStyle = `rgba(192, 132, 252, ${(Math.sin(phase * Math.PI) * 0.7).toFixed(2)})`;
        ctx.fillRect(mx, my, 2, 2);
      }
      break;
    }

    case 'zhipu': {
      // Subtle neural chalk-curve trace shimmer across academic blackboard + server blinks
      const scanX = Math.round(176 + ((now * 0.04) % 164));
      ctx.fillStyle = 'rgba(125, 211, 252, 0.28)';
      ctx.fillRect(scanX, 110, 3, 42);
      for (let i = 0; i < 6; i++) {
        if (Math.floor(now / 320 + i) % 2 !== 0) continue;
        ctx.fillStyle = 'rgba(129, 140, 248, 0.85)';
        ctx.fillRect(396 + (i % 3) * 12, 152 + Math.floor(i / 3) * 10, 3, 2);
      }
      break;
    }

    case 'doubao': {
      // Live creative audio-wave bars on left/right monitors + warm central volcano-core embers
      for (let b = 0; b < 8; b++) {
        const h1 = 3 + Math.floor(((Math.sin(now / 180 + b * 0.9) + 1) / 2) * 14);
        ctx.fillStyle = 'rgba(56, 189, 248, 0.65)';
        ctx.fillRect(154 + b * 11, 142 - h1, 5, h1);
        const h2 = 3 + Math.floor(((Math.cos(now / 200 + b * 1.1) + 1) / 2) * 12);
        ctx.fillStyle = 'rgba(192, 132, 252, 0.65)';
        ctx.fillRect(388 + b * 10, 148 - h2, 5, h2);
      }
      for (let i = 0; i < 6; i++) {
        const phase = (now / 1900 + i * 0.17) % 1;
        const ex = Math.round(320 + Math.sin(now / 600 + i * 2) * 14);
        const ey = Math.round(166 - phase * 76);
        ctx.fillStyle = `rgba(251, 146, 60, ${(Math.sin(phase * Math.PI) * 0.78).toFixed(2)})`;
        ctx.fillRect(ex, ey, 2, 2);
      }
      break;
    }

    case 'xai': {
      // Surging electric-cyan liquid-cooling pulses climbing vertical conduits around rockets
      const pipes = [194, 214, 418, 444];
      pipes.forEach((px, idx) => {
        const py = 176 - Math.floor(((now * 0.06 + idx * 29) % 94));
        ctx.fillStyle = 'rgba(34, 211, 238, 0.85)';
        ctx.fillRect(px, py, 4, 8);
      });
      // Industrial amber ceiling beacons
      if (Math.floor(now / 650) % 2 === 0) {
        ctx.fillStyle = 'rgba(251, 146, 60, 0.72)';
        ctx.fillRect(114, 58, 4, 3);
        ctx.fillRect(508, 58, 4, 3);
      }
      break;
    }

    case 'mistral': {
      // Golden Parisian sunset dust motes from Eiffel arched window + living wall flame embers
      for (let i = 0; i < 10; i++) {
        const mx = 186 + ((i * 29 + Math.round(Math.sin(now / 1400 + i) * 16)) % 175);
        const my = 128 + ((i * 21 + Math.round(Math.cos(now / 1200 + i * 1.3) * 12)) % 126);
        const a = 0.2 + ((Math.sin(now / 640 + i * 1.8) + 1) / 2) * 0.32;
        ctx.fillStyle = `rgba(254, 215, 170, ${a.toFixed(2)})`;
        ctx.fillRect(mx, my, 2, 2);
      }
      // Dancing embers over Mistral flame emblem
      for (let i = 0; i < 5; i++) {
        const phase = (now / 1100 + i * 0.21) % 1;
        const fx = Math.round(442 + Math.sin(now / 320 + i * 2.2) * 6);
        const fy = Math.round(142 - phase * 38);
        ctx.fillStyle =
          i % 2 === 0
            ? `rgba(253, 224, 71, ${(Math.sin(phase * Math.PI) * 0.85).toFixed(2)})`
            : `rgba(251, 146, 60, ${(Math.sin(phase * Math.PI) * 0.8).toFixed(2)})`;
        ctx.fillRect(fx, fy, 2, 2);
      }
      break;
    }

    case 'minimax': {
      // Live rhythmic spectrogram equalizer bars across wide recording booth screen
      for (let b = 0; b < 14; b++) {
        const wave = Math.sin(now / 160 + b * 0.75) * 0.5 + 0.5;
        const bh = 4 + Math.floor(wave * 18);
        ctx.fillStyle = b % 2 === 0 ? 'rgba(56, 189, 248, 0.62)' : 'rgba(244, 114, 182, 0.62)';
        ctx.fillRect(228 + b * 14, 102 - Math.floor(bh / 2), 6, bh);
      }
      // Acoustic pulse ring near center vocal mic
      const ring = (now % 1600) / 1600;
      ctx.strokeStyle = `rgba(244, 114, 182, ${((1 - ring) * 0.45).toFixed(2)})`;
      ctx.lineWidth = 1;
      ctx.strokeRect(
        Math.round(304 - ring * 18),
        Math.round(142 - ring * 10),
        Math.round(ring * 36),
        Math.round(ring * 20)
      );
      break;
    }

    case 'stepfun': {
      // Twinkling multimodal constellation mural + orbiting cyan armillary starlight
      const nodes: Array<[number, number]> = [
        [220, 126],
        [258, 92],
        [308, 114],
        [358, 96],
        [400, 122],
        [284, 152],
        [374, 148],
      ];
      nodes.forEach(([nx, ny], i) => {
        const a = 0.35 + ((Math.sin(now / 500 + i * 1.5) + 1) / 2) * 0.6;
        ctx.fillStyle = `rgba(254, 240, 138, ${a.toFixed(2)})`;
        ctx.fillRect(nx - 1, ny - 1, 3, 3);
      });
      for (let i = 0; i < 4; i++) {
        const ang = now / 760 + (i * Math.PI) / 2;
        const ox = Math.round(320 + Math.cos(ang) * 24);
        const oy = Math.round(196 + Math.sin(ang) * 9);
        ctx.fillStyle = 'rgba(94, 234, 212, 0.88)';
        ctx.fillRect(ox, oy, 2, 2);
      }
      break;
    }
  }

  // 3. Universal right-side purple CS336 Lab Portal rising rune sparks
  for (let i = 0; i < 4; i++) {
    const phase = (now / 1500 + i * 0.25) % 1;
    const rx = Math.round(profile.portalX + Math.sin(now / 520 + i * 1.8) * 12);
    const ry = Math.round(profile.portalY + 26 - phase * 54);
    const alpha = Math.sin(phase * Math.PI) * 0.72;
    ctx.fillStyle = i % 2 === 0 ? `rgba(192, 132, 252, ${alpha.toFixed(2)})` : `rgba(240, 171, 252, ${alpha.toFixed(2)})`;
    ctx.fillRect(rx, Math.max(24, Math.min(RPG_H - 24, ry)), 2, 2);
  }

  // Clamp check to keep symbol imported cleanly
  if (RPG_W < 0) ctx.clearRect(0, 0, 0, 0);

  ctx.restore();
}
