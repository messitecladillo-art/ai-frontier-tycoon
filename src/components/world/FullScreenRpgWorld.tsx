import React from 'react';
import { ensureAudioUnlocked, pixelSfx } from '@/engine/audio/pixelSfx';
import { FOUNDER_STORIES } from '@/engine/game/storyData';
import {
  COMPANY_SCENES,
  EAST_COMPANIES,
  FRONTIER_COMPANIES,
  WEST_COMPANIES,
} from '@/engine/game/worldData';
import type { CharacterSpriteId, CompanyId, GameState, LabId, WorldSceneId } from '@/engine/game/types';
import {
  drawCompanyInteriorRoom,
  drawHomeStudioBase,
  drawPixelSprite,
  drawSpeechBubble,
  drawTownStreet,
  drawWeatherAndLightingOverlay,
  RPG_H,
  RPG_W,
} from '@/engine/world/rpgSceneRenderer';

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

interface InteractiveHotspot {
  id: string;
  x: number;
  y: number;
  rx: number;
  ry: number;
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

interface FullScreenRpgWorldProps {
  gameState: GameState;
  dialogueOpen: boolean;
  overlayBlocked: boolean;
  onEnterScene: (scene: WorldSceneId) => void;
  onEnterLab: (lab: LabId) => void;
  onOpenMarket: () => void;
  onOpenWorkstation: () => void;
  onOpenMementos: () => void;
  onTalkToFounder: (companyId: CompanyId) => void;
  onSleepInBed: () => void;
  onWaterPlant: () => void;
  onPetBot: () => void;
  onTickClock: (deltaMinutes: number) => void;
}

function isCompanyScene(scene: WorldSceneId): scene is CompanyId {
  return scene in COMPANY_SCENES;
}

export const FullScreenRpgWorld: React.FC<FullScreenRpgWorldProps> = ({
  gameState,
  dialogueOpen,
  overlayBlocked,
  onEnterScene,
  onEnterLab,
  onOpenMarket,
  onOpenWorkstation,
  onOpenMementos,
  onTalkToFounder,
  onSleepInBed,
  onWaterPlant,
  onPetBot,
  onTickClock,
}) => {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const stateRef = React.useRef(gameState);
  stateRef.current = gameState;

  const blockedRef = React.useRef(dialogueOpen || overlayBlocked);
  blockedRef.current = dialogueOpen || overlayBlocked;

  const [promptHint, setPromptHint] = React.useState<{ label: string; action: () => void } | null>(
    null
  );
  const [fadeAlpha, setFadeAlpha] = React.useState(0);

  // Preload all 17 realistic side2 sprite sheets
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
    px: 290,
    py: 274,
    targetX: null as number | null,
    targetY: null as number | null,
    pendingAction: null as (() => void) | null,
    facing: 0 as 0 | 1,
    walking: false,
    lastStepSfxAt: 0,
    keys: { left: false, right: false, up: false, down: false },

    botX: 242,
    botY: 276,
    botFacing: 0 as 0 | 1,
    botWalking: false,

    npcX: 356,
    npcY: 242,
    npcDir: -1 as 1 | -1,
    npcPauseUntil: 0,

    floatingTags: [] as FloatingTag[],
    lastCash: gameState.cashRmb,
    lastCredits: gameState.computeCredits,
    lastScene: gameState.currentScene,
  });

  // Gentle Stardew real-time clock progression (pauses during menus/dialogues/cutscenes)
  React.useEffect(() => {
    const id = window.setInterval(() => {
      if (!blockedRef.current) {
        onTickClock(4);
      }
    }, 1500);
    return () => window.clearInterval(id);
  }, [onTickClock]);

  // Smooth fade-in on scene transition + spawn positioning
  React.useEffect(() => {
    const a = actorsRef.current;
    if (a.lastScene !== gameState.currentScene) {
      setFadeAlpha(0.95);
      const t = window.setTimeout(() => setFadeAlpha(0), 120);

      if (gameState.currentScene === 'home') {
        a.px = 312;
        a.py = 290;
      } else if (gameState.currentScene.startsWith('street_')) {
        a.px = 96;
        a.py = 266;
      } else {
        a.px = 136;
        a.py = 266;
      }
      a.targetX = null;
      a.targetY = null;
      a.pendingAction = null;
      a.facing = 0;
      a.botX = Math.max(48, a.px - 44);
      a.botY = a.py + 2;
      a.npcX = 350;
      a.npcY = 236;
      a.lastScene = gameState.currentScene;
      return () => window.clearTimeout(t);
    }
  }, [gameState.currentScene]);

  // Pop live gold/credit floating bursts on reward
  React.useEffect(() => {
    const a = actorsRef.current;
    const now = performance.now();
    const cashDiff = gameState.cashRmb - a.lastCash;
    const credDiff = gameState.computeCredits - a.lastCredits;
    if (cashDiff > 0) {
      a.floatingTags.push({
        id: now + 1,
        x: a.px,
        y: a.py - 56,
        text: `+¥${cashDiff.toLocaleString()}`,
        color: '#fbbf24',
        bornAt: now,
      });
    }
    if (credDiff > 0) {
      a.floatingTags.push({
        id: now + 2,
        x: a.px + 28,
        y: a.py - 70,
        text: `+${credDiff}⚡`,
        color: '#22d3ee',
        bornAt: now + 90,
      });
    }
    a.lastCash = gameState.cashRmb;
    a.lastCredits = gameState.computeCredits;
  }, [gameState.cashRmb, gameState.computeCredits]);

  const handleSleepTransition = React.useCallback(() => {
    setFadeAlpha(1);
    onSleepInBed();
    window.setTimeout(() => setFadeAlpha(0), 420);
  }, [onSleepInBed]);

  const getHotspots = React.useCallback(
    (scene: WorldSceneId): InteractiveHotspot[] => {
      if (scene === 'home') {
        return [
          {
            id: 'bed',
            x: 86,
            y: 226,
            rx: 42,
            ry: 38,
            label: '🛏 躺下睡觉（结算本周并恢复精力）',
            accent: '#38bdf8',
            action: handleSleepTransition,
          },
          {
            id: 'plant',
            x: 166,
            y: 214,
            rx: 32,
            ry: 32,
            label: '🌿 给窗台龟背竹浇水 (+12精力)',
            accent: '#34d399',
            action: () => {
              onWaterPlant();
              actorsRef.current.floatingTags.push({
                id: performance.now() + 9,
                x: 166,
                y: 184,
                text: '🌿 +12 精力',
                color: '#34d399',
                bornAt: performance.now(),
              });
            },
          },
          {
            id: 'desk',
            x: 286,
            y: 222,
            rx: 56,
            ry: 32,
            label: '💻 打开电脑工作台（商业订单与周财务）',
            accent: '#f472b6',
            action: onOpenWorkstation,
          },
          {
            id: 'mementos',
            x: 320,
            y: 196,
            rx: 68,
            ry: 24,
            label: '🏆 查看记忆信物陈列架与好友羁绊',
            accent: '#fbbf24',
            action: onOpenMementos,
          },
          {
            id: 'rack',
            x: 442,
            y: 216,
            rx: 40,
            ry: 34,
            label: '🖥 检修老黄显卡机柜 (Lab 3 显存实验台)',
            accent: '#84cc16',
            action: () => onEnterLab('lab3'),
          },
          {
            id: 'exchange',
            x: 545,
            y: 218,
            rx: 48,
            ry: 36,
            label: '📈 打开全球智算虚拟交易所',
            accent: '#22d3ee',
            action: onOpenMarket,
          },
          {
            id: 'exit_west',
            x: 152,
            y: 322,
            rx: 52,
            ry: 24,
            label: '🌆 出门前往 西区·硅谷算力大道',
            accent: '#38bdf8',
            action: () => onEnterScene('street_west'),
          },
          {
            id: 'exit_east',
            x: 320,
            y: 322,
            rx: 52,
            ry: 24,
            label: '🏮 出门前往 东区·国产智算大道',
            accent: '#f59e0b',
            action: () => onEnterScene('street_east'),
          },
          {
            id: 'exit_frontier',
            x: 488,
            y: 322,
            rx: 52,
            ry: 24,
            label: '🚀 出门前往 先锋区·超算多模态港',
            accent: '#fb7185',
            action: () => onEnterScene('street_frontier'),
          },
        ];
      }

      if (scene === 'street_west' || scene === 'street_east' || scene === 'street_frontier') {
        const list =
          scene === 'street_west'
            ? WEST_COMPANIES
            : scene === 'street_east'
            ? EAST_COMPANIES
            : FRONTIER_COMPANIES;
        const leftAction: InteractiveHotspot =
          scene === 'street_west'
            ? {
                id: 'gate_left',
                x: 28,
                y: 266,
                rx: 34,
                ry: 46,
                label: '🏠 返回温馨小窝基地',
                accent: '#38bdf8',
                action: () => onEnterScene('home'),
              }
            : scene === 'street_east'
            ? {
                id: 'gate_left',
                x: 28,
                y: 266,
                rx: 34,
                ry: 46,
                label: '🌆 乘快轨回 西区·硅谷大道',
                accent: '#38bdf8',
                action: () => onEnterScene('street_west'),
              }
            : {
                id: 'gate_left',
                x: 28,
                y: 266,
                rx: 34,
                ry: 46,
                label: '🏮 乘快轨回 东区·国产大道',
                accent: '#f59e0b',
                action: () => onEnterScene('street_east'),
              };
        const rightAction: InteractiveHotspot =
          scene === 'street_west'
            ? {
                id: 'gate_right',
                x: 612,
                y: 266,
                rx: 34,
                ry: 46,
                label: '🏮 乘快轨去 东区·国产大道',
                accent: '#f59e0b',
                action: () => onEnterScene('street_east'),
              }
            : scene === 'street_east'
            ? {
                id: 'gate_right',
                x: 612,
                y: 266,
                rx: 34,
                ry: 46,
                label: '🚀 乘快轨去 先锋区·超算港',
                accent: '#fb7185',
                action: () => onEnterScene('street_frontier'),
              }
            : {
                id: 'gate_right',
                x: 612,
                y: 266,
                rx: 34,
                ry: 46,
                label: '🏠 返回温馨小窝基地',
                accent: '#34d399',
                action: () => onEnterScene('home'),
              };

        return [
          leftAction,
          ...list.map((c) => ({
            id: `company_${c.id}`,
            x: c.streetX,
            y: 224,
            rx: scene === 'street_frontier' ? 54 : 44,
            ry: 42,
            label: `推门进入 ${c.name}（拜访 ${c.npcName}）`,
            accent: c.accentColor,
            action: () => onEnterScene(c.id),
          })),
          rightAction,
        ];
      }

      // Company Interior
      const company = COMPANY_SCENES[scene];
      const backStreet: WorldSceneId =
        company.district === 'west'
          ? 'street_west'
          : company.district === 'east'
          ? 'street_east'
          : 'street_frontier';

      return [
        {
          id: 'exit_street',
          x: 72,
          y: 256,
          rx: 42,
          ry: 44,
          label: '← 推门回到大街',
          accent: '#94a3b8',
          action: () => onEnterScene(backStreet),
        },
        {
          id: 'talk_founder',
          x: actorsRef.current.npcX,
          y: actorsRef.current.npcY,
          rx: 58,
          ry: 46,
          label: `💬 与「${company.npcName}」对话（故事 / 委托 / 福利）`,
          accent: company.accentColor,
          action: () => onTalkToFounder(company.id),
        },
        {
          id: 'lab_portal',
          x: 560,
          y: 228,
          rx: 50,
          ry: 42,
          label: `🔍 推开后门：深潜原理实验台 (${company.linkedLabId.toUpperCase()})`,
          accent: '#a78bfa',
          action: () => onEnterLab(company.linkedLabId),
        },
      ];
    },
    [
      handleSleepTransition,
      onEnterLab,
      onEnterScene,
      onOpenMarket,
      onOpenMementos,
      onOpenWorkstation,
      onTalkToFounder,
      onWaterPlant,
    ]
  );

  // Full 4-direction WASD + Arrows + Space/E keyboard controller
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      ensureAudioUnlocked();
      if (
        blockedRef.current ||
        document.activeElement instanceof HTMLInputElement ||
        document.activeElement instanceof HTMLTextAreaElement
      ) {
        return;
      }
      const k = actorsRef.current.keys;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        k.left = true;
        actorsRef.current.targetX = null;
        actorsRef.current.targetY = null;
        actorsRef.current.pendingAction = null;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        k.right = true;
        actorsRef.current.targetX = null;
        actorsRef.current.targetY = null;
        actorsRef.current.pendingAction = null;
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        k.up = true;
        actorsRef.current.targetX = null;
        actorsRef.current.targetY = null;
        actorsRef.current.pendingAction = null;
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        k.down = true;
        actorsRef.current.targetX = null;
        actorsRef.current.targetY = null;
        actorsRef.current.pendingAction = null;
      } else if (e.key === 'e' || e.key === 'E' || e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        const spots = getHotspots(stateRef.current.currentScene);
        const hit = spots.find(
          (z) =>
            Math.abs(z.x - actorsRef.current.px) <= z.rx &&
            Math.abs(z.y - actorsRef.current.py) <= z.ry
        );
        if (hit) hit.action();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const k = actorsRef.current.keys;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') k.left = false;
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') k.right = false;
      else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') k.up = false;
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') k.down = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [getHotspots]);

  // 60 FPS Full-Screen 2D Y-Sorted RPG Render Loop
  React.useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    let lastHintLabel = '';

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
      const isOutdoors = gs.currentScene.startsWith('street_');
      const minX = isOutdoors ? 24 : 52;
      const maxX = isOutdoors ? RPG_W - 24 : RPG_W - 52;
      const minY = isOutdoors ? 216 : 210;
      const maxY = isOutdoors ? 306 : 326;

      if (!blockedRef.current) {
        let dx = 0;
        let dy = 0;
        if (a.keys.left) dx -= 1;
        if (a.keys.right) dx += 1;
        if (a.keys.up) dy -= 1;
        if (a.keys.down) dy += 1;

        if (dx !== 0 || dy !== 0) {
          const mag = Math.hypot(dx, dy);
          a.px = Math.max(minX, Math.min(maxX, a.px + (dx / mag) * 138 * dt));
          a.py = Math.max(minY, Math.min(maxY, a.py + (dy / mag) * 110 * dt));
          if (dx !== 0) a.facing = dx > 0 ? 0 : 1;
          a.walking = true;
        } else if (a.targetX !== null && a.targetY !== null) {
          const tdx = a.targetX - a.px;
          const tdy = a.targetY - a.py;
          const dist = Math.hypot(tdx, tdy);
          if (dist <= 6) {
            a.px = a.targetX;
            a.py = a.targetY;
            a.targetX = null;
            a.targetY = null;
            a.walking = false;
            if (a.pendingAction) {
              const act = a.pendingAction;
              a.pendingAction = null;
              act();
            }
          } else {
            const speed = 152 * dt;
            a.px = Math.max(minX, Math.min(maxX, a.px + (tdx / dist) * speed));
            a.py = Math.max(minY, Math.min(maxY, a.py + (tdy / dist) * speed));
            if (Math.abs(tdx) > 1) a.facing = tdx > 0 ? 0 : 1;
            a.walking = true;
          }
        } else {
          a.walking = false;
        }
      } else {
        a.walking = false;
      }

      if (a.walking && now - a.lastStepSfxAt > 340) {
        pixelSfx.step();
        a.lastStepSfxAt = now;
      }

      // Cozy 2D follow AI companion (agent_bot)
      const desiredBotX = a.px + (a.facing === 0 ? -42 : 42);
      const desiredBotY = a.py + 2;
      const bdx = desiredBotX - a.botX;
      const bdy = desiredBotY - a.botY;
      const bDist = Math.hypot(bdx, bdy);
      if (bDist > 8) {
        const bStep = Math.min(bDist, 118 * dt);
        a.botX += (bdx / bDist) * bStep;
        a.botY += (bdy / bDist) * bStep;
        if (Math.abs(bdx) > 1) a.botFacing = bdx > 0 ? 0 : 1;
        a.botWalking = true;
      } else {
        a.botWalking = false;
      }

      // Interior founder gentle pacing
      if (isCompanyScene(gs.currentScene) && !blockedRef.current && now > a.npcPauseUntil) {
        a.npcX += a.npcDir * 20 * dt;
        if (a.npcX < 284) {
          a.npcDir = 1;
          a.npcPauseUntil = now + 2600;
        } else if (a.npcX > 410) {
          a.npcDir = -1;
          a.npcPauseUntil = now + 2600;
        }
      }

      const spots = getHotspots(gs.currentScene);
      const hitSpot =
        spots.find(
          (z) => Math.abs(z.x - a.px) <= z.rx && Math.abs(z.y - a.py) <= z.ry
        ) ?? null;

      const nextLabel = hitSpot?.label ?? '';
      if (nextLabel !== lastHintLabel) {
        lastHintLabel = nextLabel;
        setPromptHint(hitSpot ? { label: hitSpot.label, action: hitSpot.action } : null);
      }

      // 1. Draw Background Scene
      if (gs.currentScene === 'home') {
        drawHomeStudioBase(ctx, gs, now, hitSpot?.id ?? null);
      } else if (gs.currentScene === 'street_west') {
        drawTownStreet(ctx, 'west', gs, now, hitSpot?.id ?? null);
      } else if (gs.currentScene === 'street_east') {
        drawTownStreet(ctx, 'east', gs, now, hitSpot?.id ?? null);
      } else if (gs.currentScene === 'street_frontier') {
        drawTownStreet(ctx, 'frontier', gs, now, hitSpot?.id ?? null);
      } else if (isCompanyScene(gs.currentScene)) {
        drawCompanyInteriorRoom(ctx, COMPANY_SCENES[gs.currentScene], gs, now, hitSpot?.id ?? null);
      }

      // 2. Collect All Actors & Sort by Y Depth (True 2D RPG Overlap!)
      const walkFrame = Math.floor(now / 180) % 4;
      const drawList: Array<{ y: number; render: () => void }> = [];

      // Street founders greeting passersby!
      if (isOutdoors) {
        const list =
          gs.currentScene === 'street_west'
            ? WEST_COMPANIES
            : gs.currentScene === 'street_east'
            ? EAST_COMPANIES
            : FRONTIER_COMPANIES;
        list.forEach((c) => {
          const sx = c.streetX + 20;
          const sy = 216;
          const isNear = Math.abs(a.px - c.streetX) < 52;
          const facing: 0 | 1 = a.px >= sx ? 0 : 1;
          drawList.push({
            y: sy,
            render: () => {
              drawPixelSprite(
                ctx,
                spritesRef.current,
                c.npcSprite,
                sx,
                sy,
                facing,
                isNear ? walkFrame : 0,
                c.accentColor
              );
              if (isNear && !blockedRef.current) {
                const quotes = FOUNDER_STORIES[c.id].dailyIdleQuotes;
                const q = quotes[Math.floor(now / 4500) % quotes.length];
                drawSpeechBubble(ctx, sx, sy - 74, `${c.npcName}：${q}`, c.accentColor);
              }
            },
          });
        });
      }

      // Interior founder inside HQ
      if (isCompanyScene(gs.currentScene)) {
        const company = COMPANY_SCENES[gs.currentScene];
        const facing: 0 | 1 = blockedRef.current
          ? a.px >= a.npcX
            ? 0
            : 1
          : a.npcDir > 0
          ? 0
          : 1;
        const moving = !blockedRef.current && now > a.npcPauseUntil;
        drawList.push({
          y: a.npcY,
          render: () => {
            drawPixelSprite(
              ctx,
              spritesRef.current,
              company.npcSprite,
              a.npcX,
              a.npcY,
              facing,
              moving ? walkFrame : 0,
              company.accentColor,
              hitSpot?.id === 'talk_founder'
            );
            if (!blockedRef.current) {
              drawSpeechBubble(
                ctx,
                a.npcX,
                a.npcY - 74,
                `${company.npcName}（按 Space / 点击交谈）`,
                company.accentColor
              );
            }
          },
        });
      }

      // AI Companion Bot
      drawList.push({
        y: a.botY,
        render: () =>
          drawPixelSprite(
            ctx,
            spritesRef.current,
            'agent_bot',
            a.botX,
            a.botY,
            a.botFacing,
            a.botWalking ? walkFrame : 0,
            '#22d3ee'
          ),
      });

      // Player Character
      drawList.push({
        y: a.py,
        render: () =>
          drawPixelSprite(
            ctx,
            spritesRef.current,
            'founder',
            a.px,
            a.py,
            a.facing,
            a.walking ? walkFrame : 0,
            '#38bdf8'
          ),
      });

      drawList.sort((u, v) => u.y - v.y);
      drawList.forEach((item) => item.render());

      // 3. Weather & Atmospheric Sunset/Night Color Grading
      drawWeatherAndLightingOverlay(ctx, gs, now, isOutdoors);

      // 4. Contextual Action Bubble Above Player
      if (hitSpot && !blockedRef.current && hitSpot.id !== 'talk_founder') {
        drawSpeechBubble(ctx, a.px, a.py - 76, `[Space/E] ${hitSpot.label}`, hitSpot.accent);
      }

      // 5. Floating Pixel Reward / Heart Bursts
      a.floatingTags = a.floatingTags.filter((tag) => now - tag.bornAt < 2200);
      a.floatingTags.forEach((tag) => {
        const age = Math.max(0, now - tag.bornAt) / 2200;
        const y = tag.y - age * 34;
        ctx.globalAlpha = Math.max(0, 1 - age * 0.9);
        ctx.font = 'bold 12px "JetBrains Mono", "Noto Sans SC", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#000000';
        ctx.fillText(tag.text, tag.x + 1, y + 1);
        ctx.fillStyle = tag.color;
        ctx.fillText(tag.text, tag.x, y);
        ctx.globalAlpha = 1;
      });

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [getHotspots]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    ensureAudioUnlocked();
    if (blockedRef.current) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const cx = ((e.clientX - rect.left) / rect.width) * RPG_W;
    const cy = ((e.clientY - rect.top) / rect.height) * RPG_H;
    const a = actorsRef.current;

    // Check if user clicked directly on AI Companion Bot to pet them!
    if (Math.abs(cx - a.botX) <= 22 && Math.abs(cy - (a.botY - 26)) <= 30) {
      onPetBot();
      a.floatingTags.push({
        id: performance.now() + 7,
        x: a.botX,
        y: a.botY - 58,
        text: '♥ 开心!',
        color: '#fb7185',
        bornAt: performance.now(),
      });
      return;
    }

    const spots = getHotspots(gameState.currentScene);
    const hit = spots.find(
      (z) => Math.abs(z.x - cx) <= z.rx && Math.abs(z.y - cy) <= z.ry + 28
    );
    const isOutdoors = gameState.currentScene.startsWith('street_');
    const clampedY = Math.max(isOutdoors ? 216 : 210, Math.min(isOutdoors ? 306 : 326, cy));
    const clampedX = Math.max(isOutdoors ? 24 : 52, Math.min(isOutdoors ? RPG_W - 24 : RPG_W - 52, cx));

    if (hit) {
      if (Math.abs(a.px - hit.x) <= hit.rx + 14 && Math.abs(a.py - hit.y) <= hit.ry + 18) {
        a.pendingAction = null;
        hit.action();
      } else {
        a.targetX = hit.x;
        a.targetY = Math.max(isOutdoors ? 216 : 210, Math.min(isOutdoors ? 306 : 326, hit.y));
        a.pendingAction = hit.action;
      }
    } else {
      a.pendingAction = null;
      a.targetX = clampedX;
      a.targetY = clampedY;
    }
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#070a14]">
      <canvas
        ref={canvasRef}
        width={RPG_W}
        height={RPG_H}
        onClick={handleCanvasClick}
        className="pixelated mx-auto block h-full w-full cursor-pointer object-contain"
      />

      {/* Smooth Scene Transition / Bed Sleep Fade Curtain */}
      <div
        className="pointer-events-none absolute inset-0 bg-black transition-opacity duration-300"
        style={{ opacity: fadeAlpha }}
      />

      {/* Bottom Floating Interaction Prompt Pill */}
      {promptHint && !dialogueOpen && !overlayBlocked && (
        <div className="pointer-events-auto absolute bottom-4 left-1/2 z-20 -translate-x-1/2">
          <button
            type="button"
            onClick={promptHint.action}
            className="pixel-btn-amber flex items-center gap-2 px-4 py-2 text-xs font-black shadow-2xl cursor-pointer"
          >
            <span className="font-pixel bg-black/35 px-1.5 py-0.5 text-[10px]">SPACE / E</span>
            <span>{promptHint.label}</span>
          </button>
        </div>
      )}
    </div>
  );
};
