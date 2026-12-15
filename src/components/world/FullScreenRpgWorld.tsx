import React from 'react';
import { ensureAudioUnlocked, pixelSfx } from '@/engine/audio/pixelSfx';
import {drawFriend, drawPhone, meetPoint, nearbyMeeting, phoneStand} from '@/engine/world/communicationScenery';
import {contactName} from '@/engine/game/communications';
import { ARENA_BATTLE_CASES } from '@/engine/game/arenaBattle';
import { getPendingBulletinCount } from '@/engine/game/bulletinEngine';
import { getCachedImageAsset, preloadImageAsset } from '@/engine/world/assetPreloader';
import { getActiveOutfitId, getOutfitDef, WARDROBE_EVENT } from '@/engine/game/playerWardrobe';
import {
  getActiveCafeCrossovers,
  getActiveTownFestival,
  getPlazaVisitors,
  type CafeCrossoverScene,
} from '@/engine/game/npcSchedule';
import { getUnreadMailboxCount } from '@/engine/game/stardewLife';
import { FOUNDER_STORIES } from '@/engine/game/storyData';
import {
  COMPANY_SCENES,
  EAST_COMPANIES,
  FRONTIER_COMPANIES,
  WEST_COMPANIES,
} from '@/engine/game/worldData';
import type { CharacterSpriteId, CompanyId, GameState, LabId, WorldSceneId } from '@/engine/game/types';
import { HQ_EXHIBITS } from '@/engine/world/companyInteriorData';
import {
  findClickedHotspot,
  resolveHotspotClickMode,
  type ClickBox,
} from '@/engine/world/hotspotHitTest';
import { TOWN_HUB_MAP } from '@/engine/world/maps/townHubMap';
import {
  buildWalkableGrid,
  findGridPath,
  getAllMapColliders,
  moveWithSlidingCollision,
  updateCamera2D,
  type Vec2,
} from '@/engine/world/tilemapPhysics';
import { drawTilemapWorld, drawTown2DMinimap } from '@/engine/world/tilemapRenderer';
import {
  ALL_BUILDING_ART_IDS,
  type BuildingArtId,
  type MapPickupNode,
} from '@/engine/world/tilemapTypes';

const TOWN_HUB_COLLIDERS = getAllMapColliders(TOWN_HUB_MAP);
const TOWN_HUB_WALK_GRID = buildWalkableGrid(TOWN_HUB_MAP);
import { drawHqBespokeAtmosphere } from '@/engine/world/hqAtmosphereRenderer';
import {
  drawLivingTownBackgroundLife,
  drawLivingTownForegroundLife,
  drawSceneEntranceBanner,
} from '@/engine/world/livingTownRenderer';
import { loadPlayerPrefs, subscribePlayerPrefs } from '@/engine/game/playerPrefs';
import {
  ALL_SCENE_ART_IDS,
  drawAmbientWorldParticles,
  drawBotEvolutionAura,
  drawHomeDynamicOverlays,
  drawInteriorDynamicOverlays,
  drawPixelSprite,
  drawSpeechBubble,
  drawStreetDynamicOverlays,
  drawStreetMinimapRadar,
  drawStudioBackground,
  drawWeatherAndLightingOverlay,
  getGameSeason,
  getHomeStage,
  getSceneArtId,
  RPG_H,
  RPG_W,
  STREET_CAM_Y,
  STREET_DOOR_X,
  STREET_WORLD_W,
  type SceneArtId,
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
  clickBox?: ClickBox;
  maxAutoTriggerDist?: number;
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
  onUsePhone: (station:'fixed'|'public')=>void;
  onMeetFriend: (id:string)=>void;
  onOpenMementos: () => void;
  onOpenMap: () => void;
  onOpenMailbox: () => void;
  onOpenCafeShop: () => void;
  onOpenBulletin: () => void;
  onOpenArenaBattle: () => void;
  onInspectExhibit: (companyId: CompanyId) => void;
  onTalkToFounder: (companyId: CompanyId) => void;
  onOpenCafeCrossover: (crossover: CafeCrossoverScene) => void;
  onOpenFestivalStage: () => void;
  onSleepInBed: () => void;
  onWaterPlant: () => void;
  onPetBot: () => void;
  onPetCat: () => void;
  onTickClock: (deltaMinutes: number) => void;
  onCollectTownPickup?: (pickup: MapPickupNode) => void;
  onOpenGpuStall?: () => void;
  onBenchRest?: (benchId: string) => void;
  onOpenDungeon?: () => void;
}

function isCompanyScene(scene: WorldSceneId): scene is CompanyId {
  return scene in COMPANY_SCENES;
}

function isStreetScene(scene: WorldSceneId): scene is 'street_west' | 'street_east' | 'street_frontier' {
  return scene === 'street_west' || scene === 'street_east' || scene === 'street_frontier';
}

