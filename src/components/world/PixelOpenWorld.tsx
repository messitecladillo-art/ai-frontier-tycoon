import React from 'react';
import { Compass, Home, Rocket, Train } from 'lucide-react';
import { pixelSfx } from '@/engine/audio/pixelSfx';
import { previewWeeklyEconomics } from '@/engine/game/economyEngine';
import {
  ALL_COMPANIES,
  COMPANY_SCENES,
  EAST_COMPANIES,
  FRONTIER_COMPANIES,
  WEST_COMPANIES,
  type CompanySceneDef,
} from '@/engine/game/worldData';
import type { CharacterSpriteId, CompanyId, GameState, LabId, WorldSceneId } from '@/engine/game/types';

const INTERNAL_W = 640;
const INTERNAL_H = 220;
const FLOOR_Y = 172;

const ALL_SPRITE_IDS: CharacterSpriteId[] = [
  'founder',
  'agent_bot',
  'client_ceo',
  'npc_jensen',
  'npc_sam',
  'npc_dario',
  'npc_demis',
  'npc_zuck',
  'npc_deepseek',
  'npc_qwen',
  'npc_kimi',
  'npc_zhipu',
  'npc_doubao',
  'npc_elon',
  'npc_mistral',
  'npc_minimax',
  'npc_stepfun',
];

interface InteractiveZone {
  x: number;
  width: number;
  label: string;
  accent: string;
  action: () => void;
}

interface FloatingTag {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
  bornAt: number;
}

interface PixelOpenWorldProps {
  gameState: GameState;
  onEnterScene: (scene: WorldSceneId) => void;
  onEnterLab: (lab: LabId) => void;
  onOpenMarket: () => void;
}

function isCompanyId(scene: WorldSceneId): scene is CompanyId {
  return scene in COMPANY_SCENES;
}

