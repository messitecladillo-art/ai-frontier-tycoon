import React from 'react';
import { isValidSceneId } from '@/engine/game/saveSanitizer';
import { WorldComms, type Screen } from '@/components/comms/WorldComms';
import type { LaunchTarget } from '@/components/comms/types';
import {
  Award,
  BookOpen,
  Bot,
  Briefcase,
  Calendar,
  Camera,
  ClipboardList,
  Coffee,
  Coins,
  Compass,
  Download,
  Globe,
  Heart,
  Home,
  Mail,
  Microscope,
  Moon,
  Music,
  Navigation,
  RotateCcw,
  Settings,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Swords,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { pixelSfx } from '@/engine/audio/pixelSfx';
import { getPendingBulletinCount } from '@/engine/game/bulletinEngine';
import { getPendingMoralDilemma } from '@/engine/game/dilemmaEvents';
import { previewWeeklyEconomics } from '@/engine/game/economyEngine';
import {
  getActiveTownFestival,
  getSceneDisplayTitle,
  TOWN_FESTIVALS,
  type CafeCrossoverScene,
} from '@/engine/game/npcSchedule';
import { getActiveOutfitId, getOutfitDef, WARDROBE_EVENT } from '@/engine/game/playerWardrobe';
import {
  getNextGuidedQuest,
  getUnreadMailboxCount,
} from '@/engine/game/stardewLife';
import {
  computePlayerValuation,
  getActivePolicyShock,
  getMidLateUnlockStatus,
  WORLD_EPOCHS,
} from '@/engine/game/virtualMarket';
import { COMPANY_SCENES } from '@/engine/game/worldData';
import type { CompanyId, WorldSceneId } from '@/engine/game/types';
import { HQ_EXHIBITS } from '@/engine/world/companyInteriorData';
import { HQ_ATMOSPHERE_PROFILES } from '@/engine/world/hqAtmosphereRenderer';
import { capturePolaroidPostcardDataUrl } from '@/engine/world/polaroidSnapshot';
import { formatGameClock, getGameSeason, getTimePeriod } from '@/engine/world/rpgSceneRenderer';
import { useGameStore } from '@/store/gameStore';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { PixelSpritePortrait } from '@/components/studio/PixelSpritePortrait';
import { FullScreenRpgWorld } from '@/components/world/FullScreenRpgWorld';
import { RpgDialogueBox } from '@/components/world/RpgDialogueBox';

const LabsCatalogModal = React.lazy(() =>
  import('./LabsCatalogModal').then((m) => ({ default: m.LabsCatalogModal }))
);
const WorkstationModal = React.lazy(() =>
  import('./WorkstationModal').then((m) => ({ default: m.WorkstationModal }))
);

const MailboxModal = React.lazy(() =>
  import('./StardewLifeModals').then((m) => ({ default: m.MailboxModal }))
);
const CafeBaristaShopModal = React.lazy(() =>
  import('./StardewLifeModals').then((m) => ({ default: m.CafeBaristaShopModal }))
);

const SceneInteractionDeck = React.lazy(() =>
  import('@/components/world/SceneInteractionDeck').then((m) => ({ default: m.SceneInteractionDeck }))
);
const DilemmaModal = React.lazy(() =>
  import('./DilemmaModal').then((m) => ({ default: m.DilemmaModal }))
);
const WeeklyReportModal = React.lazy(() =>
  import('./WeeklyReportModal').then((m) => ({ default: m.WeeklyReportModal }))
);
const GpuCoolingMiniGameModal = React.lazy(() =>
  import('./GpuCoolingMiniGameModal').then((m) => ({ default: m.GpuCoolingMiniGameModal }))
);

const DeviceHub = React.lazy(() =>
  import('@/components/comms/DeviceHub').then((m) => ({ default: m.DeviceHub }))
);
const FastTravelMapModal = React.lazy(() =>
  import('./FastTravelMapModal').then((m) => ({ default: m.FastTravelMapModal }))
);
const ArenaBattleModal = React.lazy(() =>
  import('./ArenaBattleModal').then((m) => ({ default: m.ArenaBattleModal }))
);
const BulletinBoardModal = React.lazy(() =>
  import('./BulletinBoardModal').then((m) => ({ default: m.BulletinBoardModal }))
);
const CompanionTutorDrawer = React.lazy(() =>
  import('./CompanionTutorDrawer').then((m) => ({ default: m.CompanionTutorDrawer }))
);
const MemoryAlbumModal = React.lazy(() =>
  import('./MemoryAlbumModal').then((m) => ({ default: m.MemoryAlbumModal }))
);
const SettingsSaveModal = React.lazy(() =>
  import('./SettingsSaveModal').then((m) => ({ default: m.SettingsSaveModal }))
);
const StudioDecorModal = React.lazy(() =>
  import('./StudioDecorModal').then((m) => ({ default: m.StudioDecorModal }))
);
const QaDebugConsole = React.lazy(() =>
  import('./QaDebugConsole').then((m) => ({ default: m.QaDebugConsole }))
);
const DungeonAndGearHubModal = React.lazy(() =>
  import('@/components/combat/DungeonAndGearHubModal').then((m) => ({
    default: m.DungeonAndGearHubModal,
  }))
);

interface MainConsoleProps {
  onOpenCodex: () => void;
  onOpenPassport: () => void;
  onOpenCompare?: () => void;
  externalOverlayOpen?: boolean;
}

type OverlayDrawer = 'none' | 'workstation' | 'labs' | 'map' | 'mementos' | 'mission';

function isCompanyScene(scene: WorldSceneId): scene is CompanyId {
  return scene in COMPANY_SCENES;
}

export const MainConsole: React.FC<MainConsoleProps> = ({
  onOpenCodex,
  onOpenPassport,
  onOpenCompare,
  externalOverlayOpen = false,
}) => {
  const state = useGameStore();
  const [screen, setScreen] = React.useState<Screen | null>(null);
  const [musicFirst, setMusicFirst] = React.useState(false);
  React.useEffect(() => {
    if (state.comms.meeting) setScreen(null);
  }, [state.comms.meeting]);
  const closeDevice = () => {
    if (screen?.station && state.comms.activeCall) state.communicate({ type: 'hangup' });
    setScreen(null);
  };
  const launchDeviceApp = (target: LaunchTarget) => {
    if (target === 'camera') {
      setScreen((prev) => ({ device: prev?.device ?? 'phone', app: 'photos', thread: 'capture' }));
      return;
    }
    setScreen(null);
    if (target.startsWith('scene:')) {
      const scene = target.slice(6);
      if (isValidSceneId(scene)) state.enterScene(scene);
      return;
    }
    switch (target) {
      case 'market': return state.setActiveView('market');
      case 'map':
      case 'workstation':
      case 'labs': return setDrawer(target);
      case 'cooling': return setCoolingGameOpen(true);
      case 'mailbox': return setMailboxOpen(true);
      case 'tutor': return setTutorOpen(true);
      case 'album':
      case 'music':
        setMusicFirst(target === 'music');
        return setDrawer('mementos');
      case 'bulletin': return setBulletinOpen(true);
      case 'passport': return onOpenPassport();
      case 'codex': return onOpenCodex();
    }
  };
  const [drawer, setDrawer] = React.useState<OverlayDrawer>('none');
  const [talkingCompanyId, setTalkingCompanyId] = React.useState<CompanyId | null>(null);
  const [activeCrossover, setActiveCrossover] = React.useState<CafeCrossoverScene | null>(null);
  const [crossoverLineIdx, setCrossoverLineIdx] = React.useState(0);
  const [festivalModalOpen, setFestivalModalOpen] = React.useState(false);
  const [mailboxOpen, setMailboxOpen] = React.useState(false);
  const [cafeShopOpen, setCafeShopOpen] = React.useState(false);
  const [bulletinOpen, setBulletinOpen] = React.useState(false);
  const [arenaOpen, setArenaOpen] = React.useState(false);
  const [decorOpen, setDecorOpen] = React.useState(false);
  const [tutorOpen, setTutorOpen] = React.useState(false);
  const [settingsOpen, setSettingsOpen] = React.useState(false);
  const [coolingGameOpen, setCoolingGameOpen] = React.useState(false);
  const [dungeonHubOpen, setDungeonHubOpen] = React.useState(false);
  const [exhibitCompanyId, setExhibitCompanyId] = React.useState<CompanyId | null>(null);
  const [qaConsoleOpen, setQaConsoleOpen] = React.useState(() => {
    try {
      return new URLSearchParams(window.location.search).get('debug') === '1';
    } catch {
      return false;
    }
  });
  const [polaroidShot, setPolaroidShot] = React.useState<{
    dataUrl: string;
    filename: string;
    title: string;
  } | null>(null);
  const [playerSpriteId, setPlayerSpriteId] = React.useState(
    () => getOutfitDef(getActiveOutfitId()).spriteId
  );

  React.useEffect(() => {
    const onOutfitChange = () => setPlayerSpriteId(getOutfitDef(getActiveOutfitId()).spriteId);
    window.addEventListener(WARDROBE_EVENT, onOutfitChange);
    return () => window.removeEventListener(WARDROBE_EVENT, onOutfitChange);
  }, []);
  const [questExpanded, setQuestExpanded] = React.useState(false);

  const completedLabsCount = React.useMemo(
    () => Object.values(state.completedLabs).filter(Boolean).length,
    [state.completedLabs]
  );
  const preview = React.useMemo(
    () => previewWeeklyEconomics(state),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      state.week,
      state.cashRmb,
      state.reputation,
      state.fixedWeeklyOpsRmb,
      state.activeContractIds,
      state.stack,
      state.market.epochIndex,
      state.market.activePolicyId,
      state.market.activeApiProviderId,
      state.market.datacenterRegion,
      state.market.ownModel,
      state.market.capital,
      state.completedLabs,
    ]
  );
  const epoch = WORLD_EPOCHS[state.market.epochIndex] ?? WORLD_EPOCHS[0];
  const activePolicy = getActivePolicyShock(state.market);
  const playerVal = React.useMemo(
    () =>
      computePlayerValuation({
        weeklyRevenueRmb: preview.revenueRmb,
        cashRmb: state.cashRmb,
        ownedGpuIds: state.stack.ownedGpuIds,
        completedTasksCount: state.completedAppTaskIds.length,
        completedLabsCount,
        reputation: state.reputation,
        market: state.market,
      }),
    [
      preview.revenueRmb,
      state.cashRmb,
      state.stack.ownedGpuIds,
      state.completedAppTaskIds.length,
      completedLabsCount,
      state.reputation,
      state.market,
    ]
  );
  const unlock = React.useMemo(
    () =>
      getMidLateUnlockStatus({
        week: state.week,
        ownedGpuIds: state.stack.ownedGpuIds,
        isOom: state.stack.isOom,
        completedTasksCount: state.completedAppTaskIds.length,
        completedLabsCount,
        completedRoundsCount: state.market.capital.completedRounds.length,
        ownModelLaunched: state.market.ownModel.launched,
      }),
    [
      state.week,
      state.stack.ownedGpuIds,
      state.stack.isOom,
      state.completedAppTaskIds.length,
      completedLabsCount,
      state.market.capital.completedRounds.length,
      state.market.ownModel.launched,
    ]
  );

  const period = getTimePeriod(state.timeOfDayMinutes);
  const clockStr = formatGameClock(state.timeOfDayMinutes);
  const insideCompany = isCompanyScene(state.currentScene);
  const activeFestival = getActiveTownFestival(state.week);
  const festivalClaimed = state.claimedFestivalWeeks.includes(state.week);
  const unreadMailCount = getUnreadMailboxCount(state);
  const pendingBulletinCount = getPendingBulletinCount(state);
  const guidedQuest = getNextGuidedQuest(state);
  const season = getGameSeason(state.week);
  const activeDilemma =
    state.activeCutsceneId === null &&
    state.pendingWeeklyReportWeek === null &&
    state.gameOutcome === 'playing'
      ? getPendingMoralDilemma(state)
      : null;

  // Close dialogue automatically if scene changes
  React.useEffect(() => {
    setTalkingCompanyId(null);
    setExhibitCompanyId(null);
    setActiveCrossover(null);
    setFestivalModalOpen(false);
    setCafeShopOpen(false);
    setDrawer((curr) => (curr === 'mission' ? 'none' : curr));
  }, [state.currentScene]);

  const sceneLabel = isCompanyScene(state.currentScene)
    ? COMPANY_SCENES[state.currentScene].name
    : getSceneDisplayTitle(state.currentScene);

  const PeriodIcon =
    period === 'morning'
      ? Sunrise
      : period === 'day'
      ? Sun
      : period === 'sunset'
      ? Sunset
      : Moon;

  const anyOverlayOpen =
    screen !== null || !!state.comms.meeting ||
    externalOverlayOpen ||
    drawer !== 'none' ||
    activeCrossover !== null ||
    festivalModalOpen ||
    mailboxOpen ||
    cafeShopOpen ||
    bulletinOpen ||
    arenaOpen ||
    decorOpen ||
    tutorOpen ||
    settingsOpen ||
    coolingGameOpen ||
    dungeonHubOpen ||
    exhibitCompanyId !== null ||
    polaroidShot !== null ||
    activeDilemma !== null ||
    state.activeCutsceneId !== null ||
    state.pendingWeeklyReportWeek !== null ||
    state.gameOutcome !== 'playing';

  const handleSnapPolaroid = React.useCallback(() => {
    const canvas = document.querySelector('canvas[data-rpg-canvas="true"]') as HTMLCanvasElement | null;
    if (!canvas) return;
    pixelSfx.cameraShutter();
    const { dataUrl, meta } = capturePolaroidPostcardDataUrl(canvas, useGameStore.getState());
    setPolaroidShot({ dataUrl, filename: meta.filename, title: meta.locationTitle });
  }, []);

  // Global RPG keyboard shortcuts (stable listener — reads fresh store via getState() to avoid 1.5s re-bind churn)
  const screenRef = React.useRef(screen);
  screenRef.current = screen;
  const overlayRef = React.useRef(anyOverlayOpen);
  overlayRef.current = anyOverlayOpen;
  const talkingRef = React.useRef(talkingCompanyId);
  talkingRef.current = talkingCompanyId;
  const dungeonOpenRef = React.useRef(dungeonHubOpen);
  dungeonOpenRef.current = dungeonHubOpen;

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F9') {
        e.preventDefault();
        setQaConsoleOpen((prev) => !prev);
        return;
      }
      const live = useGameStore.getState();
      const currScreen = screenRef.current;
      if (currScreen) {
        if (e.key === 'Escape' && !e.isComposing) {
          e.preventDefault();
          if (currScreen.station || currScreen.app === 'home' || currScreen.app === 'lock') {
            if (currScreen.station && live.comms.activeCall) live.communicate({ type: 'hangup' });
            setScreen(null);
          } else {
            setScreen({ device: currScreen.device, app: 'home' });
          }
        }
        return;
      }
      if (live.comms.meeting) {
        if (e.key === 'Enter' || e.key === 'Escape') live.communicate({ type: 'finishMeeting' });
        return;
      }
      if (
        document.activeElement instanceof HTMLInputElement ||
        document.activeElement instanceof HTMLTextAreaElement ||
        live.activeCutsceneId !== null ||
        live.pendingWeeklyReportWeek !== null
      ) {
        return;
      }
      if (dungeonOpenRef.current) {
        return;
      }
      if (e.key === 'Escape') {
        setDrawer('none');
        setTalkingCompanyId(null);
        setActiveCrossover(null);
        setFestivalModalOpen(false);
        setMailboxOpen(false);
        setCafeShopOpen(false);
        setBulletinOpen(false);
        setArenaOpen(false);
        setDecorOpen(false);
        setTutorOpen(false);
        setSettingsOpen(false);
        setCoolingGameOpen(false);
        setExhibitCompanyId(null);
        setPolaroidShot(null);
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === 'q' || k === 'f') {
        if (!overlayRef.current && !talkingRef.current && !e.repeat) {
          e.preventDefault();
          setScreen(
            k === 'q'
              ? { device: 'phone', app: live.comms.activeCall ? 'calls' : 'lock' }
              : { device: 'desktop', app: 'home' }
          );
        }
        return;
      }
      if (k === 'm' || k === '1') {
        setDrawer((prev) => (prev === 'map' ? 'none' : 'map'));
      } else if (k === '2') {
        setDrawer((prev) => (prev === 'workstation' ? 'none' : 'workstation'));
      } else if (k === 'k' || k === '3') {
        live.setActiveView('market');
      } else if (k === '4') {
        setDrawer((prev) => (prev === 'labs' ? 'none' : 'labs'));
      } else if (k === '5') {
        setBulletinOpen((prev) => !prev);
      } else if (k === 'j' || k === '6') {
        setMailboxOpen((prev) => !prev);
      } else if (k === '7') {
        setDecorOpen((prev) => !prev);
      } else if (k === '8') {
        setDrawer((prev) => (prev === 'mementos' ? 'none' : 'mementos'));
      } else if (k === 'c' || k === '9') {
        onOpenCodex();
      } else if (k === 't') {
        setTutorOpen((prev) => !prev);
      } else if (k === 'p' && !overlayRef.current && !talkingRef.current) {
        handleSnapPolaroid();
      } else if (k === 'h' && !overlayRef.current && !talkingRef.current) {
        live.enterScene('home');
      } else if (k === 'g' && !overlayRef.current && !talkingRef.current) {
        setDungeonHubOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSnapPolaroid, onOpenCodex]);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#060913] select-none">
      {/* FULL-SCREEN 16:9 2D PIXEL OPEN-WORLD RPG */}
      <FullScreenRpgWorld
        gameState={state}
        dialogueOpen={talkingCompanyId !== null || activeCrossover !== null}
        overlayBlocked={anyOverlayOpen}
        onEnterScene={state.enterScene}
        onEnterLab={state.setActiveView}
        onOpenMarket={() => state.setActiveView('market')}
        onOpenWorkstation={() => setScreen({ device: 'desktop', app: 'home' })}
        onUsePhone={(station) => setScreen({ device: 'phone', app: 'calls', station })}
        onMeetFriend={(id) => state.communicate({ type: 'appointment', id, action: 'meet' })}
        onOpenMementos={() => setDrawer('mementos')}
        onOpenMap={() => setDrawer('map')}
        onOpenMailbox={() => setMailboxOpen(true)}
        onOpenCafeShop={() => setCafeShopOpen(true)}
        onOpenBulletin={() => setBulletinOpen(true)}
        onOpenArenaBattle={() => setArenaOpen(true)}
        onInspectExhibit={(cid) => {
          pixelSfx.coin();
          state.inspectHqExhibit(cid);
          setExhibitCompanyId(cid);
        }}
        onTalkToFounder={(cid) => setTalkingCompanyId(cid)}
        onOpenCafeCrossover={(co) => {
          setActiveCrossover(co);
          setCrossoverLineIdx(0);
        }}
        onOpenFestivalStage={() => setFestivalModalOpen(true)}
        onSleepInBed={state.sleepInBedToAdvanceWeek}
        onWaterPlant={state.waterStudioPlant}
        onPetBot={state.petCompanionBot}
        onPetCat={state.petStudioCat}
        onTickClock={state.tickClock}
        onCollectTownPickup={(pickup) => {
          useGameStore.setState((s) => ({
            computeCredits: s.computeCredits + pickup.rewardCredits,
            stamina: Math.min(100, s.stamina + pickup.rewardStamina),
            toastMessage: `✦ ${pickup.tip}`,
          }));
        }}
        onOpenGpuStall={() => {
          useGameStore.setState((s) => ({
            computeCredits: s.computeCredits + 30,
            toastMessage:
              '🛠️ 华强北二手显卡摊淘货成功：+30⚡ 算力优惠券！也可前往 Lab 3 搭配显存/量化配置',
          }));
        }}
        onBenchRest={(benchId) => {
          useGameStore.setState((s) => ({
            stamina: Math.min(100, s.stamina + 6),
            toastMessage:
              benchId === 'bench_canal'
                ? '🌊 在星屿运河长椅吹吹风，灵感涌现（+6 精力）'
                : '🌸 在樱花公园长椅小憩片刻，神清气爽（+6 精力）',
          }));
        }}
        onOpenDungeon={() => setDungeonHubOpen(true)}
      />

      <WorldComms gs={state} show={setScreen} send={state.communicate} visible={!anyOverlayOpen && !talkingCompanyId} />
      {screen && (
        <ErrorBoundary scope="panel" title="星屿通讯设备局部熔断保护" onRecover={closeDevice}>
          <React.Suspense fallback={<div className="fixed inset-0 z-[72] grid place-items-center bg-slate-950/80 text-amber-100">正在打开星屿…</div>}>
            <DeviceHub
              gs={state}
              c={state.comms}
              {...screen}
              send={state.communicate}
              open={(app, thread) => setScreen({ device: screen.device, app, thread })}
              switchDevice={(device, app, thread) => setScreen({ device, app: app ?? 'home', thread })}
              launch={launchDeviceApp}
              close={closeDevice}
            />
          </React.Suspense>
        </ErrorBoundary>
      )}
      {/* ================= DIEGETIC STARDEW-STYLE TOP-LEFT HUD ================= */}
      <div className="world-summary pointer-events-none absolute top-3 left-3 z-20 flex flex-col gap-1.5">
        <div className="rpg-hud-glass pointer-events-auto flex items-center gap-3 rounded-xs px-3 py-2">
          <button
            type="button"
            onClick={() => state.enterScene('home')}
            title="点击快速回到基地"
            className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xs border border-amber-300/35 bg-slate-950/80 shadow-inner cursor-pointer transition-transform hover:scale-105"
          >
            <PixelSpritePortrait character={playerSpriteId} size={44} animateWalk />
          </button>

          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-black tracking-wide text-white">{state.companyName}</span>
              <span className="font-pixel rounded-xs bg-gradient-to-b from-amber-300 to-amber-500 px-1.5 py-0.5 text-[9px] font-black text-slate-950 shadow-xs">
                W{state.week}
                {state.endlessMode ? '♾️' : `/${state.maxWeeks}`}
              </span>
              <span
                className="text-[10px] font-bold"
                style={{ color: season.accent }}
              >
                {season.emoji} {season.label}
              </span>
              <span className="flex items-center gap-1 font-mono text-xs font-bold text-amber-200">
                <PeriodIcon className="h-3.5 w-3.5 text-amber-300" />
                {clockStr}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 font-mono text-xs">
              <span className="flex items-center gap-1 font-black text-amber-300">
                <Coins className="h-3.5 w-3.5 text-amber-400" />¥{state.cashRmb.toLocaleString()}
              </span>
              <span className="flex items-center gap-1 font-black text-cyan-300">
                <Zap className="h-3.5 w-3.5 text-cyan-400" />
                {state.computeCredits}⚡
              </span>
              <span className="text-[11px] font-semibold text-violet-300">
                估值 ¥{(playerVal.totalValuationRmb / 10000).toFixed(1)}万
              </span>
            </div>

            {/* Stardew Focus Stamina Bar */}
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-emerald-300">精力</span>
              <div className="h-2 w-28 overflow-hidden rounded-xs border border-slate-600/70 bg-slate-950/90">
                <div
                  className={`h-full transition-all ${
                    state.stamina > 35
                      ? 'bg-gradient-to-r from-emerald-500 to-teal-300'
                      : 'bg-gradient-to-r from-rose-500 to-amber-400'
                  }`}
                  style={{ width: `${state.stamina}%` }}
                />
              </div>
              <span className="font-mono text-[10px] text-slate-300">{state.stamina}/100</span>
            </div>
          </div>
        </div>

        {/* Location + Epoch Micro-Ribbon */}
        <div className="rpg-hud-glass pointer-events-auto inline-flex w-fit flex-wrap items-center gap-2 rounded-xs px-2.5 py-1 text-[11px] text-slate-200">
          <span className="font-bold text-cyan-300">📍 {sceneLabel}</span>
          <span className="text-slate-600">|</span>
          <span className="text-amber-300">{epoch.code} · {epoch.title}</span>
          {activePolicy && (
            <>
              <span className="text-slate-600">|</span>
              <span className="text-rose-300">🌍 {activePolicy.tag}</span>
            </>
          )}
        </div>

        {/* Live Stardew Town Festival Ribbon */}
        {activeFestival && !festivalClaimed && (
          <button
            type="button"
            onClick={() => {
              if (state.currentScene === 'festival_plaza') {
                setFestivalModalOpen(true);
              } else {
                state.enterScene('festival_plaza');
              }
            }}
            className="pixel-panel-amber pointer-events-auto inline-flex w-fit items-center gap-1.5 rounded-xs px-2.5 py-1 text-[11px] font-black text-amber-200 hover:text-white cursor-pointer animate-pulse"
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-400" />
            <span>
              本周喷泉广场盛典：{activeFestival.title}（点此前往领津贴！）
            </span>
          </button>
        )}

        {/* Guided Beginner-Friendly Quest Compass (Compact 1-line by default, click to expand) */}
        <div className="rpg-hud-glass pointer-events-auto max-w-[330px] rounded-xs px-2.5 py-1.5 text-[11px]">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setQuestExpanded((v) => !v)}
              title="点击展开或收起当前引导详情"
              className="flex min-w-0 items-center gap-1.5 text-left cursor-pointer"
            >
              <Navigation className="h-3 w-3 shrink-0 text-emerald-300" />
              <span className="shrink-0 font-black text-emerald-300">{guidedQuest.stageTag}</span>
              {!questExpanded && (
                <span className="truncate text-[10px] font-medium text-slate-200">
                  {guidedQuest.title}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                if (guidedQuest.targetModal === 'mailbox') setMailboxOpen(true);
                else if (guidedQuest.targetModal === 'map') setDrawer('map');
                else if (guidedQuest.targetModal === 'labs') setDrawer('labs');
                else if (guidedQuest.targetModal === 'workstation') setDrawer('workstation');
                else if (guidedQuest.targetModal === 'festival') setFestivalModalOpen(true);
                else if (guidedQuest.targetScene) state.enterScene(guidedQuest.targetScene);
                else if (guidedQuest.targetView) state.setActiveView(guidedQuest.targetView);
              }}
              className="pixel-btn-emerald shrink-0 rounded-xs px-2 py-0.5 text-[10px] font-black cursor-pointer"
            >
              {guidedQuest.actionLabel}
            </button>
          </div>
          {questExpanded && (
            <div className="mt-1.5 space-y-0.5 border-t border-slate-700/60 pt-1">
              <div className="font-bold text-white">{guidedQuest.title}</div>
              <div className="text-[10px] leading-snug text-slate-300">{guidedQuest.detail}</div>
            </div>
          )}
        </div>
      </div>

      {/* ================= ULTRA-CLEAN TOP-RIGHT UTILITY STRIP (UNOBSTRUCTED SKY!) ================= */}
      <div className="world-tools pointer-events-auto absolute top-3 right-3 z-20 flex max-w-[54vw] flex-wrap items-center justify-end gap-1.5 sm:max-w-none sm:flex-nowrap">
        <button
          type="button"
          onClick={() => setTutorOpen(true)}
          title="向随身 AI 伴侣自由提问（快捷键 T）"
          className="pixel-btn-cyan flex items-center gap-1 px-2.5 py-1.5 text-xs font-black cursor-pointer"
        >
          <Bot className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">问小像素</span>
        </button>

        <button
          type="button"
          onClick={() => setDungeonHubOpen(true)}
          title="算力地下城副本 · 4大职业 · 14大厂神装 · 阵营声望（快捷键 G）"
          className="pixel-btn flex items-center gap-1 border-purple-400/70 bg-[#1a1030]/92 px-2.5 py-1.5 text-xs font-black text-purple-200 hover:border-amber-300 hover:text-white cursor-pointer"
        >
          <Swords className="h-3.5 w-3.5 text-purple-300" />
          <span className="hidden sm:inline">地下城/装备</span>
        </button>

        <button
          type="button"
          onClick={() => setArenaOpen(true)}
          title="智算盲测竞技场（当人类评委揪出 AI 漏洞赢奖金与 Elo）"
          className="pixel-btn flex items-center gap-1 bg-[#0e1326]/90 px-2.5 py-1.5 text-xs font-bold text-sky-200 cursor-pointer"
        >
          <Swords className="h-3.5 w-3.5 text-sky-400" />
          <span className="hidden md:inline">盲测({(state.solvedArenaIds ?? []).length}/8)</span>
        </button>

        <button
          type="button"
          onClick={onOpenPassport}
          title="14 大厂打卡护照、馆藏展品 & 30 项成就墙"
          className="pixel-btn flex items-center gap-1 bg-[#0e1326]/90 px-2.5 py-1.5 text-xs font-bold text-amber-200 cursor-pointer"
        >
          <Award className="h-3.5 w-3.5 text-amber-400" />
          <span className="hidden sm:inline">护照/成就</span>
        </button>

        {onOpenCompare && (
          <button
            type="button"
            onClick={onOpenCompare}
            title="课堂 & 好友六维成绩 PK 对比与分享链接"
            className="pixel-btn flex items-center gap-1 bg-[#0e1326]/90 px-2 py-1.5 text-xs font-bold text-emerald-200 cursor-pointer"
          >
            <Users className="h-3.5 w-3.5 text-emerald-400" />
            <span className="hidden lg:inline">PK</span>
          </button>
        )}

        <button
          type="button"
          onClick={state.sleepInBedToAdvanceWeek}
          title="睡觉并进入下一周"
          disabled={state.gameOutcome !== 'playing'}
          className="pixel-btn-amber flex items-center gap-1 px-3 py-1.5 text-xs font-black disabled:opacity-50 cursor-pointer"
        >
          <Moon className="h-3.5 w-3.5" />
          <span>睡觉/下周</span>
        </button>

        <button
          type="button"
          onClick={state.toggleBgmMute}
          title={state.bgmMuted ? '开启 6 轨混响 BGM' : '静音背景音乐'}
          className="pixel-btn flex items-center gap-1 bg-[#0e1326]/90 p-1.5 text-slate-300 hover:text-white cursor-pointer"
        >
          <Music className={`h-4 w-4 ${state.bgmMuted ? 'text-slate-600' : 'text-amber-300'}`} />
          {!state.bgmMuted && (
            <span className="flex h-3.5 items-end gap-0.5" aria-hidden="true">
              <span className="h-2 w-0.5 animate-pulse bg-amber-400" />
              <span className="h-3.5 w-0.5 animate-pulse bg-cyan-300" style={{ animationDelay: '150ms' }} />
              <span className="h-2.5 w-0.5 animate-pulse bg-emerald-300" style={{ animationDelay: '300ms' }} />
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={state.toggleSfxMute}
          title={state.sfxMuted ? '开启音效' : '静音音效'}
          className="pixel-btn bg-[#0e1326]/90 p-1.5 text-slate-300 hover:text-white cursor-pointer"
        >
          {state.sfxMuted ? (
            <VolumeX className="h-4 w-4 text-rose-400" />
          ) : (
            <Volume2 className="h-4 w-4 text-emerald-400" />
          )}
        </button>

        <button
          type="button"
          onClick={handleSnapPolaroid}
          title="拍一张拍立得实景明信片 PNG（快捷键 P）"
          className="pixel-btn bg-[#0e1326]/90 p-1.5 text-amber-200 hover:text-white cursor-pointer"
        >
          <Camera className="h-4 w-4 text-amber-300" />
        </button>

        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          title="系统设置、音量调节、便携存档与快捷键"
          className="pixel-btn bg-[#0e1326]/90 p-1.5 text-slate-300 hover:text-white cursor-pointer"
        >
          <Settings className="h-4 w-4 text-cyan-300" />
        </button>

        <button
          type="button"
          onClick={state.resetGame}
          title="返回标题页重新开始"
          className="pixel-btn bg-[#0e1326]/90 p-1.5 text-slate-400 hover:text-white cursor-pointer"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
      </div>

      {/* ================= CLASSIC STARDEW BOTTOM-CENTER 9-SLOT PIXEL HOTBAR DOCK ================= */}
      {!talkingCompanyId && !anyOverlayOpen && (
        <div className="rpg-hud-glass pointer-events-auto absolute bottom-3 left-1/2 z-20 flex max-w-[96vw] -translate-x-1/2 items-center gap-1 overflow-x-auto rounded-xs border-amber-400/50 px-2 py-1.5">
          {[
            {
              keyNum: '1',
              label: '地图',
              sub: '三区快轨',
              icon: <Compass className="h-4 w-4 text-cyan-400" />,
              badge: activeFestival && !festivalClaimed ? '🎉' : undefined,
              highlight: false,
              onClick: () => setDrawer('map'),
            },
            {
              keyNum: '2',
              label: '订单',
              sub: `${preview.netProfitRmb >= 0 ? '+' : ''}¥${Math.round(preview.netProfitRmb / 100) / 10}k`,
              icon: <Briefcase className="h-4 w-4 text-amber-400" />,
              badge: undefined,
              highlight: false,
              onClick: () => setDrawer('workstation'),
            },
            {
              keyNum: '3',
              label: '交易所',
              sub: '多空/IPO',
              icon: <Globe className="h-4 w-4 text-sky-400" />,
              badge: undefined,
              highlight: false,
              onClick: () => state.setActiveView('market'),
            },
            {
              keyNum: '4',
              label: '实验台',
              sub: `${completedLabsCount}/6`,
              icon: <Microscope className="h-4 w-4 text-violet-400" />,
              badge: undefined,
              highlight: false,
              onClick: () => setDrawer('labs'),
            },
            {
              keyNum: '5',
              label: '悬赏',
              sub: '提示词台',
              icon: <ClipboardList className="h-4 w-4 text-emerald-400" />,
              badge: pendingBulletinCount > 0 ? String(pendingBulletinCount) : undefined,
              highlight: pendingBulletinCount > 0,
              onClick: () => setBulletinOpen(true),
            },
            {
              keyNum: '6',
              label: '信箱',
              sub: '小镇来信',
              icon: <Mail className="h-4 w-4 text-amber-300" />,
              badge: unreadMailCount > 0 ? String(unreadMailCount) : undefined,
              highlight: unreadMailCount > 0,
              onClick: () => setMailboxOpen(true),
            },
            {
              keyNum: '7',
              label: '装潢',
              sub: `Bot V${state.botEvolutionTier ?? 1}`,
              icon: <Home className="h-4 w-4 text-orange-300" />,
              badge: undefined,
              highlight: false,
              onClick: () => setDecorOpen(true),
            },
            {
              keyNum: '8',
              label: '信物',
              sub: `${state.unlockedMementos.length}/14`,
              icon: <Heart className="h-4 w-4 text-rose-400" />,
              badge: undefined,
              highlight: false,
              onClick: () => setDrawer('mementos'),
            },
            {
              keyNum: '9',
              label: 'AI中心',
              sub: '测验/选型',
              icon: <BookOpen className="h-4 w-4 text-amber-300" />,
              badge: undefined,
              highlight: false,
              onClick: onOpenCodex,
            },
          ].map((slot) => (
            <button
              key={slot.keyNum}
              type="button"
              onClick={slot.onClick}
              className={`relative flex min-w-[58px] flex-col items-center justify-center rounded-xs border px-1.5 py-1 transition-all cursor-pointer ${
                slot.highlight
                  ? 'border-amber-400/80 bg-gradient-to-b from-amber-900/55 to-amber-950/75 hover:border-amber-300 hover:bg-amber-900/65'
                  : 'border-slate-600/55 bg-slate-950/60 hover:-translate-y-0.5 hover:border-cyan-300/75 hover:bg-slate-800/75'
              }`}
            >
              <span className="font-mono absolute top-0.5 left-1 text-[8px] text-slate-500">
                {slot.keyNum}
              </span>
              {slot.badge && (
                <span className="font-pixel absolute -top-1.5 -right-1 bg-amber-400 px-1 py-0.2 text-[8px] font-black text-slate-950">
                  {slot.badge}
                </span>
              )}
              {slot.icon}
              <span className="mt-0.5 text-[10px] font-black text-white">{slot.label}</span>
              <span className="font-mono text-[8px] text-slate-400">{slot.sub}</span>
            </button>
          ))}
        </div>
      )}

      {/* Subtle Bottom-Left Controls Hint */}
      {!talkingCompanyId && !anyOverlayOpen && (
        <div className="pointer-events-none absolute bottom-4 left-[145px] z-10 hidden rounded bg-black/55 px-2 py-1 font-mono text-[10px] text-slate-300 xl:block">
          [WASD] 走动 · [E] 互动 · [1~9] 快捷栏
          <span className="hidden 2xl:block">{unlock.currentPhaseLabel}</span>
        </div>
      )}

      {/* ================= CLASSIC RPG BOTTOM DIALOGUE BOX ================= */}
      {talkingCompanyId && drawer === 'none' && (
        <RpgDialogueBox
          companyId={talkingCompanyId}
          gameState={state}
          onClose={() => setTalkingCompanyId(null)}
          onChatHeart={state.chatWithFounder}
          onGiveGift={state.giveGiftToFounder}
          onOpenMissionModal={() => {
            if (!insideCompany) {
              const target = talkingCompanyId;
              state.enterScene(target);
              window.setTimeout(() => setDrawer('mission'), 60);
            } else {
              setDrawer('mission');
            }
          }}
          onClaimPerk={state.claimCompanyPerk}
          onEnterLab={(lab) => {
            setTalkingCompanyId(null);
            state.setActiveView(lab);
          }}
        />
      )}

      {/* ================= STARLIGHT AI CAFE CROSSOVER DIALOGUE ================= */}
      {activeCrossover && (() => {
        const [leftId, rightId] = activeCrossover.participants;
        const leftComp = COMPANY_SCENES[leftId];
        const rightComp = COMPANY_SCENES[rightId];
        const currentLine =
          activeCrossover.dialogueLines[crossoverLineIdx] ??
          activeCrossover.dialogueLines[activeCrossover.dialogueLines.length - 1];
        const speakerComp = COMPANY_SCENES[currentLine.speakerId];
        const isLastLine = crossoverLineIdx >= activeCrossover.dialogueLines.length - 1;
        const alreadySeen = state.seenCafeCrossoverIds.includes(activeCrossover.id);

        return (
          <div className="fixed inset-x-0 bottom-3 z-40 mx-auto max-w-4xl px-3">
            <div className="pixel-panel-amber bg-[#111528]/96 p-4 shadow-2xl backdrop-blur-xs">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
                <div className="flex items-center gap-2">
                  <Coffee className="h-4 w-4 text-amber-400" />
                  <span className="text-xs font-black text-amber-300">
                    星光咖啡馆夜谈 · {activeCrossover.title}
                  </span>
                  <span className="font-mono text-[10px] text-slate-400">
                    ({crossoverLineIdx + 1}/{activeCrossover.dialogueLines.length})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveCrossover(null)}
                  className="pixel-btn p-1 text-slate-300 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex flex-col items-center gap-3 sm:flex-row">
                <div className="flex shrink-0 items-center gap-2">
                  <div
                    className={`flex flex-col items-center p-1.5 transition-opacity ${
                      currentLine.speakerId === leftId
                        ? 'pixel-panel-amber opacity-100'
                        : 'pixel-panel-dark opacity-60'
                    }`}
                  >
                    <PixelSpritePortrait
                      character={leftComp.npcSprite}
                      size={56}
                      animateWalk={currentLine.speakerId === leftId}
                      facing="right"
                    />
                    <span className="mt-0.5 text-[10px] font-bold text-white">{leftComp.npcName}</span>
                  </div>
                  <div
                    className={`flex flex-col items-center p-1.5 transition-opacity ${
                      currentLine.speakerId === rightId
                        ? 'pixel-panel-amber opacity-100'
                        : 'pixel-panel-dark opacity-60'
                    }`}
                  >
                    <PixelSpritePortrait
                      character={rightComp.npcSprite}
                      size={56}
                      animateWalk={currentLine.speakerId === rightId}
                      facing="left"
                    />
                    <span className="mt-0.5 text-[10px] font-bold text-white">{rightComp.npcName}</span>
                  </div>
                </div>

                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-black text-white">{speakerComp.npcName}</span>
                    <span
                      className="rounded px-1.5 py-0.5 text-[10px] font-bold"
                      style={{
                        backgroundColor: `${speakerComp.accentColor}25`,
                        color: speakerComp.accentColor,
                      }}
                    >
                      {speakerComp.shortName}
                    </span>
                  </div>

                  <p className="min-h-[3.2rem] text-sm leading-relaxed text-amber-50">
                    “{currentLine.text}”
                  </p>

                  {isLastLine && (
                    <div className="pixel-panel-emerald px-3 py-2 text-xs text-emerald-100">
                      <span className="font-black text-emerald-300">💡 跨界 AI 洞见：</span>
                      {activeCrossover.insightTakeaway}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                    {!isLastLine ? (
                      <button
                        type="button"
                        onClick={() => setCrossoverLineIdx((i) => i + 1)}
                        className="pixel-btn-amber px-4 py-1.5 text-xs font-black cursor-pointer"
                      >
                        继续聆听 ▸
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          state.watchCafeCrossover(activeCrossover.id);
                          setActiveCrossover(null);
                        }}
                        className="pixel-btn-emerald px-4 py-1.5 text-xs font-black cursor-pointer"
                      >
                        {alreadySeen
                          ? '重温完毕 · 回到咖啡馆'
                          : `干杯致敬！（+${activeCrossover.rewardCredits}⚡ & 双人好感 ♥+1）`}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ================= CENTRAL FESTIVAL PLAZA STAGE MODAL ================= */}
      {festivalModalOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs">
          <div className="pixel-panel max-h-[88vh] w-full max-w-3xl overflow-y-auto p-5">
            <div className="mb-3 flex items-center justify-between border-b border-slate-800 pb-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-amber-400" />
                <h3 className="text-sm font-black text-white">
                  ⛲ 中央智算喷泉广场 · 季度盛典主舞台
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setFestivalModalOpen(false)}
                className="pixel-btn p-1 text-slate-300 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {activeFestival ? (
              <div className="pixel-panel-amber mb-4 p-4">
                <div className="text-center">
                  <span className="font-pixel inline-block bg-amber-400 px-2 py-0.5 text-[10px] font-black text-slate-950">
                    WEEK {state.week} TOWN FESTIVAL
                  </span>
                  <h4 className="mt-2 text-lg font-black text-white">{activeFestival.title}</h4>
                  <p className="mt-1 text-xs text-amber-200">{activeFestival.subtitle}</p>
                </div>

                <div className="my-4 flex flex-wrap items-center justify-center gap-3">
                  {activeFestival.hostIds.map((hid) => {
                    const comp = COMPANY_SCENES[hid];
                    return (
                      <div key={hid} className="pixel-panel-dark flex flex-col items-center px-2.5 py-2">
                        <PixelSpritePortrait character={comp.npcSprite} size={52} animateWalk />
                        <span className="mt-1 text-[11px] font-black text-white">{comp.npcName}</span>
                        <span className="text-[9px]" style={{ color: comp.accentColor }}>
                          {comp.shortName}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <blockquote className="pixel-panel-dark p-3 text-xs italic leading-relaxed text-amber-50">
                  “{activeFestival.stageSpeech}”
                </blockquote>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="font-mono text-xs text-emerald-300">
                    盛典福利：+¥{activeFestival.rewardCashRmb.toLocaleString()} · +
                    {activeFestival.rewardCredits}⚡ · 声望 +{activeFestival.rewardReputation} · 全体主讲人 ♥+1
                  </div>
                  <button
                    type="button"
                    disabled={festivalClaimed}
                    onClick={() => {
                      state.claimTownFestivalReward();
                    }}
                    className={`px-4 py-2 text-xs font-black cursor-pointer ${
                      festivalClaimed
                        ? 'pixel-btn text-emerald-300 opacity-75'
                        : 'pixel-btn-emerald'
                    }`}
                  >
                    {festivalClaimed ? '✓ 本周庆典津贴已领取' : '🎉 上台领奖并合影'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="pixel-panel-dark mb-4 p-4 text-center">
                <p className="text-sm font-black text-white">
                  今天（第 {state.week} 周）是悠闲的喷泉广场散步日
                </p>
                <p className="mt-1 text-xs text-slate-300">
                  每逢第 3、6、9、12 周，全球 AI 掌门人会在喷泉广场举办大型开源黑客松与算力盛典，带来丰厚现金、积分与好感加成！
                </p>
              </div>
            )}

            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-black text-cyan-300">
                <Calendar className="h-3.5 w-3.5" />
                <span>智算小镇年度四大庆典日历</span>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {TOWN_FESTIVALS.map((f) => {
                  const isNow = activeFestival?.id === f.id;
                  return (
                    <div
                      key={f.id}
                      className={`p-3 text-xs ${
                        isNow ? 'pixel-panel-emerald' : 'pixel-panel-dark'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-black text-white">{f.title}</span>
                        <span className="font-mono text-[10px] text-amber-300">第 {f.weekMod} 周</span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-300">{f.subtitle}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= OVERLAY MODAL: COMPANY MISSION & LAO HUANG GPU SHOP ================= */}
      {drawer === 'mission' && insideCompany && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-3 backdrop-blur-xs">
          <div className="pixel-panel max-h-[90vh] w-full max-w-6xl overflow-y-auto p-4">
            <div className="mb-3 flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="text-sm font-black text-white">
                {COMPANY_SCENES[state.currentScene as CompanyId].name} · 实战委托与专柜
              </span>
              <button
                type="button"
                onClick={() => setDrawer('none')}
                className="pixel-btn flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-slate-200 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
                返回场景
              </button>
            </div>
            <React.Suspense
              fallback={<div className="py-10 text-center text-xs text-cyan-300">正在加载大厂专柜...</div>}
            >
              <SceneInteractionDeck
                companyId={state.currentScene as CompanyId}
                gameState={state}
                onCompleteAppTask={state.completeAppTask}
                onClaimPerk={state.claimCompanyPerk}
                onBuyGpu={state.buyGpuAtJensenShop}
                onBuyShares={state.buyCompanyShares}
                onSellShares={state.sellCompanyShares}
                onEnterLab={(lab) => {
                  setDrawer('none');
                  state.setActiveView(lab);
                }}
                onExitToStreet={(s) => {
                  setDrawer('none');
                  state.enterScene(s);
                }}
              />
            </React.Suspense>
          </div>
        </div>
      )}

      {/* ================= OVERLAY MODAL: FAST-TRAVEL WORLD MAP (LAZY) ================= */}
      {drawer === 'map' && (
        <React.Suspense fallback={null}>
          <FastTravelMapModal
            open
            gameState={state}
            hasActiveUnclaimedFestival={Boolean(activeFestival && !festivalClaimed)}
            onClose={() => setDrawer('none')}
            onJumpScene={state.enterScene}
            onOpenMarket={() => state.setActiveView('market')}
          />
        </React.Suspense>
      )}

      {/* ================= OVERLAY MODAL: WORKSTATION (LAZY) ================= */}
      {drawer === 'workstation' && (
        <React.Suspense fallback={null}>
          <WorkstationModal
            open
            gameState={state}
            onClose={() => setDrawer('none')}
            onToggleContract={state.toggleContract}
            onOpenCoolingGame={() => setCoolingGameOpen(true)}
            onJumpLab={state.setActiveView}
          />
        </React.Suspense>
      )}

      {/* ================= OVERLAY MODAL: AI STACK & 6 CS336 LABS (LAZY) ================= */}
      {drawer === 'labs' && (
        <React.Suspense fallback={null}>
          <LabsCatalogModal
            open
            gameState={state}
            completedLabsCount={completedLabsCount}
            onClose={() => setDrawer('none')}
            onEnterLab={state.setActiveView}
          />
        </React.Suspense>
      )}

      {/* ================= LAZY-LOADED FEATURE MODALS ================= */}
      <React.Suspense fallback={null}>
        {drawer === 'mementos' && (
          <MemoryAlbumModal
            musicFirst={musicFirst}
            open
            gameState={state}
            onClose={() => {setMusicFirst(false);setDrawer('none')}}
            onJumpScene={(s) => {
              setDrawer('none');
              state.enterScene(s);
            }}
            onReplayCutscene={(cid) => {
              setDrawer('none');
              state.triggerCutscene(cid);
            }}
          />
        )}

        {arenaOpen && (
          <ArenaBattleModal
            open
            gameState={state}
            onClose={() => setArenaOpen(false)}
            onSolveBattle={state.solveArenaBattle}
          />
        )}

        {bulletinOpen && (
          <BulletinBoardModal
            open
            gameState={state}
            onClose={() => setBulletinOpen(false)}
            onCompleteCommission={state.completeBulletinCommission}
            onClaimTermPuzzle={state.claimTermPuzzleReward}
          />
        )}

        {decorOpen && (
          <StudioDecorModal
            open
            gameState={state}
            onClose={() => setDecorOpen(false)}
            onBuyDecor={state.buyStudioDecor}
            onEvolveBot={state.evolveCompanionBot}
            onRenameBot={state.renameCompanionBot}
          />
        )}

        {tutorOpen && (
          <CompanionTutorDrawer
            open
            gameState={state}
            onClose={() => setTutorOpen(false)}
            onJumpScene={state.enterScene}
            onJumpView={state.setActiveView}
            onJumpLab={state.setActiveView}
          />
        )}

        {settingsOpen && (
          <SettingsSaveModal
            open
            gameState={state}
            onClose={() => setSettingsOpen(false)}
            onImportSave={state.importSaveState}
          />
        )}

        {coolingGameOpen && (
          <GpuCoolingMiniGameModal
            open
            alreadyClaimedThisWeek={(state.completedBulletinIds ?? []).includes(
              `cool:${state.week}`
            )}
            onClose={() => setCoolingGameOpen(false)}
            onWinReward={state.claimGpuCoolingReward}
          />
        )}

        {activeDilemma && (
          <DilemmaModal dilemma={activeDilemma} onChoose={state.resolveMoralDilemma} />
        )}

        {state.pendingWeeklyReportWeek !== null && (
          <WeeklyReportModal
            gameState={state}
            onClose={state.dismissWeeklyReport}
            onOpenMarket={() => state.setActiveView('market')}
            onJumpLab={state.setActiveView}
            onJumpScene={state.enterScene}
          />
        )}
      </React.Suspense>

      {/* ================= POLAROID PIXEL POSTCARD SNAPSHOT PREVIEW ================= */}
      {polaroidShot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs">
          <div className="pixel-panel-amber w-full max-w-2xl space-y-3 p-4">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-sm font-black text-amber-200">
                <Camera className="h-4 w-4 text-amber-400" />
                📸 咔嚓！拍立得实景明信片已显影（{polaroidShot.title}）
              </span>
              <button
                type="button"
                onClick={() => setPolaroidShot(null)}
                className="pixel-btn p-1 text-slate-300 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <img
              src={polaroidShot.dataUrl}
              alt="像素小镇拍立得明信片"
              className="pixelated mx-auto block w-full border-2 border-amber-500/40 shadow-2xl"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-slate-300">
                随时按 <kbd className="bg-slate-800 px-1.5 py-0.5 font-mono text-amber-300">P</kbd> 抓拍四季漫步、夜景暖灯与 14 位掌门人合影！
              </span>
              <a
                href={polaroidShot.dataUrl}
                download={polaroidShot.filename}
                className="pixel-btn-emerald flex items-center gap-1.5 px-4 py-2 text-xs font-black"
              >
                <Download className="h-4 w-4" />
                <span>下载高清明信片 PNG</span>
              </a>
            </div>
          </div>
        </div>
      )}

      {/* ================= BESPOKE HQ LANDMARK EXHIBIT PLAQUE ================= */}
      {exhibitCompanyId && (() => {
        const exhibit = HQ_EXHIBITS[exhibitCompanyId];
        const comp = COMPANY_SCENES[exhibitCompanyId];
        const atmo = HQ_ATMOSPHERE_PROFILES[exhibitCompanyId];
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs">
            <div
              role="dialog"
              aria-label="全球 AI 总部馆藏展品铭牌"
              className="pixel-panel-amber w-full max-w-xl space-y-3.5 p-5"
            >
              <div className="flex items-start justify-between gap-3 border-b border-amber-500/30 pb-2.5">
                <div>
                  <div className="flex flex-wrap items-center gap-2 font-pixel text-[10px] text-amber-300">
                    <span>
                      {comp.name} · {exhibit.cityTag}
                    </span>
                    <span className="bg-cyan-950/70 px-1.5 py-0.5 text-[9px] text-cyan-200">
                      ✨ {atmo.themeLabel}
                    </span>
                  </div>
                  <h3 className="mt-1 text-base font-black text-white">{exhibit.title}</h3>
                  <p className="text-xs text-amber-200/90">{exhibit.subtitle}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setExhibitCompanyId(null)}
                  className="pixel-btn p-1.5 text-slate-200 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="pixel-panel-dark space-y-2.5 p-3.5 text-xs leading-relaxed text-slate-200">
                <div>
                  <span className="font-black text-cyan-300">🔍 展馆揭秘：</span>
                  {exhibit.trivia}
                </div>
                <div className="border-t border-slate-800 pt-2">
                  <span className="font-black text-emerald-300">💡 普通人现实锦囊：</span>
                  {exhibit.realWorldTakeaway}
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="font-mono text-amber-300">
                  已打卡馆藏：{(state.inspectedExhibitIds ?? []).length} / 14 座全球 AI 总部
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setExhibitCompanyId(null);
                      onOpenCodex();
                    }}
                    className="pixel-btn px-2.5 py-1.5 text-xs font-bold text-cyan-200 cursor-pointer"
                  >
                    📖 查阅关联百科
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const targetLab = comp.linkedLabId;
                      setExhibitCompanyId(null);
                      state.setActiveView(targetLab);
                    }}
                    className="pixel-btn-cyan px-3 py-1.5 text-xs font-black cursor-pointer"
                  >
                    🔬 进 {comp.linkedLabId.toUpperCase()} 原理台
                  </button>
                  <button
                    type="button"
                    onClick={() => setExhibitCompanyId(null)}
                    className="pixel-btn-amber px-4 py-1.5 text-xs font-black cursor-pointer"
                  >
                    收下启发 · 继续探索
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ================= QA DEVELOPER DEBUG CONSOLE (?debug=1 / F9) ================= */}
      {qaConsoleOpen && (
        <React.Suspense fallback={null}>
          <QaDebugConsole open={qaConsoleOpen} onClose={() => setQaConsoleOpen(false)} />
        </React.Suspense>
      )}

      {/* ================= STARDEW MAILBOX & CAFE BARISTA SHOP ================= */}
      <React.Suspense fallback={null}>
        {mailboxOpen && (
          <MailboxModal
            open
            onReadLetter={(id)=>state.communicate({type:'readLetter',id})}
            gameState={state}
            onClose={() => setMailboxOpen(false)}
            onClaimLetter={state.claimMailboxLetter}
          />
        )}

        {cafeShopOpen && (
          <CafeBaristaShopModal
            open
            gameState={state}
            onClose={() => setCafeShopOpen(false)}
            onBuyGift={state.buyGiftAtCafe}
            onDrinkEspresso={state.drinkCafeEspresso}
          />
        )}
      </React.Suspense>

      {/* ================= VICTORY / ENDLESS SANDBOX SCORECARD ================= */}
      {state.gameOutcome !== 'playing' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs">
          <div
            className={`w-full max-w-xl p-6 text-center ${
              state.gameOutcome === 'victory' ? 'pixel-panel-amber' : 'pixel-panel-crimson'
            }`}
          >
            <div className="mx-auto mb-3 flex justify-center gap-4">
              <PixelSpritePortrait character="founder" size={64} animateWalk />
              <PixelSpritePortrait character="agent_bot" size={64} animateWalk />
              <PixelSpritePortrait character="npc_jensen" size={64} animateWalk facing="left" />
            </div>
            <Trophy
              className={`mx-auto h-10 w-10 ${
                state.gameOutcome === 'victory' ? 'text-amber-400' : 'text-rose-400'
              }`}
            />
            <h2 className="mt-2 text-2xl font-black text-white">
              {state.gameOutcome === 'victory'
                ? '🎉 阶段通关！你已站稳 AI 时代潮头！'
                : '💸 现金流告急：本轮 AI 创业暂歇'}
            </h2>
            <p className="mt-1.5 text-xs text-slate-200">
              {state.gameOutcome === 'victory'
                ? `「${state.companyName}」达成阶段盈利目标！随时进入「无尽智算沙盒」，收集全部 14 件记忆信物、冲击 IPO 与 Chatbot Arena #1！`
                : `当前现金 ¥${state.cashRmb.toLocaleString()}。去逛星门/深度求索领免费积分、切低价路由、买 4090 开启并网出租即可轻松翻盘！`}
            </p>

            <div className="mt-4 grid grid-cols-3 gap-2 font-mono text-xs">
              <div className="pixel-panel-dark p-2">
                <div className="text-[10px] text-slate-400">账面现金</div>
                <div className="font-black text-amber-300">¥{state.cashRmb.toLocaleString()}</div>
              </div>
              <div className="pixel-panel-dark p-2">
                <div className="text-[10px] text-slate-400">投后估值</div>
                <div className="font-black text-violet-300">
                  ¥{(playerVal.totalValuationRmb / 10000).toFixed(1)}万
                </div>
              </div>
              <div className="pixel-panel-dark p-2">
                <div className="text-[10px] text-slate-400">记忆信物</div>
                <div className="font-black text-emerald-300">{state.unlockedMementos.length} / 14</div>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap justify-center gap-2.5">
              {state.gameOutcome === 'victory' && (
                <button
                  type="button"
                  onClick={state.continueEndlessMode}
                  className="pixel-btn-emerald px-5 py-2 text-xs font-black cursor-pointer"
                >
                  ♾️ 进入无尽沙盒（继续收集信物 &amp; 冲刺 Arena #1）
                </button>
              )}
              <button
                type="button"
                onClick={onOpenPassport}
                className="pixel-btn-cyan px-4 py-2 text-xs font-black cursor-pointer"
              >
                🗞️ 制作《智算时代周刊》封面 PNG
              </button>
              {onOpenCompare && (
                <button
                  type="button"
                  onClick={onOpenCompare}
                  className="pixel-btn-amber px-4 py-2 text-xs font-black cursor-pointer"
                >
                  ⚔️ 生成通关 PK 挑战链接
                </button>
              )}
              <button
                type="button"
                onClick={onOpenCodex}
                className="pixel-btn px-4 py-2 text-xs font-bold text-amber-200 cursor-pointer"
              >
                导出 AI 笔记
              </button>
              <button
                type="button"
                onClick={state.resetGame}
                className="pixel-btn-amber px-4 py-2 text-xs font-black cursor-pointer"
              >
                再开一局
              </button>
            </div>
          </div>
        </div>
      )}
      {dungeonHubOpen && (
        <ErrorBoundary scope="panel" title="地下城与装备系统局部保护" onRecover={() => setDungeonHubOpen(false)}>
          <React.Suspense
            fallback={
              <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/85 text-xs font-bold text-purple-200">
                正在开启算力地下城与 14 大厂军械库...
              </div>
            }
          >
            <DungeonAndGearHubModal
              open={dungeonHubOpen}
              onClose={() => setDungeonHubOpen(false)}
            />
          </React.Suspense>
        </ErrorBoundary>
      )}
    </div>
  );
};