export const FullScreenRpgWorld: React.FC<FullScreenRpgWorldProps> = ({
  gameState,
  dialogueOpen,
  overlayBlocked,
  onEnterScene,
  onEnterLab,
  onOpenMarket,
  onOpenWorkstation,
  onUsePhone,
  onMeetFriend,
  onOpenMementos,
  onOpenMap,
  onOpenMailbox,
  onOpenCafeShop,
  onOpenBulletin,
  onOpenArenaBattle,
  onInspectExhibit,
  onTalkToFounder,
  onOpenCafeCrossover,
  onOpenFestivalStage,
  onSleepInBed,
  onWaterPlant,
  onPetBot,
  onPetCat,
  onTickClock,
  onCollectTownPickup,
  onOpenGpuStall,
  onBenchRest,
  onOpenDungeon,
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
  const [touchPadVisible, setTouchPadVisible] = React.useState(false);
  const [hoverInteractive, setHoverInteractive] = React.useState(false);
  const outfitRef = React.useRef(getOutfitDef(getActiveOutfitId()));
  const reducedMotionRef = React.useRef(loadPlayerPrefs().reducedMotion);

  React.useEffect(() => {
    const syncOutfit = () => {
      outfitRef.current = getOutfitDef(getActiveOutfitId());
    };
    window.addEventListener(WARDROBE_EVENT, syncOutfit);
    const unsubPrefs = subscribePlayerPrefs((prefs) => {
      reducedMotionRef.current = prefs.reducedMotion;
    });
    return () => {
      window.removeEventListener(WARDROBE_EVENT, syncOutfit);
      unsubPrefs();
    };
  }, []);

  // Preload all 17 realistic character sprites + all 24 studio pixel scenes + 9 2D town building sprites
  const spritesRef = React.useRef<Partial<Record<CharacterSpriteId, HTMLImageElement>>>({});
  const sceneArtRef = React.useRef<Partial<Record<SceneArtId, HTMLImageElement>>>({});
  const buildingArtRef = React.useRef<Partial<Record<BuildingArtId, HTMLImageElement>>>({});
  const collectedPickupsRef = React.useRef<{ week: number; ids: Set<string> }>({
    week: gameState.week,
    ids: new Set(),
  });
  if (collectedPickupsRef.current.week !== gameState.week) {
    collectedPickupsRef.current = { week: gameState.week, ids: new Set() };
  }
  React.useEffect(() => {
    let alive = true;
    const priorityArtId = getSceneArtId(stateRef.current.currentScene, stateRef.current);
    const orderedScenes = [
      priorityArtId,
      ...ALL_SCENE_ART_IDS.filter((id) => id !== priorityArtId),
    ];

    orderedScenes.forEach((id) => {
      const key = `/scenes/${id}.png`;
      const cached = getCachedImageAsset(key);
      if (cached) {
        sceneArtRef.current[id] = cached;
        return;
      }
      void preloadImageAsset(key, true).then((img) => {
        if (alive && img) sceneArtRef.current[id] = img;
      });
    });

    ALL_BUILDING_ART_IDS.forEach((id) => {
      const key = `/buildings/${id}.png`;
      const cached = getCachedImageAsset(key);
      if (cached) {
        buildingArtRef.current[id] = cached;
        return;
      }
      void preloadImageAsset(key, true).then((img) => {
        if (alive && img) buildingArtRef.current[id] = img;
      });
    });

    ALL_SPRITE_IDS.forEach((id) => {
      const key = `/sprites/${id}_walk_side2.png`;
      const cached = getCachedImageAsset(key);
      if (cached) {
        spritesRef.current[id] = cached;
        return;
      }
      void preloadImageAsset(key, false).then((img) => {
        if (alive && img) spritesRef.current[id] = img;
      });
    });

    return () => {
      alive = false;
    };
  }, []);

  const actorsRef = React.useRef({
    px: 318,
    py: 274,
    camX: 0,
    camY: 0,
    targetX: null as number | null,
    targetY: null as number | null,
    pathQueue: [] as Vec2[],
    pendingAction: null as (() => void) | null,
    facing: 0 as 0 | 1,
    walking: false,
    lastStepSfxAt: 0,
    keys: { left: false, right: false, up: false, down: false },

    botX: 272,
    botY: 276,
    botFacing: 0 as 0 | 1,
    botWalking: false,

    npcX: 344,
    npcY: 256,
    npcDir: -1 as 1 | -1,
    npcPauseUntil: 0,

    floatingTags: [] as FloatingTag[],
    ripples: [] as Array<{ x: number; y: number; bornAt: number }>,
    dustPuffs: [] as Array<{ x: number; y: number; bornAt: number }>,
    lastDustAt: 0,
    lastCash: gameState.cashRmb,
    lastCredits: gameState.computeCredits,
    lastScene: gameState.currentScene,
    sceneEnteredAt: 0,
    hoveredSpotId: null as string | null,
  });

  // Gentle Stardew real-time clock progression (pauses automatically when browser tab is hidden)
  React.useEffect(() => {
    const id = window.setInterval(() => {
      if (!blockedRef.current && document.visibilityState === 'visible') {
        onTickClock(4);
      }
    }, 1500);
    return () => window.clearInterval(id);
  }, [onTickClock]);

  // Smooth fade-in & accurate spawn position on scene change
  React.useEffect(() => {
    const a = actorsRef.current;
    if (a.lastScene !== gameState.currentScene) {
      setFadeAlpha(0.95);
      const t = window.setTimeout(() => setFadeAlpha(0), 130);

      const prevScene = a.lastScene;
      if (gameState.currentScene === 'home') {
        a.px = 318;
        a.py = 286;
        a.camX = 0;
        a.camY = 0;
      } else if (gameState.currentScene === 'town_hub') {
        const sp = TOWN_HUB_MAP.spawns[prevScene] ?? TOWN_HUB_MAP.defaultSpawn;
        a.px = sp.x;
        a.py = sp.y;
        a.camX = Math.max(0, Math.min(TOWN_HUB_MAP.width - RPG_W, sp.x - RPG_W / 2));
        a.camY = Math.max(0, Math.min(TOWN_HUB_MAP.height - RPG_H, sp.y - RPG_H / 2));
      } else if (isStreetScene(gameState.currentScene)) {
        a.px = 136;
        a.py = 266;
        a.camX = 0;
        a.camY = 0;
      } else if (gameState.currentScene === 'starlight_cafe') {
        a.px = 320;
        a.py = 272;
        a.camX = 0;
        a.camY = 0;
      } else if (gameState.currentScene === 'festival_plaza') {
        a.px = 320;
        a.py = 310;
        a.camX = 0;
        a.camY = 0;
      } else {
        a.px = 148;
        a.py = 266;
        a.camX = 0;
        a.camY = 0;
      }
      a.targetX = null;
      a.targetY = null;
      a.pathQueue = [];
      a.pendingAction = null;
      a.facing = 0;
      a.botX = Math.max(48, a.px - 44);
      a.botY = a.py + 2;
      a.npcX = 376;
      a.npcY = 254;
      a.lastScene = gameState.currentScene;
      a.sceneEnteredAt = performance.now();
      a.hoveredSpotId = null;
      setHoverInteractive(false);
      setPromptHint(null);
      return () => window.clearTimeout(t);
    }
  }, [gameState.currentScene]);

  // Pop floating reward tags
  React.useEffect(() => {
    const a = actorsRef.current;
    const now = performance.now();
    const cashDiff = gameState.cashRmb - a.lastCash;
    const credDiff = gameState.computeCredits - a.lastCredits;
    if (cashDiff > 0) {
      a.floatingTags.push({
        id: now + 1,
        x: a.px - a.camX,
        y: a.py - 56,
        text: `+¥${cashDiff.toLocaleString()}`,
        color: '#fbbf24',
        bornAt: now,
      });
    }
    if (credDiff > 0) {
      a.floatingTags.push({
        id: now + 2,
        x: a.px - a.camX + 28,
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

  const getSceneSpots = React.useCallback(
    (gs: GameState): InteractiveHotspot[] => {
      const scene = gs.currentScene;
      if (scene === 'home') {
        const stage = getHomeStage(gs);
        const plantX = stage === 1 ? 250 : 212;
        return [
          {
            id: 'bed',
            x: 92,
            y: 238,
            rx: 42,
            ry: 28,
            clickBox: { left: 24, right: 146, top: 156, bottom: 242 },
            label: '🛏 躺下睡觉（结算本周并恢复 100 精力）',
            accent: '#38bdf8',
            action: handleSleepTransition,
          },
          {
            id: 'plant',
            x: plantX,
            y: 218,
            rx: 24,
            ry: 22,
            clickBox: { left: plantX - 26, right: plantX + 26, top: 124, bottom: 212 },
            label: '🌿 给龟背竹浇晨露 (+12精力)',
            accent: '#34d399',
            action: () => {
              onWaterPlant();
              actorsRef.current.floatingTags.push({
                id: performance.now() + 9,
                x: plantX,
                y: 184,
                text: '🌿 +12 精力',
                color: '#34d399',
                bornAt: performance.now(),
              });
            },
          },
          {
            id: 'desk',
            x: 354,
            y: 222,
            rx: 42,
            ry: 24,
            clickBox: { left: 302, right: 410, top: 104, bottom: 216 },
            label: '💻 星屿电脑（协作、项目、订单与邮箱）',
            accent: '#f472b6',
            action: onOpenWorkstation,
          },
          {
            id: 'mementos',
            x: 356,
            y: 196,
            rx: 42,
            ry: 16,
            clickBox: { left: 306, right: 410, top: 76, bottom: 103 },
            label: '🏆 查看记忆信物陈列架与 14 位好友羁绊',
            accent: '#fbbf24',
            action: onOpenMementos,
          },
          {
            id: 'rack',
            x: 464,
            y: 222,
            rx: 32,
            ry: 24,
            clickBox: { left: 432, right: 496, top: 124, bottom: 216 },
            label: '🖥 检修老黄显卡机柜 (Lab 3 显存与缩放)',
            accent: '#84cc16',
            action: () => onEnterLab('lab3'),
          },
          {
            id: 'exchange',
            x: 558,
            y: 222,
            rx: 36,
            ry: 24,
            clickBox: { left: 520, right: 598, top: 138, bottom: 206 },
            label: '📈 打开全球智算虚拟交易所',
            accent: '#22d3ee',
            action: onOpenMarket,
          },
          ...(gs.ownedDecorIds?.includes('orange_cat_turing')
            ? [
                {
                  id: 'cat_turing',
                  x: 224,
                  y: 296,
                  rx: 22,
                  ry: 18,
                  clickBox: { left: 204, right: 244, top: 274, bottom: 306 },
                  label: gs.pettedCatToday
                    ? '🐱 撸一撸呼噜中的橘猫「图灵」'
                    : '🐱 撸一撸橘猫「图灵」(+15精力 & +20⚡)',
                  accent: '#fb923c',
                  action: () => {
                    onPetCat();
                    actorsRef.current.floatingTags.push({
                      id: performance.now() + 17,
                      x: 224,
                      y: 270,
                      text: '🐱 ♥ 喵呜!',
                      color: '#fb923c',
                      bornAt: performance.now(),
                    });
                  },
                },
              ]
            : []),
          {
            id: 'mailbox',
            x: 186,
            y: 274,
            rx: 32,
            ry: 18,
            clickBox: { left: 136, right: 236, top: 254, bottom: 282 },
            label:
              getUnreadMailboxCount(gs) > 0
                ? `📬 拆开门口信箱 (${getUnreadMailboxCount(gs)} 封未读来信！)`
                : '📬 查看门口信箱（小镇来信）',
            accent: '#fbbf24',
            action: onOpenMailbox,
          },
          {
            id: 'exit_town',
            x: 320,
            y: 314,
            rx: 44,
            ry: 16,
            clickBox: { left: 270, right: 370, top: 288, bottom: 322 },
            label: '🚪 推门走上 星屿智算中心镇（2D 开放小镇）',
            accent: '#fbbf24',
            action: () => onEnterScene('town_hub'),
          },
        ];
      }

      if (scene === 'town_hub') {
        const collected = collectedPickupsRef.current.ids;
        const portalSpots: InteractiveHotspot[] = TOWN_HUB_MAP.portals.map((p) => ({
          id: p.id,
          x: p.x,
          y: p.y,
          rx: p.rx,
          ry: p.ry,
          clickBox: p.clickBox,
          maxAutoTriggerDist: p.maxAutoTriggerDist,
          label: p.label,
          accent: p.accent,
          action: () => {
            if (p.kind === 'scene' && p.targetScene) onEnterScene(p.targetScene);
            else if (p.kind === 'market') onOpenMarket();
            else if (p.kind === 'map') onOpenMap();
            else if (p.kind === 'festival') onOpenFestivalStage();
            else if (p.kind === 'bulletin') onOpenBulletin();
            else if (p.kind === 'arena') onOpenArenaBattle();
            else if (p.kind === 'dungeon') onOpenDungeon?.();
            else if (p.kind === 'gpu_stall') {
              if (onOpenGpuStall) onOpenGpuStall();
              else onEnterLab('lab3');
            } else if (p.kind === 'bench_chat') {
              pixelSfx.coin();
              if (onBenchRest) onBenchRest(p.id);
              actorsRef.current.floatingTags.push({
                id: performance.now() + 21,
                x: actorsRef.current.px - actorsRef.current.camX,
                y: actorsRef.current.py - actorsRef.current.camY - 58,
                text: '🌸 灵感小憩 +6 精力',
                color: '#f9a8d4',
                bornAt: performance.now(),
              });
            }
          },
        }));

        const pickupSpots: InteractiveHotspot[] = TOWN_HUB_MAP.pickups
          .filter((pk) => !collected.has(pk.id))
          .map((pk) => ({
            id: `pickup_${pk.id}`,
            x: pk.x,
            y: pk.y,
            rx: 22,
            ry: 20,
            clickBox: { left: pk.x - 16, right: pk.x + 16, top: pk.y - 22, bottom: pk.y + 8 },
            maxAutoTriggerDist: 160,
            label: `✦ 拾取「${pk.title}」`,
            accent: '#fde047',
            action: () => {
              if (collectedPickupsRef.current.ids.has(pk.id)) return;
              collectedPickupsRef.current.ids.add(pk.id);
              pixelSfx.coin();
              onCollectTownPickup?.(pk);
              actorsRef.current.floatingTags.push({
                id: performance.now() + 29,
                x: pk.x - actorsRef.current.camX,
                y: pk.y - actorsRef.current.camY - 24,
                text:
                  pk.rewardCredits > 0 && pk.rewardStamina > 0
                    ? `+${pk.rewardCredits}⚡ +${pk.rewardStamina}精力`
                    : pk.rewardCredits > 0
                    ? `+${pk.rewardCredits}⚡`
                    : `+${pk.rewardStamina}精力`,
                color: '#fde047',
                bornAt: performance.now(),
              });
            },
          }));

        return [...pickupSpots, ...portalSpots];
      }

      if (isStreetScene(scene)) {
        const list =
          scene === 'street_west'
            ? WEST_COMPANIES
            : scene === 'street_east'
            ? EAST_COMPANIES
            : FRONTIER_COMPANIES;

        return [
          {
            id: 'gate_left',
            x: 30,
            y: 266,
            rx: 26,
            ry: 26,
            clickBox: { left: 4, right: 76, top: 246, bottom: 278 },
            maxAutoTriggerDist: 115,
            label:
              scene === 'street_west'
                ? '🏠 返回温馨小窝基地'
                : scene === 'street_east'
                ? '🌆 乘快轨回 西区·硅谷大道'
                : '🏮 乘快轨回 东区·江南智算长街',
            accent: '#38bdf8',
            action: () =>
              onEnterScene(
                scene === 'street_west'
                  ? 'home'
                  : scene === 'street_east'
                  ? 'street_west'
                  : 'street_east'
              ),
          },
          ...list.map((c) => ({
            id: `company_${c.id}`,
            x: STREET_DOOR_X[c.id],
            y: 240,
            rx: 32,
            ry: 20,
            // Tight doorway + storefront plaque box only — never bleeds down onto the brick sidewalk!
            clickBox: {
              left: STREET_DOOR_X[c.id] - 32,
              right: STREET_DOOR_X[c.id] + 32,
              top: 126,
              bottom: 226,
            },
            maxAutoTriggerDist: 105,
            label: `推门进入 ${c.name}（拜访 ${c.npcName}）`,
            accent: c.accentColor,
            action: () => onEnterScene(c.id),
          })),
          {
            id: 'gate_right',
            x: STREET_WORLD_W - 30,
            y: 266,
            rx: 26,
            ry: 26,
            clickBox: { left: STREET_WORLD_W - 76, right: STREET_WORLD_W - 4, top: 246, bottom: 278 },
            maxAutoTriggerDist: 115,
            label:
              scene === 'street_west'
                ? '🏮 乘快轨去 东区·江南智算长街'
                : scene === 'street_east'
                ? '🚀 乘快轨去 先锋区·塞纳星港大道'
                : '⛲ 前往 中央智算喷泉广场',
            accent: '#fbbf24',
            action: () =>
              onEnterScene(
                scene === 'street_west'
                  ? 'street_east'
                  : scene === 'street_east'
                  ? 'street_frontier'
                  : 'festival_plaza'
              ),
          },
        ];
      }

      if (scene === 'starlight_cafe') {
        const crossovers = getActiveCafeCrossovers(gs.week, gs.timeOfDayMinutes);
        return [
          {
            id: 'cafe_barista',
            x: 320,
            y: 210,
            rx: 56,
            ry: 24,
            clickBox: { left: 220, right: 420, top: 132, bottom: 214 },
            label: '☕ 星光吧台（手冲美式提神 / 购入掌门人最爱礼物）',
            accent: '#f59e0b',
            action: onOpenCafeShop,
          },
          ...crossovers.map((co, idx) => {
            const tableX = idx === 0 ? 156 : 496;
            return {
              id: `cafe_table_${idx}`,
              x: tableX,
              y: 288,
              rx: 54,
              ry: 28,
              clickBox: { left: tableX - 58, right: tableX + 58, top: 200, bottom: 296 },
              label: `☕ 旁听夜谈：${co.title}`,
              accent: '#fbbf24',
              action: () => onOpenCafeCrossover(co),
            };
          }),
          {
            id: 'exit_cafe',
            x: 320,
            y: 312,
            rx: 44,
            ry: 16,
            clickBox: { left: 264, right: 376, top: 296, bottom: 324 },
            label: '🚪 推门回到 星屿智算中心镇',
            accent: '#fbbf24',
            action: () => onEnterScene('town_hub'),
          },
        ];
      }

      if (scene === 'festival_plaza') {
        const fest = getActiveTownFestival(gs.week);
        const visitors = getPlazaVisitors(gs.week, gs.timeOfDayMinutes);
        const gap = Math.min(68, Math.floor(340 / Math.max(1, visitors.length - 1)));
        const startX = 320 - ((visitors.length - 1) * gap) / 2;
        return [
          {
            id: 'plaza_stage',
            x: 320,
            y: 184,
            rx: 64,
            ry: 22,
            clickBox: { left: 250, right: 390, top: 112, bottom: 184 },
            label: fest
              ? `🎉 登上庆典舞台：${fest.title}！`
              : '⛲ 喷泉广场舞台（每逢第 3/6/9/12 周举办盛大 AI 节日）',
            accent: fest ? fest.bannerColor : '#38bdf8',
            action: onOpenFestivalStage,
          },
          ...visitors.map((vid, i) => {
            const c = COMPANY_SCENES[vid];
            const vx = Math.round(startX + i * gap);
            const vy = 204 + (i % 2) * 4;
            return {
              id: `plaza_visitor_${vid}`,
              x: vx,
              y: vy,
              rx: 22,
              ry: 22,
              clickBox: { left: vx - 20, right: vx + 20, top: vy - 54, bottom: vy + 4 },
              label: `💬 与广场上的「${c.npcName}」打招呼`,
              accent: c.accentColor,
              action: () => onTalkToFounder(vid),
            };
          }),
          {
            id: 'plaza_bulletin',
            x: 112,
            y: 256,
            rx: 34,
            ry: 22,
            clickBox: { left: 66, right: 158, top: 210, bottom: 258 },
            label:
              getPendingBulletinCount(gs) > 0
                ? `📋 智算小镇公告栏 (${getPendingBulletinCount(gs)} 个本周悬赏待接！)`
                : '📋 智算小镇公告栏（本周悬赏已完成）',
            accent: '#fbbf24',
            action: onOpenBulletin,
          },
          {
            id: 'plaza_arena',
            x: 526,
            y: 256,
            rx: 34,
            ry: 22,
            clickBox: { left: 480, right: 572, top: 210, bottom: 258 },
            label: `⚔️ 智算盲测擂台赛 (${(gs.solvedArenaIds ?? []).length}/${ARENA_BATTLE_CASES.length} 场 · 揪出 AI 漏洞赢奖金)`,
            accent: '#38bdf8',
            action: onOpenArenaBattle,
          },
          {
            id: 'exit_plaza_home',
            x: 74,
            y: 276,
            rx: 36,
            ry: 16,
            clickBox: { left: 34, right: 114, top: 262, bottom: 290 },
            maxAutoTriggerDist: 115,
            label: '🏠 返回温馨小窝基地',
            accent: '#38bdf8',
            action: () => onEnterScene('home'),
          },
          {
            id: 'exit_plaza_cafe',
            x: 562,
            y: 276,
            rx: 42,
            ry: 16,
            clickBox: { left: 512, right: 612, top: 262, bottom: 290 },
            maxAutoTriggerDist: 115,
            label: '☕ 走进 星光 AI 咖啡馆（大佬夜谈）',
            accent: '#f59e0b',
            action: () => onEnterScene('starlight_cafe'),
          },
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

      const exhibit = HQ_EXHIBITS[scene];
      const exX = Math.min(206, exhibit.x);
      return [
        {
          id: 'exit_street',
          x: 96,
          y: 224,
          rx: 34,
          ry: 26,
          clickBox: { left: 56, right: 136, top: 164, bottom: 228 },
          maxAutoTriggerDist: 120,
          label: '← 推门回到大街',
          accent: '#94a3b8',
          action: () => onEnterScene(backStreet),
        },
        {
          id: 'inspect_exhibit',
          x: exX,
          y: exhibit.y,
          rx: 32,
          ry: 24,
          clickBox: { left: exX - 38, right: exX + 38, top: exhibit.y - 48, bottom: exhibit.y + 8 },
          label: exhibit.tagLabel,
          accent: '#fbbf24',
          action: () => onInspectExhibit(company.id),
        },
        {
          id: 'talk_founder',
          x: actorsRef.current.npcX,
          y: actorsRef.current.npcY,
          rx: 38,
          ry: 28,
          clickBox: {
            left: actorsRef.current.npcX - 28,
            right: actorsRef.current.npcX + 28,
            top: actorsRef.current.npcY - 82,
            bottom: actorsRef.current.npcY + 6,
          },
          label: `💬 与「${company.npcName}」交谈（故事 / 委托 / 福利）`,
          accent: company.accentColor,
          action: () => onTalkToFounder(company.id),
        },
        {
          id: 'lab_portal',
          x: 542,
          y: 224,
          rx: 36,
          ry: 26,
          clickBox: { left: 498, right: 586, top: 162, bottom: 232 },
          maxAutoTriggerDist: 120,
          label: `🔍 推开原理传送门 (${company.linkedLabId.toUpperCase()})`,
          accent: '#c084fc',
          action: () => onEnterLab(company.linkedLabId),
        },
      ];
    },
    [
      handleSleepTransition,
      onEnterLab,
      onEnterScene,
      onInspectExhibit,
      onOpenArenaBattle,
      onOpenBulletin,
      onOpenCafeCrossover,
      onOpenCafeShop,
      onOpenFestivalStage,
      onOpenMailbox,
      onOpenMap,
      onOpenMarket,
      onOpenMementos,
      onOpenWorkstation,
      onPetCat,
      onTalkToFounder,
      onWaterPlant,
      onCollectTownPickup,
      onOpenGpuStall,
      onBenchRest,
      onOpenDungeon,
    ]
  );

  const getHotspots = React.useCallback((gs:GameState)=>{
    const spots=getSceneSpots(gs);
    const phone=phoneStand(gs);
    if(phone)spots.unshift({id:'local-phone',x:phone.x,y:phone.y,rx:16,ry:16,
      clickBox:{left:phone.x-16,right:phone.x+16,top:phone.y-(phone.public?56:24),bottom:phone.y+4},
      label:phone.public?'使用广场公用电话':'使用家用座机',accent:'#f6bb8b',action:()=>onUsePhone(phone.public?'public':'fixed')});
    const meeting=nearbyMeeting(gs);
    if(meeting)spots.unshift({id:'friend-'+meeting.id,...meetPoint,rx:22,ry:16,
      clickBox:{left:meetPoint.x-22,right:meetPoint.x+22,top:meetPoint.y-68,bottom:meetPoint.y+4},
      label:'与'+contactName(gs.comms,meeting.person)+'见面',accent:'#fec58d',action:()=>onMeetFriend(meeting.id)});
    return spots;
  },[getSceneSpots,onUsePhone,onMeetFriend]);

  // Full 4-direction WASD + Arrows + Space/E controller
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
        const spots = getHotspots(stateRef.current);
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

  // 60 FPS Smooth Camera-Scrolling Studio RPG Loop
  React.useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    let lastHintLabel: string | null = null;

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
      const onTownHub = gs.currentScene === 'town_hub';
      const onStreet = isStreetScene(gs.currentScene);
      const isOutdoors = onTownHub || onStreet || gs.currentScene === 'festival_plaza';
      const worldW = onTownHub ? TOWN_HUB_MAP.width : onStreet ? STREET_WORLD_W : RPG_W;
      const minX = onStreet ? 26 : 52;
      const maxX = onStreet ? worldW - 26 : RPG_W - 52;
      const minY = onStreet ? 236 : gs.currentScene === 'festival_plaza' ? 204 : 210;
      const maxY = onStreet ? 324 : 334;

      if (!blockedRef.current) {
        let dx = 0;
        let dy = 0;
        if (a.keys.left) dx -= 1;
        if (a.keys.right) dx += 1;
        if (a.keys.up) dy -= 1;
        if (a.keys.down) dy += 1;

        if (dx !== 0 || dy !== 0) {
          // Manual WASD input immediately cancels any prior click-to-walk / auto-enter target
          a.targetX = null;
          a.targetY = null;
          a.pathQueue = [];
          a.pendingAction = null;
          const mag = Math.hypot(dx, dy);
          if (onTownHub) {
            const moved = moveWithSlidingCollision(
              TOWN_HUB_MAP,
              a.px,
              a.py,
              (dx / mag) * 165 * dt,
              (dy / mag) * 145 * dt,
              TOWN_HUB_COLLIDERS
            );
            a.px = moved.x;
            a.py = moved.y;
          } else {
            a.px = Math.max(minX, Math.min(maxX, a.px + (dx / mag) * 155 * dt));
            a.py = Math.max(minY, Math.min(maxY, a.py + (dy / mag) * 114 * dt));
          }
          if (dx !== 0) a.facing = dx > 0 ? 0 : 1;
          a.walking = true;
        } else if (onTownHub && a.pathQueue.length > 0) {
          const wp = a.pathQueue[0];
          const tdx = wp.x - a.px;
          const tdy = wp.y - a.py;
          const dist = Math.hypot(tdx, tdy);
          const speed = 175 * dt;
          if (dist <= Math.max(6, speed)) {
            a.px = wp.x;
            a.py = wp.y;
            a.pathQueue.shift();
            if (a.pathQueue.length === 0) {
              a.walking = false;
              if (a.pendingAction) {
                const act = a.pendingAction;
                a.pendingAction = null;
                act();
              }
            }
          } else {
            const moved = moveWithSlidingCollision(
              TOWN_HUB_MAP,
              a.px,
              a.py,
              (tdx / dist) * speed,
              (tdy / dist) * speed,
              TOWN_HUB_COLLIDERS
            );
            // Stop cleanly if blocked unexpectedly
            if (Math.hypot(moved.x - a.px, moved.y - a.py) < 0.1) {
              a.pathQueue = [];
              a.pendingAction = null;
              a.walking = false;
            } else {
              a.px = moved.x;
              a.py = moved.y;
              if (Math.abs(tdx) > 1) a.facing = tdx > 0 ? 0 : 1;
              a.walking = true;
            }
          }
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
            const speed = 168 * dt;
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

      if (a.walking && now - a.lastStepSfxAt > 320) {
        pixelSfx.step();
        a.lastStepSfxAt = now;
      }
      if (a.walking && now - a.lastDustAt > 170) {
        a.dustPuffs.push({ x: a.px, y: a.py, bornAt: now });
        a.lastDustAt = now;
      }

      // Smooth 2D Camera Follow for town_hub OR 1D horizontal camera for streets!
      if (onTownHub) {
        const nextCam = updateCamera2D(
          a.camX,
          a.camY,
          a.px,
          a.py,
          RPG_W,
          RPG_H,
          TOWN_HUB_MAP.width,
          TOWN_HUB_MAP.height,
          dt
        );
        a.camX = nextCam.x;
        a.camY = nextCam.y;
      } else {
        const desiredCamX = onStreet
          ? Math.max(0, Math.min(STREET_WORLD_W - RPG_W, a.px - RPG_W / 2))
          : 0;
        a.camX += (desiredCamX - a.camX) * Math.min(1, 8 * dt);
        a.camY = 0;
      }

      // Cozy 2D AI Companion Bot Follow
      const desiredBotX = a.px + (a.facing === 0 ? -42 : 42);
      const desiredBotY = a.py + 2;
      const bdx = desiredBotX - a.botX;
      const bdy = desiredBotY - a.botY;
      const bDist = Math.hypot(bdx, bdy);
      if (bDist > 8) {
        const bStep = Math.min(bDist, 128 * dt);
        a.botX += (bdx / bDist) * bStep;
        a.botY += (bdy / bDist) * bStep;
        if (Math.abs(bdx) > 1) a.botFacing = bdx > 0 ? 0 : 1;
        a.botWalking = true;
      } else {
        a.botWalking = false;
      }

      if (isCompanyScene(gs.currentScene) && !blockedRef.current && now > a.npcPauseUntil) {
        a.npcX += a.npcDir * 18 * dt;
        if (a.npcX < 344) {
          a.npcDir = 1;
          a.npcPauseUntil = now + 2600;
        } else if (a.npcX > 436) {
          a.npcDir = -1;
          a.npcPauseUntil = now + 2600;
        }
      }

      const spots = getHotspots(gs);
      const hitSpot =
        spots.find((z) => Math.abs(z.x - a.px) <= z.rx && Math.abs(z.y - a.py) <= z.ry) ?? null;

      const nextLabel = hitSpot?.label ?? '';
      if (nextLabel !== lastHintLabel) {
        lastHintLabel = nextLabel;
        setPromptHint(hitSpot ? { label: hitSpot.label, action: hitSpot.action } : null);
      }

      const activeZoneId = a.hoveredSpotId ?? hitSpot?.id ?? null;

      if (onTownHub) {
        a.ripples = a.ripples.filter((r) => now - r.bornAt < 480);
        a.dustPuffs = a.dustPuffs.filter((d) => now - d.bornAt < 360);
        const outfit = outfitRef.current;
        const phone = phoneStand(gs);
        const extraItems: Array<{ y: number; render: () => void }> = [];
        if (phone) {
          extraItems.push({
            y: phone.y,
            render: () =>
              drawPhone(
                ctx,
                { x: Math.round(phone.x - a.camX), y: Math.round(phone.y - a.camY), public: phone.public },
                gs.comms.activeCall?.status === 'ringing' && now % 600 < 300
              ),
          });
        }
        drawTilemapWorld(ctx, {
          map: TOWN_HUB_MAP,
          gs,
          camX: a.camX,
          camY: a.camY,
          now,
          activeZoneId,
          collectedPickupIds: collectedPickupsRef.current.ids,
          buildingArt: buildingArtRef.current,
          sprites: spritesRef.current,
          actor: {
            px: a.px,
            py: a.py,
            facing: a.facing,
            walking: a.walking,
            playerSprite: outfit.spriteId,
            playerAuraColor: outfit.auraColor ?? undefined,
            botX: a.botX,
            botY: a.botY,
            botFacing: a.botFacing,
            botWalking: a.botWalking,
            botEvolutionTier: gs.botEvolutionTier ?? 1,
          },
          ripples: a.ripples,
          dustPuffs: a.dustPuffs,
          extraRenderItems: extraItems,
        });
      } else {
      // 1. Draw Studio Pixel-Art Background (per-company bespoke PNG/WebP when loaded, graceful fallback to studio hall)
      const artId = getSceneArtId(gs.currentScene, gs);
      drawStudioBackground(ctx, sceneArtRef.current, artId, a.camX, onStreet ? STREET_CAM_Y : 0);

      // 1b. Bespoke Per-HQ Living Micro-Animations OR Living Town Sky/Harbor/Cafe Life (behind actors)
      if (isCompanyScene(gs.currentScene)) {
        drawHqBespokeAtmosphere(
          ctx,
          gs.currentScene,
          now,
          gs.timeOfDayMinutes,
          reducedMotionRef.current
        );
      } else {
        drawLivingTownBackgroundLife(
          ctx,
          gs.currentScene,
          a.camX,
          now,
          gs.timeOfDayMinutes,
          reducedMotionRef.current
        );
      }

      // 2. Scene-Specific Dynamic Props / Tickers / Trophy Shelf
      if (gs.currentScene === 'home') {
        drawHomeDynamicOverlays(ctx, gs, now, activeZoneId);
        // Stardew pulsing unread letter alert cleanly above the bottom dock
        const unreadMail = getUnreadMailboxCount(gs);
        if (unreadMail > 0 && !blockedRef.current) {
          const bob = Math.round(Math.sin(now / 280) * 2);
          drawSpeechBubble(ctx, 186, 266 + bob, `${unreadMail} 封未读来信`, '#fbbf24');
        }
      } else if (onStreet) {
        const distKey =
          gs.currentScene === 'street_west'
            ? 'west'
            : gs.currentScene === 'street_east'
            ? 'east'
            : 'frontier';
        drawStreetDynamicOverlays(ctx, distKey, gs, now, a.camX, activeZoneId);
      } else {
        drawInteriorDynamicOverlays(
          ctx,
          gs.currentScene,
          isCompanyScene(gs.currentScene) ? COMPANY_SCENES[gs.currentScene] : null,
          gs,
          now,
          activeZoneId
        );
      }

      // 3. Y-Sorted Living Actors (Real-Life Founders + AI Companion + Player)
      // Render click-to-move pixel ground ripples & footstep dust puffs under actors
      a.ripples = a.ripples.filter((r) => now - r.bornAt < 480);
      a.ripples.forEach((r) => {
        const p = (now - r.bornAt) / 480;
        const rx = r.x - a.camX;
        ctx.strokeStyle = `rgba(56, 189, 248, ${(1 - p).toFixed(2)})`;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(
          Math.round(rx - (6 + p * 16)),
          Math.round(r.y - (3 + p * 6)),
          Math.round(12 + p * 32),
          Math.round(6 + p * 12)
        );
      });

      a.dustPuffs = a.dustPuffs.filter((d) => now - d.bornAt < 360);
      a.dustPuffs.forEach((d) => {
        const p = (now - d.bornAt) / 360;
        ctx.fillStyle = `rgba(226, 232, 240, ${((1 - p) * 0.45).toFixed(2)})`;
        ctx.fillRect(Math.round(d.x - a.camX - 3), Math.round(d.y - 2 - p * 6), 4, 3);
      });

      const walkFrame = Math.floor(now / 180) % 4;
      const drawList: Array<{ y: number; render: () => void }> = [];
      const phone=phoneStand(gs);
      if(phone)drawList.push({y:phone.y,render:()=>drawPhone(ctx,phone,gs.comms.activeCall?.status==='ringing'&&now%600<300)});
      const friend=nearbyMeeting(gs);
      if(friend)drawList.push({y:meetPoint.y,render:()=>{
        drawFriend(ctx,friend.person,a.camX,now);
        drawSpeechBubble(ctx,meetPoint.x-a.camX-9,meetPoint.y-76,contactName(gs.comms,friend.person).slice(0,8)+' · 赴约','#ffc888');
      }});

      if (onStreet) {
        const list =
          gs.currentScene === 'street_west'
            ? WEST_COMPANIES
            : gs.currentScene === 'street_east'
            ? EAST_COMPANIES
            : FRONTIER_COMPANIES;
        const seasonId = getGameSeason(gs.week).id;
        const seasonSuffix: Record<'spring' | 'summer' | 'autumn' | 'winter', string> = {
          spring: '🌸 春风正好，进来喝杯茶聊聊新模型！',
          summer: '☀️ 盛夏算力满载，小心机房散热哦！',
          autumn: '🍁 秋叶飘落，最适合静心打磨架构了！',
          winter: '❄️ 下雪啦，快进屋烤着显卡暖风聊聊！',
        };
        list.forEach((c, idx) => {
          const baseDoorX = STREET_DOOR_X[c.id] + 24;
          const isNear = Math.abs(a.px - STREET_DOOR_X[c.id]) < 68;
          // Gentle living storefront patrol when player isn't talking right in front
          const patrolPhase = now / 1700 + idx * 1.37;
          const patrolOffset = isNear ? 0 : Math.round(Math.sin(patrolPhase) * 18);
          const wx = baseDoorX + patrolOffset;
          const sx = wx - a.camX;
          if (sx < -48 || sx > RPG_W + 48) return;
          const sy = 242;
          const patrolDir: 0 | 1 = Math.cos(patrolPhase) >= 0 ? 0 : 1;
          const facing: 0 | 1 = isNear ? (a.px >= wx ? 0 : 1) : patrolDir;
          const moving = !isNear && Math.abs(Math.cos(patrolPhase)) > 0.25;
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
                moving ? walkFrame : 0,
                c.accentColor
              );
              if (isNear && !blockedRef.current) {
                const quotes = [...FOUNDER_STORIES[c.id].dailyIdleQuotes, seasonSuffix[seasonId]];
                const q = quotes[Math.floor(now / 4200) % quotes.length];
                drawSpeechBubble(ctx, sx, sy - 76, `${c.npcName}：${q}`, c.accentColor);
              }
            },
          });
        });
      } else if (gs.currentScene === 'starlight_cafe') {
        if (!blockedRef.current) {
          drawSpeechBubble(ctx, 320, 146, '◆ 吧台：手冲提神 / 购掌门人礼物', '#f59e0b');
        }
        // Living Stardew Evening Cafe Crossover Duos seated right at the two candlelit tables!
        const crossovers = getActiveCafeCrossovers(gs.week, gs.timeOfDayMinutes);
        crossovers.forEach((co, idx) => {
          const tableX = idx === 0 ? 156 : 496;
          const [p1, p2] = co.participants;
          const c1 = COMPANY_SCENES[p1];
          const c2 = COMPANY_SCENES[p2];
          drawList.push({
            y: 290,
            render: () => {
              drawPixelSprite(ctx, spritesRef.current, c1.npcSprite, tableX - 42, 290, 0, 0, c1.accentColor);
              drawPixelSprite(ctx, spritesRef.current, c2.npcSprite, tableX + 42, 290, 1, 0, c2.accentColor);
              if (!blockedRef.current) {
                drawSpeechBubble(
                  ctx,
                  tableX,
                  212,
                  `★ ${c1.npcName} × ${c2.npcName}（点击旁听）`,
                  '#fbbf24'
                );
              }
            },
          });
        });
      } else if (gs.currentScene === 'festival_plaza') {
        const visitors = getPlazaVisitors(gs.week, gs.timeOfDayMinutes);
        const fest = getActiveTownFestival(gs.week);
        const gap = Math.min(68, Math.floor(340 / Math.max(1, visitors.length - 1)));
        const startX = 320 - ((visitors.length - 1) * gap) / 2;
        visitors.forEach((vid, i) => {
          const c = COMPANY_SCENES[vid];
          const vx = Math.round(startX + i * gap);
          const vy = 204 + (i % 2) * 4;
          drawList.push({
            y: vy,
            render: () => {
              drawPixelSprite(
                ctx,
                spritesRef.current,
                c.npcSprite,
                vx,
                vy,
                a.px >= vx ? 0 : 1,
                fest ? walkFrame : 0,
                c.accentColor,
                hitSpot?.id === `plaza_visitor_${vid}`
              );
            },
          });
        });
        if (fest && !blockedRef.current) {
          drawSpeechBubble(ctx, 320, 124, `★ ${fest.title} 进行中！（靠近舞台领津贴）`, fest.bannerColor);
        }
        const pendingBul = getPendingBulletinCount(gs);
        if (pendingBul > 0 && !blockedRef.current) {
          const bob = Math.round(Math.sin(now / 260) * 2);
          drawSpeechBubble(ctx, 112, 224 + bob, `◆ ${pendingBul} 个新悬赏!`, '#fbbf24');
        }
        if ((gs.solvedArenaIds ?? []).length < 6 && !blockedRef.current) {
          const bob = Math.round(Math.cos(now / 280) * 2);
          drawSpeechBubble(ctx, 526, 224 + bob, '★ 盲测擂台赛!', '#38bdf8');
        }
      } else if (isCompanyScene(gs.currentScene)) {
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
                a.npcY - 76,
                `${company.npcName}（按 Space / 点击交谈）`,
                company.accentColor
              );
            }
          },
        });
      }

      // AI Companion & Player (translated by -camX!)
      drawList.push({
        y: a.botY,
        render: () => {
          drawBotEvolutionAura(ctx, a.botX - a.camX, a.botY, gs.botEvolutionTier ?? 1, now);
          drawPixelSprite(
            ctx,
            spritesRef.current,
            'agent_bot',
            a.botX - a.camX,
            a.botY,
            a.botFacing,
            a.botWalking ? walkFrame : 0,
            '#22d3ee'
          );
        },
      });
      drawList.push({
        y: a.py,
        render: () => {
          const outfit = outfitRef.current;
          if (outfit.auraColor) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const pulse = 0.45 + ((Math.sin(now / 360) + 1) / 2) * 0.4;
            ctx.strokeStyle = outfit.auraColor;
            ctx.globalAlpha = pulse;
            ctx.lineWidth = 1.5;
            ctx.strokeRect(Math.round(a.px - a.camX - 15), Math.round(a.py - 5), 30, 8);
            ctx.restore();
          }
          drawPixelSprite(
            ctx,
            spritesRef.current,
            outfit.spriteId,
            a.px - a.camX,
            a.py,
            a.facing,
            a.walking ? walkFrame : 0,
            outfit.auraColor ?? '#38bdf8'
          );
        },
      });

      drawList.sort((u, v) => u.y - v.y);
      drawList.forEach((item) => item.render());

      // 3b. Living Street Visitors (real 64x64 studio pixel sprites) & Autonomous Delivery Rovers
      if (onStreet) {
        drawLivingTownForegroundLife(
          ctx,
          gs.currentScene,
          a.camX,
          now,
          gs.timeOfDayMinutes,
          reducedMotionRef.current,
          spritesRef.current,
          a.px,
          !blockedRef.current
        );
      }
      }

      // 4. Living 4-Season Particles + Weather & Dynamic Sunrise / Sunset / Starry Night Color Grading
      drawAmbientWorldParticles(ctx, gs.currentScene, now, gs.week);
      drawWeatherAndLightingOverlay(ctx, gs.timeOfDayMinutes, now, {
        isOutdoors,
        forceRain: isOutdoors && gs.week % 3 === 1,
      });

      // 4b. Diegetic 960px Street Mini-Map Radar OR 2D Town Hub Corner Radar
      if (onTownHub) {
        drawTown2DMinimap(ctx, TOWN_HUB_MAP, a.px, a.py, a.camX, a.camY, now);
      } else if (onStreet) {
        const distKey =
          gs.currentScene === 'street_west'
            ? 'west'
            : gs.currentScene === 'street_east'
            ? 'east'
            : 'frontier';
        drawStreetMinimapRadar(ctx, distKey, gs, a.camX, a.px, now);
      }

      // 4c. Cinematic Stardew-style 2.4s Scene Entrance Banner on district transitions
      if (a.sceneEnteredAt > 0 && now - a.sceneEnteredAt < 2400 && !isCompanyScene(gs.currentScene)) {
        const bannerMeta: Record<string, { title: string; sub: string; color: string }> = {
          home: { title: gs.companyName || '温馨创业基地', sub: '你的 AI 梦想起点小窝', color: '#38bdf8' },
          town_hub: { title: TOWN_HUB_MAP.title, sub: TOWN_HUB_MAP.subtitle, color: TOWN_HUB_MAP.accent },
          street_west: { title: '西区 · 硅谷算力大道', sub: 'NVIDIA · OpenAI · Anthropic · DeepMind · Meta', color: '#38bdf8' },
          street_east: { title: '东区 · 江南智算大道', sub: 'DeepSeek · 通义千问 · Kimi · 智谱 · 豆包', color: '#fbbf24' },
          street_frontier: { title: '先锋海港 · 超算多模态大道', sub: 'xAI · Mistral · MiniMax · 阶跃星辰', color: '#2dd4bf' },
          starlight_cafe: { title: '星光 AI 咖啡馆', sub: '跨大厂掌门人夜谈 · 手冲提神 · 礼物专柜', color: '#f59e0b' },
          festival_plaza: { title: '中央智算喷泉广场', sub: '季度开源盛典 · 悬赏公告栏 · 盲测擂台', color: '#34d399' },
        };
        const meta = bannerMeta[gs.currentScene];
        if (meta) {
          drawSceneEntranceBanner(
            ctx,
            meta.title,
            meta.sub,
            meta.color,
            now - a.sceneEnteredAt,
            reducedMotionRef.current
          );
        }
      }

      // 5. Sleek Compact [E] Keycap Above Player (no redundant 300px banner blocking founder dialogue!)
      if (hitSpot && !blockedRef.current && hitSpot.id !== 'talk_founder') {
        const bob = Math.round(Math.sin(now / 240) * 2);
        const kx = Math.round(a.px - a.camX);
        const ky = Math.round(a.py - a.camY - 72 + bob);
        ctx.fillStyle = 'rgba(3, 6, 16, 0.5)';
        ctx.fillRect(kx - 11, ky + 1, 24, 15);
        ctx.fillStyle = 'rgba(11, 16, 33, 0.9)';
        ctx.fillRect(kx - 12, ky, 24, 15);
        ctx.strokeStyle = hitSpot.accent;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(kx - 11.5, ky + 0.5, 23, 14);
        ctx.font = '12px "FusionPixelZH", monospace';
        ctx.fillStyle = '#fef08a';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('E', kx, ky + 7.5);
      }

      // 6. Floating Reward / Heart Bursts
      a.floatingTags = a.floatingTags.filter((tag) => now - tag.bornAt < 2200);
      a.floatingTags.forEach((tag) => {
        const age = Math.max(0, now - tag.bornAt) / 2200;
        const y = tag.y - age * 34;
        ctx.globalAlpha = Math.max(0, 1 - age * 0.9);
        ctx.font = '12px "FusionPixelZH", "JetBrains Mono", monospace';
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

  const resolvePointerWorld = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const scale = Math.min(rect.width / RPG_W, rect.height / RPG_H);
    const viewX = (e.clientX - rect.left - (rect.width - RPG_W * scale) / 2) / scale;
    const viewY = (e.clientY - rect.top - (rect.height - RPG_H * scale) / 2) / scale;
    if (viewX < 0 || viewY < 0 || viewX >= RPG_W || viewY >= RPG_H) return null;
    const a = actorsRef.current;
    return { viewX, viewY, worldX: viewX + a.camX, worldY: viewY + a.camY };
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const a = actorsRef.current;
    if (blockedRef.current) {
      if (a.hoveredSpotId !== null) {
        a.hoveredSpotId = null;
        setHoverInteractive(false);
      }
      return;
    }
    const pt = resolvePointerWorld(e);
    if (!pt) {
      if (a.hoveredSpotId !== null) {
        a.hoveredSpotId = null;
        setHoverInteractive(false);
      }
      return;
    }
    const onTownHub = gameState.currentScene === 'town_hub';
    const onStreet = isStreetScene(gameState.currentScene);
    const onMinimap =
      (onStreet && pt.viewX >= 204 && pt.viewX <= 436 && pt.viewY >= 26 && pt.viewY <= 52) ||
      (onTownHub && pt.viewX >= RPG_W - 122 && pt.viewX <= RPG_W - 10 && pt.viewY >= 40 && pt.viewY <= 118);
    const onBot = Math.abs(pt.worldX - a.botX) <= 22 && Math.abs(pt.worldY - (a.botY - 26)) <= 28;
    const hovered = findClickedHotspot(getHotspots(gameState), pt.worldX, pt.worldY);
    const nextId = hovered?.id ?? null;
    a.hoveredSpotId = nextId;
    const isInteractive = Boolean(nextId || onMinimap || onBot);
    setHoverInteractive((prev) => (prev === isInteractive ? prev : isInteractive));
  };

  const handleCanvasMouseLeave = () => {
    actorsRef.current.hoveredSpotId = null;
    setHoverInteractive(false);
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    ensureAudioUnlocked();
    if (blockedRef.current) return;

    const pt = resolvePointerWorld(e);
    if (!pt) return;
    const { viewX, viewY, worldX, worldY } = pt;
    const a = actorsRef.current;

    // Pet companion bot on direct click!
    if (Math.abs(worldX - a.botX) <= 22 && Math.abs(worldY - (a.botY - 26)) <= 28) {
      onPetBot();
      a.floatingTags.push({
        id: performance.now() + 7,
        x: a.botX - a.camX,
        y: a.botY - 58,
        text: '♥ 开心!',
        color: '#fb7185',
        bornAt: performance.now(),
      });
      return;
    }

    const onTownHub = gameState.currentScene === 'town_hub';
    const onStreet = isStreetScene(gameState.currentScene);

    // Clickable 2D Corner Minimap Fast-Pathfind in town_hub!
    if (onTownHub && viewX >= RPG_W - 122 && viewX <= RPG_W - 10 && viewY >= 40 && viewY <= 118) {
      const rx = Math.max(0, Math.min(1, (viewX - (RPG_W - 119)) / 106));
      const ry = Math.max(0, Math.min(1, (viewY - 43) / 72));
      const destX = Math.round(rx * TOWN_HUB_MAP.width);
      const destY = Math.round(ry * TOWN_HUB_MAP.height);
      const path = findGridPath(TOWN_HUB_MAP, TOWN_HUB_WALK_GRID, a.px, a.py, destX, destY);
      if (path.length > 0) {
        pixelSfx.door();
        a.pendingAction = null;
        a.pathQueue = path;
        const last = path[path.length - 1];
        a.ripples.push({ x: last.x, y: last.y, bornAt: performance.now() });
      }
      return;
    }

    // Clickable 960px Top-Center Street Minimap Fast-Walk!
    if (onStreet && viewX >= 204 && viewX <= 436 && viewY >= 26 && viewY <= 52) {
      const ratio = Math.max(0, Math.min(1, (viewX - 214) / 212));
      const destX = Math.max(36, Math.min(STREET_WORLD_W - 36, Math.round(ratio * STREET_WORLD_W)));
      pixelSfx.door();
      a.pendingAction = null;
      a.targetX = destX;
      a.targetY = 278;
      a.ripples.push({ x: destX, y: 278, bornAt: performance.now() });
      return;
    }

    const worldW = onStreet ? STREET_WORLD_W : RPG_W;
    const spots = getHotspots(gameState);
    const hit = findClickedHotspot(spots, worldX, worldY);
    const minY = onStreet ? 236 : gameState.currentScene === 'festival_plaza' ? 204 : 210;
    const maxY = onStreet ? 324 : 334;
    const clampedX = Math.max(onStreet ? 26 : 52, Math.min(onStreet ? worldW - 26 : RPG_W - 52, worldX));
    const clampedY = Math.max(minY, Math.min(maxY, worldY));

    if (onTownHub) {
      if (hit) {
        const mode = resolveHotspotClickMode(a.px, a.py, hit);
        if (mode === 'trigger_now') {
          a.pendingAction = null;
          a.pathQueue = [];
          hit.action();
        } else {
          const path = findGridPath(TOWN_HUB_MAP, TOWN_HUB_WALK_GRID, a.px, a.py, hit.x, hit.y);
          a.pathQueue = path;
          a.pendingAction = mode === 'walk_and_trigger' ? hit.action : null;
          a.ripples.push({ x: hit.x, y: hit.y, bornAt: performance.now() });
        }
      } else {
        const path = findGridPath(TOWN_HUB_MAP, TOWN_HUB_WALK_GRID, a.px, a.py, worldX, worldY);
        a.pendingAction = null;
        a.pathQueue = path;
        if (path.length > 0) {
          const last = path[path.length - 1];
          a.ripples.push({ x: last.x, y: last.y, bornAt: performance.now() });
        }
      }
      return;
    }

    if (hit) {
      const mode = resolveHotspotClickMode(a.px, a.py, hit);
      if (mode === 'trigger_now') {
        a.pendingAction = null;
        hit.action();
      } else {
        a.targetX = hit.x;
        a.targetY = Math.max(minY, Math.min(maxY, hit.y));
        a.pendingAction = mode === 'walk_and_trigger' ? hit.action : null;
        a.ripples.push({ x: hit.x, y: a.targetY, bornAt: performance.now() });
      }
    } else {
      a.pendingAction = null;
      a.targetX = clampedX;
      a.targetY = clampedY;
      a.ripples.push({ x: clampedX, y: clampedY, bornAt: performance.now() });
    }
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#060913]">
      <canvas
        ref={canvasRef}
        data-rpg-canvas="true"
        width={RPG_W}
        height={RPG_H}
        onClick={handleCanvasClick}
        onMouseMove={handleCanvasMouseMove}
        onMouseLeave={handleCanvasMouseLeave}
        className={`pixelated mx-auto block h-full w-full object-contain ${
          hoverInteractive ? 'cursor-pointer' : 'cursor-default'
        }`}
      />

      {/* Smooth Fade Curtain */}
      <div
        className="pointer-events-none absolute inset-0 bg-black transition-opacity duration-300"
        style={{ opacity: fadeAlpha }}
      />

      {/* Floating Interaction Pill Positioned Cleanly Above Bottom Stardew Hotbar */}
      {promptHint && !dialogueOpen && !overlayBlocked && (
        <div className="pointer-events-auto absolute bottom-[84px] left-1/2 z-20 -translate-x-1/2">
          <button
            type="button"
            onClick={promptHint.action}
            className="pixel-btn-amber flex items-center gap-2 rounded-sm px-4 py-1.5 text-xs font-black backdrop-blur-md cursor-pointer"
          >
            <span className="font-pixel rounded-xs bg-black/35 px-1.5 py-0.5 text-[10px]">E</span>
            <span>{promptHint.label}</span>
          </button>
        </div>
      )}

      {/* Optional Touch / Mobile Virtual Gamepad Toggle & D-Pad */}
      {!dialogueOpen && !overlayBlocked && (
        <div className="pointer-events-auto absolute right-3 bottom-3 z-20 flex flex-col items-end gap-2">
          {touchPadVisible && (
            <div className="pixel-panel-dark grid grid-cols-3 gap-1 bg-[#0b1022]/90 p-2 backdrop-blur-xs">
              <div />
              <button
                type="button"
                onPointerDown={() => {
                  ensureAudioUnlocked();
                  actorsRef.current.keys.up = true;
                }}
                onPointerUp={() => {
                  actorsRef.current.keys.up = false;
                }}
                onPointerLeave={() => {
                  actorsRef.current.keys.up = false;
                }}
                className="pixel-btn flex h-9 w-9 items-center justify-center text-xs font-black text-white cursor-pointer"
              >
                ▲
              </button>
              <div />
              <button
                type="button"
                onPointerDown={() => {
                  ensureAudioUnlocked();
                  actorsRef.current.keys.left = true;
                }}
                onPointerUp={() => {
                  actorsRef.current.keys.left = false;
                }}
                onPointerLeave={() => {
                  actorsRef.current.keys.left = false;
                }}
                className="pixel-btn flex h-9 w-9 items-center justify-center text-xs font-black text-white cursor-pointer"
              >
                ◀
              </button>
              <button
                type="button"
                onClick={() => promptHint?.action()}
                className="pixel-btn-amber flex h-9 w-9 items-center justify-center text-[10px] font-black cursor-pointer"
                title="互动"
              >
                A
              </button>
              <button
                type="button"
                onPointerDown={() => {
                  ensureAudioUnlocked();
                  actorsRef.current.keys.right = true;
                }}
                onPointerUp={() => {
                  actorsRef.current.keys.right = false;
                }}
                onPointerLeave={() => {
                  actorsRef.current.keys.right = false;
                }}
                className="pixel-btn flex h-9 w-9 items-center justify-center text-xs font-black text-white cursor-pointer"
              >
                ▶
              </button>
              <div />
              <button
                type="button"
                onPointerDown={() => {
                  ensureAudioUnlocked();
                  actorsRef.current.keys.down = true;
                }}
                onPointerUp={() => {
                  actorsRef.current.keys.down = false;
                }}
                onPointerLeave={() => {
                  actorsRef.current.keys.down = false;
                }}
                className="pixel-btn flex h-9 w-9 items-center justify-center text-xs font-black text-white cursor-pointer"
              >
                ▼
              </button>
              <div />
            </div>
          )}

          <button
            type="button"
            onClick={() => setTouchPadVisible((v) => !v)}
            className="rpg-hud-glass rounded-xs px-2.5 py-1 text-[10px] font-bold text-slate-200 transition-colors hover:border-amber-300/60 hover:text-white cursor-pointer"
          >
            {touchPadVisible ? '隐藏虚拟手柄' : '🎮 触控手柄'}
          </button>
        </div>
      )}
    </div>
  );
};