export const PixelOpenWorld: React.FC<PixelOpenWorldProps> = ({
  gameState,
  onEnterScene,
  onEnterLab,
  onOpenMarket,
}) => {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const stateRef = React.useRef(gameState);
  stateRef.current = gameState;

  const [promptHint, setPromptHint] = React.useState<{ label: string; action: () => void } | null>(
    null
  );

  // Preload all 17 side2 sprite sheets
  const spritesRef = React.useRef<Partial<Record<CharacterSpriteId, HTMLImageElement>>>({});
  React.useEffect(() => {
    ALL_SPRITE_IDS.forEach((id) => {
      const img = new Image();
      img.src = `/sprites/${id}_walk_side2.png`;
      img.onload = () => {
        spritesRef.current[id] = img;
      };
    });
  }, []);

  const actorsRef = React.useRef({
    founderX: 140,
    founderTargetX: null as number | null,
    pendingAction: null as (() => void) | null,
    founderFacing: 0 as 0 | 1,
    founderWalking: false,
    lastStepSfxAt: 0,
    keys: { left: false, right: false },

    agentX: 90,
    agentFacing: 0 as 0 | 1,
    agentWalking: false,

    npcX: 380,
    npcDir: -1 as 1 | -1,
    npcPauseUntil: 0,

    clientX: 540,
    clientDir: -1 as 1 | -1,
    clientPauseUntil: 0,

    floatingTags: [] as FloatingTag[],
    lastHistoryLen: gameState.financialHistory.length,
    lastCash: gameState.cashRmb,
    lastCredits: gameState.computeCredits,
    lastScene: gameState.currentScene,
  });

  // Pop live pixel gold/credit reward bursts whenever player earns cash or credits in world!
  React.useEffect(() => {
    const a = actorsRef.current;
    const now = performance.now();
    const cashDiff = gameState.cashRmb - a.lastCash;
    const credDiff = gameState.computeCredits - a.lastCredits;
    if (gameState.financialHistory.length === a.lastHistoryLen) {
      if (cashDiff > 0) {
        a.floatingTags.push({
          id: now + 11,
          x: a.founderX,
          y: FLOOR_Y - 62,
          text: `+¥${cashDiff.toLocaleString()}`,
          color: '#fbbf24',
          bornAt: now,
        });
      }
      if (credDiff > 0) {
        a.floatingTags.push({
          id: now + 12,
          x: a.founderX + 26,
          y: FLOOR_Y - 76,
          text: `+${credDiff}⚡积分`,
          color: '#22d3ee',
          bornAt: now + 80,
        });
      }
    }
    a.lastCash = gameState.cashRmb;
    a.lastCredits = gameState.computeCredits;
  }, [gameState.cashRmb, gameState.computeCredits, gameState.financialHistory.length]);

  React.useEffect(() => {
    const a = actorsRef.current;
    if (a.lastScene !== gameState.currentScene) {
      a.founderX = gameState.currentScene.startsWith('street_') ? 92 : 128;
      a.founderTargetX = null;
      a.founderFacing = 0;
      a.agentX = Math.max(40, a.founderX - 46);
      a.npcX = 365;
      a.lastScene = gameState.currentScene;
    }
  }, [gameState.currentScene]);

  React.useEffect(() => {
    const actors = actorsRef.current;
    if (gameState.financialHistory.length > actors.lastHistoryLen) {
      const report = gameState.financialHistory[gameState.financialHistory.length - 1];
      const now = performance.now();
      if (report.revenueRmb > 0) {
        actors.floatingTags.push({
          id: now + 1,
          x: 420,
          y: 96,
          text: `+¥${report.revenueRmb.toLocaleString()} 营收`,
          color: '#fbbf24',
          bornAt: now,
        });
      }
      if (report.apiOrComputeCostRmb > 0) {
        actors.floatingTags.push({
          id: now + 2,
          x: 310,
          y: 108,
          text: `-¥${report.apiOrComputeCostRmb.toLocaleString()} 算力`,
          color: '#38bdf8',
          bornAt: now + 100,
        });
      }
      if (report.hallucinationPenaltyRmb + report.oomPenaltyRmb > 0) {
        actors.floatingTags.push({
          id: now + 3,
          x: 210,
          y: 92,
          text: `-¥${(report.hallucinationPenaltyRmb + report.oomPenaltyRmb).toLocaleString()} 事故赔付!`,
          color: '#fb7185',
          bornAt: now + 220,
        });
      }
      actors.lastHistoryLen = gameState.financialHistory.length;
    } else if (gameState.financialHistory.length < actors.lastHistoryLen) {
      actors.lastHistoryLen = gameState.financialHistory.length;
    }
  }, [gameState.financialHistory]);

  const getZonesForScene = React.useCallback(
    (scene: WorldSceneId): InteractiveZone[] => {
      if (scene === 'street_west') {
        return [
          { x: 26, width: 44, label: '返回基地', accent: '#38bdf8', action: () => onEnterScene('home') },
          ...WEST_COMPANIES.map((c) => ({
            x: c.streetX,
            width: 82,
            label: `进入 ${c.shortName}`,
            accent: c.accentColor,
            action: () => onEnterScene(c.id),
          })),
          {
            x: 614,
            width: 46,
            label: '🚄 去东区·国产大道',
            accent: '#f59e0b',
            action: () => onEnterScene('street_east'),
          },
        ];
      }
      if (scene === 'street_east') {
        return [
          {
            x: 26,
            width: 46,
            label: '🚄 回西区·硅谷大道',
            accent: '#38bdf8',
            action: () => onEnterScene('street_west'),
          },
          ...EAST_COMPANIES.map((c) => ({
            x: c.streetX,
            width: 82,
            label: `进入 ${c.shortName}`,
            accent: c.accentColor,
            action: () => onEnterScene(c.id),
          })),
          {
            x: 614,
            width: 46,
            label: '🚀 去先锋区·超算街',
            accent: '#fb7185',
            action: () => onEnterScene('street_frontier'),
          },
        ];
      }
      if (scene === 'street_frontier') {
        return [
          {
            x: 26,
            width: 46,
            label: '🚄 回东区·国产大道',
            accent: '#f59e0b',
            action: () => onEnterScene('street_east'),
          },
          ...FRONTIER_COMPANIES.map((c) => ({
            x: c.streetX,
            width: 102,
            label: `进入 ${c.shortName}`,
            accent: c.accentColor,
            action: () => onEnterScene(c.id),
          })),
          {
            x: 614,
            width: 46,
            label: '🏠 返回基地',
            accent: '#34d399',
            action: () => onEnterScene('home'),
          },
        ];
      }
      if (scene === 'home') {
        return [
          {
            x: 48,
            width: 62,
            label: '🌆 西区硅谷',
            accent: '#38bdf8',
            action: () => onEnterScene('street_west'),
          },
          {
            x: 132,
            width: 62,
            label: '🏮 东区国产',
            accent: '#f59e0b',
            action: () => onEnterScene('street_east'),
          },
          {
            x: 216,
            width: 62,
            label: '🚀 先锋新区',
            accent: '#fb7185',
            action: () => onEnterScene('street_frontier'),
          },
          {
            x: 332,
            width: 78,
            label: '🔍 Lab 5 Agent指挥台',
            accent: '#f472b6',
            action: () => onEnterLab('lab5'),
          },
          {
            x: 446,
            width: 72,
            label: '🔍 Lab 3 显卡机柜',
            accent: '#fbbf24',
            action: () => onEnterLab('lab3'),
          },
          {
            x: 558,
            width: 82,
            label: '📈 全球智算交易所',
            accent: '#22d3ee',
            action: () => onOpenMarket(),
          },
        ];
      }
      if (!(scene in COMPANY_SCENES)) {
        return [];
      }
      const company = COMPANY_SCENES[scene as CompanyId];
      const backStreet: WorldSceneId =
        company.district === 'west'
          ? 'street_west'
          : company.district === 'east'
          ? 'street_east'
          : 'street_frontier';
      const backLabel =
        company.district === 'west' ? '西区' : company.district === 'east' ? '东区' : '先锋区';
      return [
        {
          x: 46,
          width: 64,
          label: `出门回${backLabel}大街`,
          accent: '#94a3b8',
          action: () => onEnterScene(backStreet),
        },
        {
          x: 560,
          width: 96,
          label: `🔍 深潜原理层 (${company.linkedLabId.toUpperCase()})`,
          accent: '#a78bfa',
          action: () => onEnterLab(company.linkedLabId),
        },
      ];
    },
    [onEnterLab, onEnterScene, onOpenMarket]
  );

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement instanceof HTMLInputElement ||
        document.activeElement instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        actorsRef.current.keys.left = true;
        actorsRef.current.founderTargetX = null;
        actorsRef.current.pendingAction = null;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        actorsRef.current.keys.right = true;
        actorsRef.current.founderTargetX = null;
        actorsRef.current.pendingAction = null;
      } else if (e.key === 'e' || e.key === 'E' || e.key === 'Enter') {
        const zones = getZonesForScene(stateRef.current.currentScene);
        const fx = actorsRef.current.founderX;
        const hit = zones.find((z) => Math.abs(z.x - fx) <= z.width / 2);
        if (hit) hit.action();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        actorsRef.current.keys.left = false;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        actorsRef.current.keys.right = false;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [getZonesForScene]);

  React.useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    let lastHintLabel = '';

    const drawSprite = (
      ctx: CanvasRenderingContext2D,
      id: CharacterSpriteId,
      centerX: number,
      footY: number,
      row: 0 | 1,
      frame: number,
      fallbackColor: string
    ) => {
      const img = spritesRef.current[id];
      const drawX = Math.round(centerX - 32);
      const drawY = Math.round(footY - 59);

      ctx.fillStyle = 'rgba(4, 7, 16, 0.55)';
      ctx.fillRect(Math.round(centerX - 13), Math.round(footY - 2), 26, 4);

      if (img && img.complete && img.naturalWidth >= 256) {
        ctx.drawImage(img, frame * 64, row * 64, 64, 64, drawX, drawY, 64, 64);
      } else {
        ctx.fillStyle = '#000000';
        ctx.fillRect(Math.round(centerX - 11), Math.round(footY - 40), 22, 38);
        ctx.fillStyle = fallbackColor;
        ctx.fillRect(Math.round(centerX - 9), Math.round(footY - 38), 18, 34);
      }
    };

    const drawBubble = (
      ctx: CanvasRenderingContext2D,
      cx: number,
      topY: number,
      text: string,
      borderColor: string
    ) => {
      ctx.font = 'bold 10px "Noto Sans SC", monospace';
      const padX = 7;
      const textW = ctx.measureText(text).width;
      const boxW = Math.ceil(textW + padX * 2);
      const boxH = 18;
      const bx = Math.max(8, Math.min(INTERNAL_W - boxW - 8, Math.round(cx - boxW / 2)));
      const by = Math.round(topY);

      ctx.fillStyle = '#0c1022';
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
    };

    const drawStreet = (
      ctx: CanvasRenderingContext2D,
      district: 'west' | 'east' | 'frontier',
      companies: CompanySceneDef[],
      gs: GameState,
      now: number,
      founderX: number
    ) => {
      const skyBands =
        district === 'west'
          ? ['#0c132b', '#121d40', '#1a2954', '#26345e']
          : district === 'east'
          ? ['#140f29', '#1e163d', '#2b1b47', '#35224c']
          : ['#091722', '#102436', '#173145', '#213d52'];
      skyBands.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.fillRect(0, i * 28, INTERNAL_W, 28);
      });

      // Twinkling stars + drifting neon pixel motes
      ctx.fillStyle = '#e2e8f0';
      for (let i = 0; i < 24; i++) {
        const sx = (i * 53 + (district === 'east' ? 19 : district === 'frontier' ? 37 : 7)) % INTERNAL_W;
        const sy = (i * 19 + 8) % 58;
        if (Math.floor(now / 500 + i) % 3 !== 0) {
          ctx.fillRect(sx, sy, 2, 2);
        }
      }

      // Distant city silhouette
      ctx.fillStyle =
        district === 'west' ? '#0e1630' : district === 'east' ? '#17112e' : '#0b1e2d';
      for (let x = 0; x < INTERNAL_W; x += 28) {
        const h = 24 + ((x * 13) % 36);
        ctx.fillRect(x, FLOOR_Y - 56 - h, 24, h + 56);
      }

      // Sidewalk & road
      ctx.fillStyle = '#252d47';
      ctx.fillRect(0, FLOOR_Y - 8, INTERNAL_W, 14);
      ctx.fillStyle = '#141929';
      ctx.fillRect(0, FLOOR_Y + 6, INTERNAL_W, INTERNAL_H - FLOOR_Y - 6);
      ctx.fillStyle =
        district === 'west' ? '#38bdf8' : district === 'east' ? '#fbbf24' : '#2dd4bf';
      for (let x = 14; x < INTERNAL_W; x += 36) {
        ctx.fillRect(x, FLOOR_Y + 18, 18, 2);
      }

      const bw = district === 'frontier' ? 104 : 88;
      companies.forEach((c) => {
        const bx = c.streetX - bw / 2;
        const bh = 104;
        const by = FLOOR_Y - bh;
        const isNear = Math.abs(founderX - c.streetX) <= bw / 2;
        const taskDone = gs.completedAppTaskIds.includes(c.appTask.id);

        ctx.fillStyle = c.wallColor;
        ctx.fillRect(bx, by, bw, bh);
        ctx.fillStyle = c.roofColor;
        ctx.fillRect(bx - 3, by - 10, bw + 6, 14);
        ctx.strokeStyle = isNear ? '#ffffff' : c.accentColor;
        ctx.lineWidth = 2;
        ctx.strokeRect(bx, by, bw, bh);

        ctx.fillStyle = '#090d1a';
        ctx.fillRect(c.streetX - 28, by - 22, 56, 16);
        ctx.strokeStyle = c.accentColor;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(c.streetX - 28, by - 22, 56, 16);
        const asset = gs.market?.companies?.[c.id];
        const pctStr = asset
          ? `${asset.weeklyChangePct >= 0 ? '+' : ''}${asset.weeklyChangePct}%`
          : c.iconGlyph;
        ctx.fillStyle = asset
          ? asset.weeklyChangePct >= 0
            ? '#34d399'
            : '#fb7185'
          : c.accentColor;
        ctx.font = 'bold 8px "Silkscreen", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${asset ? asset.ticker : c.iconGlyph} ${asset ? pctStr : ''}`.trim(), c.streetX, by - 14);

        for (let wx = bx + 10; wx <= bx + bw - 22; wx += 22) {
          ctx.fillStyle = 'rgba(255,255,255,0.08)';
          ctx.fillRect(wx, by + 16, 14, 18);
          ctx.fillStyle = c.accentColor;
          ctx.globalAlpha = 0.35;
          ctx.fillRect(wx + 2, by + 18, 10, 6);
          ctx.globalAlpha = 1;
        }

        ctx.fillStyle = '#0b1020';
        ctx.fillRect(bx + 4, by + 40, bw - 8, 18);
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 10px "Noto Sans SC", sans-serif';
        ctx.fillText(c.shortName, c.streetX, by + 49);

        ctx.fillStyle = isNear ? c.accentColor : '#1e293b';
        ctx.globalAlpha = isNear ? 0.45 : 1;
        ctx.fillRect(c.streetX - 14, FLOOR_Y - 36, 28, 36);
        ctx.globalAlpha = 1;
        ctx.strokeStyle = c.accentColor;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(c.streetX - 14, FLOOR_Y - 36, 28, 36);

        if (!taskDone) {
          const bob = Math.floor((now / 320) % 2) * -3;
          ctx.fillStyle = '#f59e0b';
          ctx.fillRect(c.streetX + bw / 2 - 18, by - 24 + bob, 14, 14);
          ctx.fillStyle = '#090d1a';
          ctx.font = 'bold 11px monospace';
          ctx.fillText('!', c.streetX + bw / 2 - 11, by - 16.5 + bob);
        } else {
          ctx.fillStyle = '#10b981';
          ctx.fillRect(c.streetX + bw / 2 - 18, by - 22, 14, 14);
          ctx.fillStyle = '#052e16';
          ctx.font = 'bold 10px monospace';
          ctx.fillText('✓', c.streetX + bw / 2 - 11, by - 14.5);
        }

        // Real-life iconic founder standing outside storefront greeting passersby!
        const npcFacing: 0 | 1 = founderX >= c.streetX + 18 ? 0 : 1;
        const npcIdleFrame = isNear ? Math.floor(now / 260) % 4 : 0;
        drawSprite(ctx, c.npcSprite, c.streetX + 20, FLOOR_Y + 3, npcFacing, npcIdleFrame, c.accentColor);
      });

      const drawGate = (gx: number, topLabel: string, botLabel: string, color: string) => {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(gx - 22, FLOOR_Y - 58, 44, 58);
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.strokeRect(gx - 22, FLOOR_Y - 58, 44, 58);
        ctx.fillStyle = color;
        ctx.font = 'bold 9px "Noto Sans SC", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(topLabel, gx, FLOOR_Y - 40);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillText(botLabel, gx, FLOOR_Y - 24);
      };

      if (district === 'west') {
        drawGate(24, '← 基地', '回小窝', '#38bdf8');
        drawGate(616, '东区 →', '国产街', '#f59e0b');
      } else if (district === 'east') {
        drawGate(24, '← 西区', '硅谷街', '#38bdf8');
        drawGate(616, '先锋 →', '超算街', '#fb7185');
      } else {
        drawGate(24, '← 东区', '国产街', '#f59e0b');
        drawGate(616, '基地 →', '回小窝', '#34d399');
      }
    };

    const drawHomeInterior = (
      ctx: CanvasRenderingContext2D,
      gs: GameState,
      now: number,
      founderX: number
    ) => {
      const stage = gs.market?.ownModel?.launched
        ? 4
        : gs.cashRmb >= 120000 || gs.completedLabs.lab5
        ? 3
        : gs.cashRmb >= 20000 || gs.stack.ownedGpuIds.length > 0
        ? 2
        : 1;

      ctx.fillStyle =
        stage === 1 ? '#1e1b2e' : stage === 2 ? '#141c33' : stage === 3 ? '#0f172a' : '#12182b';
      ctx.fillRect(0, 0, INTERNAL_W, FLOOR_Y);
      ctx.fillStyle = stage === 1 ? '#2e253d' : stage === 4 ? '#232038' : '#1c2540';
      ctx.fillRect(0, FLOOR_Y, INTERNAL_W, INTERNAL_H - FLOOR_Y);

      ctx.fillStyle = stage === 4 ? 'rgba(251,191,36,0.05)' : 'rgba(255,255,255,0.03)';
      for (let y = 16; y < FLOOR_Y - 12; y += 20) {
        for (let x = 0; x < INTERNAL_W; x += 36) {
          ctx.fillRect(x, y, 32, 16);
        }
      }

      const stageName =
        stage === 1
          ? 'LV.1 城中村出租屋（起步小窝）'
          : stage === 2
          ? 'LV.2 极客算力车库（初具规模）'
          : stage === 3
          ? 'LV.3 霓虹智算总部（商业帝国）'
          : `LV.4 全球第 15 巨头总部 · Arena #${gs.market?.ownModel?.arenaRank ?? 1}`;
      ctx.fillStyle = '#090d1a';
      ctx.fillRect(190, 12, 260, 20);
      ctx.strokeStyle = stage >= 3 ? '#fbbf24' : '#38bdf8';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(190, 12, 260, 20);
      ctx.fillStyle = stage >= 3 ? '#fde68a' : '#7dd3fc';
      ctx.font = 'bold 10px "Noto Sans SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(stageName, 320, 22);

      const drawExitDoor = (dx: number, title: string, accent: string) => {
        const near = Math.abs(founderX - dx) < 34;
        ctx.fillStyle = near ? 'rgba(56,189,248,0.22)' : '#12182b';
        ctx.fillRect(dx - 24, FLOOR_Y - 72, 48, 72);
        ctx.strokeStyle = near ? '#ffffff' : accent;
        ctx.lineWidth = 2;
        ctx.strokeRect(dx - 24, FLOOR_Y - 72, 48, 72);
        ctx.fillStyle = accent;
        ctx.font = 'bold 9px "Noto Sans SC", sans-serif';
        ctx.fillText(title, dx, FLOOR_Y - 82);
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(dx + 12, FLOOR_Y - 38, 4, 6);
      };
      drawExitDoor(48, '🌆 西区硅谷', '#38bdf8');
      drawExitDoor(132, '🏮 东区国产', '#f59e0b');
      drawExitDoor(216, '🚀 先锋新区', '#fb7185');

      // Agent Desk (Lab 5)
      const nearAgentDesk = Math.abs(founderX - 332) < 42;
      ctx.fillStyle = '#252f52';
      ctx.fillRect(294, FLOOR_Y - 26, 76, 26);
      ctx.fillStyle = '#090f20';
      ctx.fillRect(304, FLOOR_Y - 56, 56, 28);
      ctx.strokeStyle = nearAgentDesk ? '#ffffff' : '#f472b6';
      ctx.lineWidth = 2;
      ctx.strokeRect(304, FLOOR_Y - 56, 56, 28);
      ctx.fillStyle = '#22d3ee';
      ctx.fillRect(312, FLOOR_Y - 46, 8, 8);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(328, FLOOR_Y - 49, 8, 8);
      ctx.fillStyle = '#34d399';
      ctx.fillRect(344, FLOOR_Y - 44, 8, 8);
      ctx.fillStyle = '#f9a8d4';
      ctx.font = 'bold 9px "Noto Sans SC", sans-serif';
      ctx.fillText('Agent桌 (Lab5)', 332, FLOOR_Y - 66);

      // Local GPU Rack (Lab 3)
      const hasGpu = gs.stack.ownedGpuIds.length > 0;
      const nearRack = Math.abs(founderX - 446) < 38;
      ctx.fillStyle = hasGpu ? '#162436' : '#131726';
      ctx.fillRect(422, FLOOR_Y - 72, 48, 72);
      ctx.strokeStyle = gs.stack.isOom
        ? '#fb7185'
        : nearRack
        ? '#ffffff'
        : hasGpu
        ? '#76b900'
        : '#3b4a73';
      ctx.lineWidth = 2;
      ctx.strokeRect(422, FLOOR_Y - 72, 48, 72);
      for (let r = 0; r < 4; r++) {
        const ry = FLOOR_Y - 64 + r * 15;
        ctx.fillStyle = hasGpu ? '#24354d' : '#1b2036';
        ctx.fillRect(428, ry, 36, 10);
        const blink = Math.floor(now / 260 + r) % 2 === 0;
        ctx.fillStyle = gs.stack.isOom
          ? blink
            ? '#fb7185'
            : '#7f1d1d'
          : hasGpu
          ? blink
            ? '#76b900'
            : '#22d3ee'
          : '#475569';
        ctx.fillRect(456, ry + 3, 5, 4);
      }
      ctx.fillStyle = hasGpu ? '#bef264' : '#94a3b8';
      ctx.fillText(hasGpu ? '老黄机柜' : '空机位(云API)', 446, FLOOR_Y - 82);

      // Global AI Exchange Bloomberg Terminal Kiosk!
      const nearExchange = Math.abs(founderX - 558) < 42;
      ctx.fillStyle = '#0b1829';
      ctx.fillRect(522, FLOOR_Y - 72, 72, 72);
      ctx.strokeStyle = nearExchange ? '#ffffff' : '#22d3ee';
      ctx.lineWidth = 2;
      ctx.strokeRect(522, FLOOR_Y - 72, 72, 72);
      // Mini live candlestick pixel bars on screen
      for (let i = 0; i < 6; i++) {
        const h = 8 + Math.round(((Math.sin(now / 280 + i * 1.1) + 1) / 2) * 26);
        ctx.fillStyle = i % 3 === 1 ? '#fb7185' : '#34d399';
        ctx.fillRect(530 + i * 10, FLOOR_Y - 22 - h, 6, h);
      }
      ctx.fillStyle = '#67e8f9';
      ctx.font = 'bold 9px "Noto Sans SC", sans-serif';
      ctx.fillText('📈 全球交易所', 558, FLOOR_Y - 82);
    };

    const drawCompanyInterior = (
      ctx: CanvasRenderingContext2D,
      company: CompanySceneDef,
      gs: GameState,
      now: number,
      founderX: number
    ) => {
      ctx.fillStyle = company.wallColor;
      ctx.fillRect(0, 0, INTERNAL_W, FLOOR_Y);
      ctx.fillStyle = company.roofColor;
      ctx.fillRect(0, 0, INTERNAL_W, 24);
      ctx.fillStyle = '#181e34';
      ctx.fillRect(0, FLOOR_Y, INTERNAL_W, INTERNAL_H - FLOOR_Y);

      ctx.strokeStyle = company.accentColor;
      ctx.globalAlpha = 0.1;
      ctx.lineWidth = 1;
      for (let x = 24; x < INTERNAL_W; x += 48) {
        ctx.beginPath();
        ctx.moveTo(x, 24);
        ctx.lineTo(x, FLOOR_Y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      ctx.fillStyle = '#090d1a';
      ctx.fillRect(156, 4, 328, 22);
      ctx.strokeStyle = company.accentColor;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(156, 4, 328, 22);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px "Noto Sans SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${company.name}  ·  ${company.tributeLabel}`, 320, 15);

      const nearExit = Math.abs(founderX - 46) < 38;
      ctx.fillStyle = nearExit ? 'rgba(255,255,255,0.12)' : '#101526';
      ctx.fillRect(22, FLOOR_Y - 78, 48, 78);
      ctx.strokeStyle = nearExit ? '#ffffff' : '#64748b';
      ctx.lineWidth = 2;
      ctx.strokeRect(22, FLOOR_Y - 78, 48, 78);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = 'bold 9px "Noto Sans SC", sans-serif';
      ctx.fillText('← 返回大街', 46, FLOOR_Y - 88);

      // Centerpiece signature thematic wall
      ctx.fillStyle = '#0c1122';
      ctx.fillRect(175, 42, 270, 82);
      ctx.strokeStyle = company.accentColor;
      ctx.lineWidth = 2;
      ctx.strokeRect(175, 42, 270, 82);

      const pulse = Math.sin(now / 320) * 0.35 + 0.65;
      if (company.id === 'nvidia') {
        ctx.fillStyle = `rgba(118, 185, 0, ${0.25 * pulse})`;
        ctx.fillRect(200, 52, 64, 62);
        ctx.strokeStyle = '#76b900';
        ctx.strokeRect(204, 56, 56, 54);
        for (let r = 0; r < 4; r++) {
          for (let c = 0; c < 4; c++) {
            ctx.fillStyle = (r + c) % 2 === 0 ? '#76b900' : '#365314';
            ctx.fillRect(210 + c * 12, 62 + r * 12, 8, 8);
          }
        }
        ctx.fillStyle = '#d9f99d';
        ctx.font = 'bold 10px monospace';
        ctx.fillText('RTX 4090 / A100 / H100', 352, 74);
        ctx.fillStyle = '#86efac';
        ctx.fillText('CUDA · VRAM · TENSOR', 352, 94);
      } else if (company.id === 'deepseek') {
        ctx.fillStyle = '#2563eb';
        ctx.fillRect(205, 70, 44, 24);
        ctx.fillRect(249, 76, 12, 12);
        ctx.fillRect(261, 68, 8, 10);
        ctx.fillStyle = '#93c5fd';
        ctx.fillRect(212, 76, 6, 6);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 10px monospace';
        ctx.fillText('DeepSeek R1/V4 · MoE', 352, 74);
        ctx.fillStyle = '#34d399';
        ctx.fillText('GRPO + API 降本 80%!', 352, 94);
      } else if (company.id === 'xai') {
        // Pixel Rocket + 100K Liquid-Cooled Cluster!
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(222, 54, 14, 36);
        ctx.fillRect(216, 78, 26, 12);
        const flame = Math.floor(now / 120) % 2 === 0 ? 12 : 8;
        ctx.fillStyle = '#f97316';
        ctx.fillRect(224, 90, 10, flame);
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 10px monospace';
        ctx.fillText('COLOSSUS 100K GPUs', 352, 74);
        ctx.fillStyle = '#fb923c';
        ctx.fillText('REAL-TIME X STREAM', 352, 94);
      } else if (company.id === 'minimax') {
        // Floating audio/video waveform bars
        for (let i = 0; i < 8; i++) {
          const bh = 10 + Math.round(((Math.sin(now / 180 + i * 0.9) + 1) / 2) * 40);
          ctx.fillStyle = i % 2 === 0 ? '#fb7185' : '#fbbf24';
          ctx.fillRect(194 + i * 12, 110 - bh, 8, bh);
        }
        ctx.fillStyle = '#ffe4e6';
        ctx.font = 'bold 10px monospace';
        ctx.fillText('MiniMax 海螺音影工坊', 362, 74);
        ctx.fillStyle = '#fb7185';
        ctx.fillText('VIDEO · VOICE · 1M CTX', 362, 94);
      } else {
        for (let i = 0; i < 8; i++) {
          const bh = 12 + Math.round(((Math.sin(now / 300 + i * 0.8) + 1) / 2) * 34);
          ctx.fillStyle = company.accentColor;
          ctx.globalAlpha = 0.65;
          ctx.fillRect(194 + i * 14, 112 - bh, 9, bh);
        }
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 10px "Noto Sans SC", sans-serif';
        ctx.fillText(company.positioning.slice(0, 18), 366, 74);
        ctx.fillStyle = company.accentColor;
        ctx.font = 'bold 9px monospace';
        ctx.fillText(`[ ${company.iconGlyph} LAB ONLINE ]`, 366, 96);
      }

      // Right Glowing CS336 Principle Portal
      const labDone = gs.completedLabs[company.linkedLabId];
      const nearPortal = Math.abs(founderX - 560) < 52;
      ctx.fillStyle = labDone ? '#064e3b' : '#1e133a';
      ctx.fillRect(520, FLOOR_Y - 82, 80, 82);
      ctx.strokeStyle = nearPortal ? '#ffffff' : labDone ? '#34d399' : '#a78bfa';
      ctx.lineWidth = 2;
      ctx.strokeRect(520, FLOOR_Y - 82, 80, 82);
      const pBob = Math.round(Math.sin(now / 220) * 3);
      ctx.fillStyle = labDone ? '#34d399' : '#c084fc';
      ctx.fillRect(548, FLOOR_Y - 52 + pBob, 24, 24);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(556, FLOOR_Y - 44 + pBob, 8, 8);
      ctx.fillStyle = labDone ? '#a7f3d0' : '#e9d5ff';
      ctx.font = 'bold 9px "Noto Sans SC", sans-serif';
      ctx.fillText(`🔍 原理层 (${company.linkedLabId.toUpperCase()})`, 560, FLOOR_Y - 92);
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      const canvas = canvasRef.current;
      if (!canvas) {
        rafId = requestAnimationFrame(tick);
        return;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.imageSmoothingEnabled = false;

      const gs = stateRef.current;
      const a = actorsRef.current;
      const zones = getZonesForScene(gs.currentScene);

      let moveDir = 0;
      if (a.keys.left) moveDir -= 1;
      if (a.keys.right) moveDir += 1;

      if (moveDir !== 0) {
        a.founderX = Math.max(24, Math.min(INTERNAL_W - 24, a.founderX + moveDir * 130 * dt));
        a.founderFacing = moveDir > 0 ? 0 : 1;
        a.founderWalking = true;
      } else if (a.founderTargetX !== null) {
        const diff = a.founderTargetX - a.founderX;
        if (Math.abs(diff) <= 4) {
          a.founderX = a.founderTargetX;
          a.founderTargetX = null;
          a.founderWalking = false;
          if (a.pendingAction) {
            const act = a.pendingAction;
            a.pendingAction = null;
            act();
          }
        } else {
          const d = diff > 0 ? 1 : -1;
          a.founderX += d * 155 * dt;
          a.founderFacing = d > 0 ? 0 : 1;
          a.founderWalking = true;
        }
      } else {
        a.founderWalking = false;
      }

      if (a.founderWalking && now - a.lastStepSfxAt > 360) {
        pixelSfx.step();
        a.lastStepSfxAt = now;
      }

      const desiredAgentX = a.founderX + (a.founderFacing === 0 ? -44 : 44);
      const aDiff = desiredAgentX - a.agentX;
      if (Math.abs(aDiff) > 6) {
        const dir = aDiff > 0 ? 1 : -1;
        a.agentX += dir * Math.min(Math.abs(aDiff), 108 * dt);
        a.agentFacing = dir > 0 ? 0 : 1;
        a.agentWalking = true;
      } else {
        a.agentWalking = false;
      }

      if (now > a.npcPauseUntil) {
        a.npcX += a.npcDir * 24 * dt;
        if (a.npcX < 280) {
          a.npcDir = 1;
          a.npcPauseUntil = now + 2200;
        } else if (a.npcX > 425) {
          a.npcDir = -1;
          a.npcPauseUntil = now + 2400;
        }
      }
      if (now > a.clientPauseUntil) {
        a.clientX += a.clientDir * 20 * dt;
        if (a.clientX < 515) {
          a.clientDir = 1;
          a.clientPauseUntil = now + 2000;
        } else if (a.clientX > 596) {
          a.clientDir = -1;
          a.clientPauseUntil = now + 2400;
        }
      }

      const hitZone = zones.find((z) => Math.abs(z.x - a.founderX) <= z.width / 2) ?? null;
      const nextHintLabel = hitZone?.label ?? '';
      if (nextHintLabel !== lastHintLabel) {
        lastHintLabel = nextHintLabel;
        setPromptHint(hitZone ? { label: hitZone.label, action: hitZone.action } : null);
      }

      if (gs.currentScene === 'street_west') {
        drawStreet(ctx, 'west', WEST_COMPANIES, gs, now, a.founderX);
      } else if (gs.currentScene === 'street_east') {
        drawStreet(ctx, 'east', EAST_COMPANIES, gs, now, a.founderX);
      } else if (gs.currentScene === 'street_frontier') {
        drawStreet(ctx, 'frontier', FRONTIER_COMPANIES, gs, now, a.founderX);
      } else if (gs.currentScene === 'home') {
        drawHomeInterior(ctx, gs, now, a.founderX);
      } else if (isCompanyId(gs.currentScene)) {
        drawCompanyInterior(ctx, COMPANY_SCENES[gs.currentScene], gs, now, a.founderX);
      }

      const walkFrame = Math.floor(now / 180) % 4;

      if (gs.currentScene === 'home') {
        const preview = previewWeeklyEconomics(gs);
        drawSprite(
          ctx,
          'client_ceo',
          a.clientX,
          FLOOR_Y + 6,
          a.clientDir > 0 ? 0 : 1,
          now > a.clientPauseUntil ? walkFrame : 0,
          '#f59e0b'
        );
        const clientQuote = gs.stack.isOom
          ? '显卡OOM宕机啦！快修！'
          : preview.effectiveHallucinationPct > 14
          ? '客服幻觉有点高，去逛大厂优化下！'
          : gs.completedLabs.lab5
          ? '全自动Agent真香，续单！'
          : '有私有部署或MCP Agent方案吗？';
        if (Math.floor(now / 4000) % 2 === 0) {
          drawBubble(ctx, a.clientX, FLOOR_Y - 72, clientQuote, '#fbbf24');
        }
      } else if (isCompanyId(gs.currentScene)) {
        const company = COMPANY_SCENES[gs.currentScene];
        drawSprite(
          ctx,
          company.npcSprite,
          a.npcX,
          FLOOR_Y + 6,
          a.npcDir > 0 ? 0 : 1,
          now > a.npcPauseUntil ? walkFrame : 0,
          company.accentColor
        );
        const shortQuote =
          company.npcQuote.length > 22 ? `${company.npcQuote.slice(0, 22)}…` : company.npcQuote;
        drawBubble(ctx, a.npcX, FLOOR_Y - 72, `${company.npcName}：${shortQuote}`, company.accentColor);
      }

      drawSprite(
        ctx,
        'agent_bot',
        a.agentX,
        FLOOR_Y + 9,
        a.agentFacing,
        a.agentWalking ? walkFrame : 0,
        '#22d3ee'
      );

      drawSprite(
        ctx,
        'founder',
        a.founderX,
        FLOOR_Y + 12,
        a.founderFacing,
        a.founderWalking ? walkFrame : 0,
        '#38bdf8'
      );

      if (hitZone) {
        drawBubble(ctx, a.founderX, FLOOR_Y - 72, `[E] ${hitZone.label}`, hitZone.accent);
      }

      a.floatingTags = a.floatingTags.filter((tag) => now - tag.bornAt < 2200);
      a.floatingTags.forEach((tag) => {
        const age = Math.max(0, now - tag.bornAt) / 2200;
        const y = tag.y - age * 32;
        ctx.globalAlpha = Math.max(0, 1 - age * 0.9);
        ctx.font = 'bold 12px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#000000';
        ctx.fillText(tag.text, tag.x + 1, y + 1);
        ctx.fillStyle = tag.color;
        ctx.fillText(tag.text, tag.x, y);
        ctx.globalAlpha = 1;
      });

      ctx.fillStyle = '#080c18';
      ctx.fillRect(0, INTERNAL_H - 20, INTERNAL_W, 20);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px "JetBrains Mono", "Noto Sans SC", monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const sceneTitle =
        gs.currentScene === 'home'
          ? '我的基地'
          : gs.currentScene === 'street_west'
          ? '西区 · 硅谷算力大道'
          : gs.currentScene === 'street_east'
          ? '东区 · 东方智算大道'
          : gs.currentScene === 'street_frontier'
          ? '先锋区 · 超算与多模态大道'
          : gs.currentScene in COMPANY_SCENES
          ? COMPANY_SCENES[gs.currentScene as CompanyId].name
          : gs.currentScene;
      ctx.fillText(
        `位置: ${sceneTitle}  |  [A/D] 散步  |  [点击门面/E] 进门  |  已探索巨头: ${
          gs.visitedSceneIds.filter((s) => s in COMPANY_SCENES).length
        }/${ALL_COMPANIES.length}`,
        10,
        INTERNAL_H - 10
      );

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [getZonesForScene]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = ((e.clientX - rect.left) / rect.width) * INTERNAL_W;
    const zones = getZonesForScene(gameState.currentScene);
    const hit = zones.find((z) => Math.abs(z.x - clickX) <= z.width / 2);
    if (hit) {
      if (Math.abs(actorsRef.current.founderX - hit.x) <= hit.width / 2 + 16) {
        actorsRef.current.pendingAction = null;
        hit.action();
      } else {
        actorsRef.current.founderTargetX = hit.x;
        actorsRef.current.pendingAction = hit.action;
      }
    } else {
      actorsRef.current.pendingAction = null;
      actorsRef.current.founderTargetX = Math.max(24, Math.min(INTERNAL_W - 24, clickX));
    }
  };

  return (
    <div className="pixel-panel p-2.5">
      {/* 3-District Fast-Travel Metro Bar */}
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-0.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-pixel mr-1 flex items-center gap-1 text-[10px] text-cyan-300">
            <Compass className="h-3.5 w-3.5" /> 全球三区快轨
          </span>

          <button
            type="button"
            onClick={() => onEnterScene('home')}
            className={`px-2 py-1 text-[11px] font-bold cursor-pointer ${
              gameState.currentScene === 'home' ? 'pixel-btn-cyan' : 'pixel-btn text-slate-300'
            }`}
          >
            <Home className="mr-1 inline h-3 w-3" />
            基地
          </button>

          <button
            type="button"
            onClick={() => onEnterScene('street_west')}
            className={`px-2 py-1 text-[11px] font-bold cursor-pointer ${
              gameState.currentScene === 'street_west'
                ? 'pixel-btn-cyan'
                : 'pixel-btn text-sky-300'
            }`}
          >
            <Train className="mr-1 inline h-3 w-3" />
            西区·硅谷 (5)
          </button>

          <button
            type="button"
            onClick={() => onEnterScene('street_east')}
            className={`px-2 py-1 text-[11px] font-bold cursor-pointer ${
              gameState.currentScene === 'street_east'
                ? 'pixel-btn-amber'
                : 'pixel-btn text-amber-300'
            }`}
          >
            <Train className="mr-1 inline h-3 w-3" />
            东区·国产 (5)
          </button>

          <button
            type="button"
            onClick={() => onEnterScene('street_frontier')}
            className={`px-2 py-1 text-[11px] font-bold cursor-pointer ${
              gameState.currentScene === 'street_frontier'
                ? 'pixel-btn-emerald'
                : 'pixel-btn text-teal-300'
            }`}
          >
            <Rocket className="mr-1 inline h-3 w-3" />
            先锋区·超算多模态 (4)
          </button>
        </div>

        {promptHint && (
          <button
            type="button"
            onClick={promptHint.action}
            className="pixel-btn-emerald px-3 py-1 text-xs font-black cursor-pointer"
          >
            [E] {promptHint.label}
          </button>
        )}
      </div>

      {/* Main 2D Side-Scroller Pixel World Canvas */}
      <div className="relative overflow-hidden border-2 border-[#2a355c] bg-[#080c18]">
        <canvas
          ref={canvasRef}
          width={INTERNAL_W}
          height={INTERNAL_H}
          onClick={handleCanvasClick}
          className="pixelated block h-auto w-full cursor-pointer"
        />
      </div>

      {/* 14 Global & China AI Giants Direct Teleport Strip */}
      <div className="mt-2.5 grid grid-cols-2 gap-1.5 sm:grid-cols-7">
        {ALL_COMPANIES.map((c) => {
          const active = gameState.currentScene === c.id;
          const done = gameState.completedAppTaskIds.includes(c.appTask.id);
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => onEnterScene(c.id)}
              className={`flex flex-col items-start px-2 py-1 text-left cursor-pointer transition-all ${
                active
                  ? 'border-2 border-white bg-[#233256]'
                  : 'border-2 border-[#252e4d] bg-[#101426] hover:border-cyan-400/70'
              }`}
            >
              <div className="flex w-full items-center justify-between">
                <span className="font-pixel text-[9px]" style={{ color: c.accentColor }}>
                  {c.iconGlyph}
                </span>
                <span className={`text-[9px] font-bold ${done ? 'text-emerald-400' : 'text-amber-400'}`}>
                  {done ? '✓' : '!'}
                </span>
              </div>
              <span className="mt-0.5 truncate text-[11px] font-bold text-slate-100">
                {c.shortName}
              </span>
              <span className="truncate text-[9px] text-slate-400">{c.npcName}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
