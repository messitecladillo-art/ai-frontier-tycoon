import React from 'react';
import {
  Award,
  BookOpen,
  Bot,
  Briefcase,
  Calendar,
  Camera,
  CheckCircle2,
  ClipboardList,
  Coffee,
  Coins,
  Compass,
  Download,
  Globe,
  Heart,
  Home,
  Lock,
  Mail,
  Microscope,
  Moon,
  Music,
  Navigation,
  Rocket,
  RotateCcw,
  Settings,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Swords,
  Train,
  TrendingUp,
  Trophy,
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
import { CONTRACT_CATALOG, ROUTE_PROFILES } from '@/engine/game/scenarios';
import {
  computePlayerValuation,
  getActivePolicyShock,
  getMidLateUnlockStatus,
  WORLD_EPOCHS,
} from '@/engine/game/virtualMarket';
import {
  COMPANY_SCENES,
  EAST_COMPANIES,
  FRONTIER_COMPANIES,
  WEST_COMPANIES,
} from '@/engine/game/worldData';
import type { CompanyId, WorldSceneId } from '@/engine/game/types';
import { capturePolaroidPostcardDataUrl } from '@/engine/world/polaroidSnapshot';
import { formatGameClock, getGameSeason, getTimePeriod } from '@/engine/world/rpgSceneRenderer';
import { useGameStore } from '@/store/gameStore';
import { PixelSpritePortrait } from '@/components/studio/PixelSpritePortrait';
import { FullScreenRpgWorld } from '@/components/world/FullScreenRpgWorld';
import { RpgDialogueBox } from '@/components/world/RpgDialogueBox';
import { StackCrossSection } from './StackCrossSection';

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

const AiEcosystemGraph = React.lazy(() =>
  import('./AiEcosystemGraph').then((m) => ({ default: m.AiEcosystemGraph }))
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

interface MainConsoleProps {
  onOpenCodex: () => void;
  onOpenPassport: () => void;
}

type OverlayDrawer = 'none' | 'workstation' | 'labs' | 'map' | 'mementos' | 'mission';

function isCompanyScene(scene: WorldSceneId): scene is CompanyId {
  return scene in COMPANY_SCENES;
}

export const MainConsole: React.FC<MainConsoleProps> = ({ onOpenCodex, onOpenPassport }) => {
  const state = useGameStore();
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
  const [mapViewMode, setMapViewMode] = React.useState<'grid' | 'graph'>('grid');
  const [questExpanded, setQuestExpanded] = React.useState(true);

  const preview = previewWeeklyEconomics(state);
  const profile = ROUTE_PROFILES[state.route];
  const epoch = WORLD_EPOCHS[state.market.epochIndex] ?? WORLD_EPOCHS[0];
  const activePolicy = getActivePolicyShock(state.market);
  const completedLabsCount = Object.values(state.completedLabs).filter(Boolean).length;
  const playerVal = computePlayerValuation({
    weeklyRevenueRmb: preview.revenueRmb,
    cashRmb: state.cashRmb,
    ownedGpuIds: state.stack.ownedGpuIds,
    completedTasksCount: state.completedAppTaskIds.length,
    completedLabsCount,
    reputation: state.reputation,
    market: state.market,
  });
  const unlock = getMidLateUnlockStatus({
    week: state.week,
    ownedGpuIds: state.stack.ownedGpuIds,
    isOom: state.stack.isOom,
    completedTasksCount: state.completedAppTaskIds.length,
    completedLabsCount,
    completedRoundsCount: state.market.capital.completedRounds.length,
    ownModelLaunched: state.market.ownModel.launched,
  });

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
    setActiveCrossover(null);
    setFestivalModalOpen(false);
    setCafeShopOpen(false);
    if (drawer === 'mission') setDrawer('none');
  }, [state.currentScene]);

  const availableContracts = CONTRACT_CATALOG.filter(
    (c) => (c.routeFilter === 'both' || c.routeFilter === state.route) && c.minWeek <= state.week + 2
  );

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
    polaroidShot !== null ||
    activeDilemma !== null ||
    state.activeCutsceneId !== null ||
    state.pendingWeeklyReportWeek !== null ||
    state.gameOutcome !== 'playing';

  const handleSnapPolaroid = React.useCallback(() => {
    const canvas = document.querySelector('canvas[data-rpg-canvas="true"]') as HTMLCanvasElement | null;
    if (!canvas) return;
    pixelSfx.cameraShutter();
    const { dataUrl, meta } = capturePolaroidPostcardDataUrl(canvas, state);
    setPolaroidShot({ dataUrl, filename: meta.filename, title: meta.locationTitle });
  }, [state]);

  // Global RPG keyboard shortcuts (M=Map, J=Mailbox, C=Codex, K=Exchange, P=Polaroid, H=Home, ESC=Close)
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement instanceof HTMLInputElement ||
        document.activeElement instanceof HTMLTextAreaElement ||
        state.activeCutsceneId !== null ||
        state.pendingWeeklyReportWeek !== null
      ) {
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
        setPolaroidShot(null);
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === 'm' || k === '1') {
        setDrawer((prev) => (prev === 'map' ? 'none' : 'map'));
      } else if (k === '2') {
        setDrawer((prev) => (prev === 'workstation' ? 'none' : 'workstation'));
      } else if (k === 'k' || k === '3') {
        state.setActiveView('market');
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
      } else if (k === 'p' && !anyOverlayOpen && !talkingCompanyId) {
        handleSnapPolaroid();
      } else if (k === 'h' && !anyOverlayOpen && !talkingCompanyId) {
        state.enterScene('home');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [anyOverlayOpen, handleSnapPolaroid, onOpenCodex, state, talkingCompanyId]);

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
        onOpenWorkstation={() => setDrawer('workstation')}
        onOpenMementos={() => setDrawer('mementos')}
        onOpenMap={() => setDrawer('map')}
        onOpenMailbox={() => setMailboxOpen(true)}
        onOpenCafeShop={() => setCafeShopOpen(true)}
        onOpenBulletin={() => setBulletinOpen(true)}
        onOpenArenaBattle={() => setArenaOpen(true)}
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
      />

      {/* ================= DIEGETIC STARDEW-STYLE TOP-LEFT HUD ================= */}
      <div className="pointer-events-none absolute top-3 left-3 z-20 flex flex-col gap-2">
        <div className="pixel-panel pointer-events-auto flex items-center gap-3 bg-[#0e1326]/92 px-3 py-2 backdrop-blur-xs">
          <button
            type="button"
            onClick={() => state.enterScene('home')}
            title="点击快速回到基地"
            className="pixel-panel-dark flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden cursor-pointer"
          >
            <PixelSpritePortrait character={playerSpriteId} size={48} animateWalk />
          </button>

          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-black text-white">{state.companyName}</span>
              <span className="font-pixel bg-amber-400 px-1.5 py-0.5 text-[9px] font-black text-slate-950">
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
              <span className="flex items-center gap-1 font-black text-amber-400">
                <Coins className="h-3.5 w-3.5" />¥{state.cashRmb.toLocaleString()}
              </span>
              <span className="flex items-center gap-1 font-black text-cyan-300">
                <Zap className="h-3.5 w-3.5" />
                {state.computeCredits}⚡
              </span>
              <span className="text-[11px] text-violet-300">
                估值 ¥{(playerVal.totalValuationRmb / 10000).toFixed(1)}万
              </span>
            </div>

            {/* Stardew Focus Stamina Bar */}
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-emerald-300">精力</span>
              <div className="h-2 w-28 border border-slate-700 bg-slate-950">
                <div
                  className={`h-full transition-all ${
                    state.stamina > 35 ? 'bg-emerald-400' : 'bg-rose-400'
                  }`}
                  style={{ width: `${state.stamina}%` }}
                />
              </div>
              <span className="font-mono text-[10px] text-slate-400">{state.stamina}/100</span>
            </div>
          </div>
        </div>

        {/* Location + Epoch Micro-Ribbon */}
        <div className="pixel-panel-dark pointer-events-auto inline-flex w-fit flex-wrap items-center gap-2 bg-[#0b1020]/88 px-2.5 py-1 text-[11px] text-slate-200">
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
            className="pixel-panel-amber pointer-events-auto inline-flex w-fit items-center gap-1.5 bg-[#1b1408]/95 px-2.5 py-1 text-[11px] font-black text-amber-200 hover:text-white cursor-pointer animate-pulse"
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-400" />
            <span>
              本周喷泉广场盛典：{activeFestival.title}（点此前往领津贴！）
            </span>
          </button>
        )}

        {/* Guided Beginner-Friendly Quest Compass */}
        <div className="pixel-panel-dark pointer-events-auto max-w-xs bg-[#0b1122]/90 px-2.5 py-2 text-[11px] backdrop-blur-xs">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setQuestExpanded((v) => !v)}
              className="flex items-center gap-1 text-left font-black text-emerald-300 cursor-pointer"
            >
              <Navigation className="h-3 w-3 shrink-0" />
              <span>{guidedQuest.stageTag}</span>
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
              className="pixel-btn-emerald px-2 py-0.5 text-[10px] font-black cursor-pointer"
            >
              {guidedQuest.actionLabel}
            </button>
          </div>
          {questExpanded && (
            <div className="mt-1 space-y-0.5">
              <div className="font-bold text-white">{guidedQuest.title}</div>
              <div className="text-[10px] leading-snug text-slate-300">{guidedQuest.detail}</div>
            </div>
          )}
        </div>
      </div>

      {/* ================= ULTRA-CLEAN TOP-RIGHT UTILITY STRIP (UNOBSTRUCTED SKY!) ================= */}
      <div className="pointer-events-auto absolute top-3 right-3 z-20 flex items-center gap-1.5">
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
          onClick={() => setArenaOpen(true)}
          title="智算盲测竞技场（当人类评委揪出 AI 漏洞赢奖金与 Elo）"
          className="pixel-btn flex items-center gap-1 bg-[#0e1326]/90 px-2.5 py-1.5 text-xs font-bold text-sky-200 cursor-pointer"
        >
          <Swords className="h-3.5 w-3.5 text-sky-400" />
          <span className="hidden md:inline">盲测({(state.solvedArenaIds ?? []).length}/6)</span>
        </button>

        <button
          type="button"
          onClick={onOpenPassport}
          title="14 大厂打卡护照 & 20 项成就墙"
          className="pixel-btn flex items-center gap-1 bg-[#0e1326]/90 px-2.5 py-1.5 text-xs font-bold text-amber-200 cursor-pointer"
        >
          <Award className="h-3.5 w-3.5 text-amber-400" />
          <span className="hidden sm:inline">护照/成就</span>
        </button>

        <button
          type="button"
          onClick={state.sleepInBedToAdvanceWeek}
          disabled={state.gameOutcome !== 'playing'}
          className="pixel-btn-amber flex items-center gap-1 px-3 py-1.5 text-xs font-black disabled:opacity-50 cursor-pointer"
        >
          <Moon className="h-3.5 w-3.5" />
          <span>睡觉/下周</span>
        </button>

        <button
          type="button"
          onClick={state.toggleBgmMute}
          title={state.bgmMuted ? '开启 5 轨混响 BGM' : '静音背景音乐'}
          className="pixel-btn bg-[#0e1326]/90 p-1.5 text-slate-300 hover:text-white cursor-pointer"
        >
          <Music className={`h-4 w-4 ${state.bgmMuted ? 'text-slate-600' : 'text-amber-300'}`} />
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
        <div className="pointer-events-auto absolute bottom-3 left-1/2 z-20 flex max-w-[96vw] -translate-x-1/2 items-center gap-1 overflow-x-auto border-2 border-amber-500/60 bg-[#12101c]/94 px-2 py-1.5 shadow-2xl backdrop-blur-xs">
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
              className={`relative flex min-w-[58px] flex-col items-center justify-center border px-1.5 py-1 transition-all cursor-pointer ${
                slot.highlight
                  ? 'border-amber-400 bg-amber-950/55 hover:bg-amber-900/60'
                  : 'border-slate-700/80 bg-[#0b1022]/90 hover:border-cyan-400 hover:bg-slate-800/80'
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
        <div className="pointer-events-none absolute bottom-3 left-3 z-10 hidden rounded bg-black/55 px-2 py-1 font-mono text-[9px] text-slate-400 xl:block">
          [WASD/点击] 走动 · [Space/E] 互动 · [1~9] 快捷栏 · {unlock.currentPhaseLabel}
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

      {/* ================= OVERLAY MODAL: FAST-TRAVEL WORLD MAP ================= */}
      {drawer === 'map' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs">
          <div className="pixel-panel max-h-[88vh] w-full max-w-5xl overflow-y-auto p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
              <div className="flex flex-wrap items-center gap-2">
                <Compass className="h-4 w-4 text-cyan-400" />
                <h3 className="text-sm font-black text-white">全球智算三区快轨地图 &amp; AI 产业链星图</h3>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => setMapViewMode('grid')}
                    className={`px-2 py-0.5 text-[11px] font-bold cursor-pointer ${
                      mapViewMode === 'grid' ? 'pixel-btn-cyan' : 'pixel-btn text-slate-300'
                    }`}
                  >
                    🗺️ 三区快轨
                  </button>
                  <button
                    type="button"
                    onClick={() => setMapViewMode('graph')}
                    className={`px-2 py-0.5 text-[11px] font-bold cursor-pointer ${
                      mapViewMode === 'graph' ? 'pixel-btn-amber' : 'pixel-btn text-slate-300'
                    }`}
                  >
                    🕸️ 产业链星图
                  </button>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawer('none')}
                className="pixel-btn p-1 text-slate-300 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mb-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setDrawer('none');
                  state.enterScene('home');
                }}
                className="pixel-btn-cyan flex items-center gap-1.5 px-3 py-2 text-xs font-black cursor-pointer"
              >
                <Home className="h-4 w-4" /> 温馨小窝基地
              </button>
              <button
                type="button"
                onClick={() => {
                  setDrawer('none');
                  state.enterScene('starlight_cafe');
                }}
                className="pixel-btn flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-amber-200 cursor-pointer"
              >
                <Coffee className="h-4 w-4 text-amber-400" /> 星光 AI 咖啡馆（全员夜谈）
              </button>
              <button
                type="button"
                onClick={() => {
                  setDrawer('none');
                  state.enterScene('festival_plaza');
                }}
                className={`flex items-center gap-1.5 px-3 py-2 text-xs font-black cursor-pointer ${
                  activeFestival && !festivalClaimed
                    ? 'pixel-btn-amber'
                    : 'pixel-btn text-emerald-200'
                }`}
              >
                <Sparkles className="h-4 w-4" />
                <span>
                  中央智算喷泉广场
                  {activeFestival && !festivalClaimed ? ' 🎉庆典中!' : ''}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setDrawer('none');
                  state.enterScene('street_west');
                }}
                className="pixel-btn flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-sky-300 cursor-pointer"
              >
                <Train className="h-4 w-4" /> 西区·硅谷算力大道 (5)
              </button>
              <button
                type="button"
                onClick={() => {
                  setDrawer('none');
                  state.enterScene('street_east');
                }}
                className="pixel-btn flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-amber-300 cursor-pointer"
              >
                <Train className="h-4 w-4" /> 东区·国产智算大道 (5)
              </button>
              <button
                type="button"
                onClick={() => {
                  setDrawer('none');
                  state.enterScene('street_frontier');
                }}
                className="pixel-btn flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-teal-300 cursor-pointer"
              >
                <Rocket className="h-4 w-4" /> 先锋区·超算多模态港 (4)
              </button>
              <button
                type="button"
                onClick={() => {
                  setDrawer('none');
                  state.setActiveView('market');
                }}
                className="pixel-btn-amber flex items-center gap-1.5 px-3 py-2 text-xs font-black cursor-pointer"
              >
                <Globe className="h-4 w-4" /> 全球智算虚拟交易所
              </button>
            </div>

            {mapViewMode === 'graph' ? (
              <React.Suspense
                fallback={<div className="py-12 text-center text-xs text-cyan-300">正在加载星图...</div>}
              >
                <AiEcosystemGraph
                  gameState={state}
                  onJumpScene={(s) => {
                    setDrawer('none');
                    state.enterScene(s);
                  }}
                />
              </React.Suspense>
            ) : (
              [
                { title: '西区 · 硅谷算力大道', list: WEST_COMPANIES, cls: 'text-sky-300' },
                { title: '东区 · 东方智算大道', list: EAST_COMPANIES, cls: 'text-amber-300' },
                { title: '先锋区 · 超算与多模态港', list: FRONTIER_COMPANIES, cls: 'text-teal-300' },
              ].map((group) => (
                <div key={group.title} className="mb-3">
                  <div className={`mb-1.5 text-xs font-black ${group.cls}`}>{group.title}</div>
                  <div className="grid gap-2 sm:grid-cols-5">
                    {group.list.map((c) => {
                      const done = state.completedAppTaskIds.includes(c.appTask.id);
                      const hearts = state.friendship[c.id] ?? 0;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            setDrawer('none');
                            state.enterScene(c.id);
                          }}
                          className={`flex flex-col items-center p-2 text-center cursor-pointer ${
                            done ? 'pixel-panel-emerald' : 'pixel-panel-dark hover:border-cyan-400'
                          }`}
                        >
                          <PixelSpritePortrait character={c.npcSprite} size={46} animateWalk />
                          <div className="mt-1 text-xs font-black text-white">{c.shortName}</div>
                          <div className="text-[10px] text-slate-400">{c.npcName}</div>
                          <div className="mt-0.5 text-[10px]">
                            <span className={done ? 'text-emerald-300' : 'text-amber-300'}>
                              {done ? '✓ 已通关' : '! 待委托'}
                            </span>
                            {hearts > 0 && <span className="ml-1 text-rose-400">{hearts}♥</span>}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ================= OVERLAY MODAL: WORKSTATION (CONTRACTS & UNIT ECONOMICS) ================= */}
      {drawer === 'workstation' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs">
          <div className="pixel-panel max-h-[88vh] w-full max-w-6xl overflow-y-auto p-4">
            <div className="mb-3 flex items-center justify-between border-b border-slate-800 pb-2">
              <div className="flex items-center gap-2">
                <Briefcase className="h-4 w-4 text-amber-400" />
                <h3 className="text-sm font-black text-white">
                  {profile.title} · 电脑工作台（商业订单与本周单位经济）
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setDrawer('none');
                    setCoolingGameOpen(true);
                  }}
                  className="pixel-btn-cyan px-2.5 py-1 text-[11px] font-black cursor-pointer"
                >
                  ❄️ GPU 散热微操挑战 (+¥1,200)
                </button>
              </div>
              <button
                type="button"
                onClick={() => setDrawer('none')}
                className="pixel-btn p-1 text-slate-300 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid gap-4 lg:grid-cols-12">
              <div className="pixel-panel-dark space-y-2 p-4 font-mono text-xs lg:col-span-5">
                <div className="mb-2 flex items-center justify-between font-sans">
                  <span className="flex items-center gap-1.5 text-sm font-black text-white">
                    <TrendingUp className="h-4 w-4 text-amber-400" />
                    本周收支拆解
                  </span>
                  <span className="font-mono text-[11px] text-cyan-300">
                    {preview.totalMillionTokens}M Tok/周
                  </span>
                </div>
                <div className="flex justify-between text-emerald-300">
                  <span>+ 合同/自研 API 周营收</span>
                  <span>+¥{preview.revenueRmb.toLocaleString()}</span>
                </div>
                {preview.eventBonusRmb > 0 && (
                  <div className="flex justify-between text-lime-300">
                    <span>+ 行业/并网/区域红利</span>
                    <span>+¥{preview.eventBonusRmb.toLocaleString()}</span>
                  </div>
                )}
                <div className="flex justify-between text-cyan-300">
                  <span>
                    - {state.stack.deployMode === 'local_gpu' ? '本地显卡电费' : `云 API (${preview.activeProviderName})`}
                  </span>
                  <span>-¥{preview.apiOrComputeCostRmb.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>- 固定开支与贷/空息</span>
                  <span>-¥{preview.fixedOpsCostRmb.toLocaleString()}</span>
                </div>
                {(preview.hallucinationPenaltyRmb > 0 || preview.oomPenaltyRmb > 0) && (
                  <div className="flex justify-between font-bold text-rose-400">
                    <span>- 幻觉({preview.effectiveHallucinationPct}%)/OOM赔付</span>
                    <span>-¥{(preview.hallucinationPenaltyRmb + preview.oomPenaltyRmb).toLocaleString()}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-slate-700 pt-2 text-sm font-black">
                  <span className="text-white">预计周净利润</span>
                  <span className={preview.netProfitRmb >= 0 ? 'text-amber-400' : 'text-rose-400'}>
                    {preview.netProfitRmb >= 0 ? '+' : ''}¥{preview.netProfitRmb.toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2 lg:col-span-7">
                {availableContracts.map((contract) => {
                  const isActive = state.activeContractIds.includes(contract.id);
                  const lockedApp =
                    !!contract.requiresAppTaskId &&
                    !state.completedAppTaskIds.includes(contract.requiresAppTaskId);
                  const lockedClean = contract.requiresCleanData && !state.completedLabs.lab2;
                  const lockedPrivate =
                    contract.requiresPrivateDeploy &&
                    (state.stack.deployMode !== 'local_gpu' || state.stack.isOom);
                  const lockedAgent = contract.requiresAgentPassed && !state.completedLabs.lab5;
                  const isLocked =
                    !isActive && (lockedApp || lockedClean || lockedPrivate || lockedAgent);
                  return (
                    <div
                      key={contract.id}
                      className={`flex flex-col justify-between p-3 ${
                        isActive ? 'pixel-panel-emerald' : 'pixel-panel-dark'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-[10px] text-slate-400">{contract.clientName}</div>
                            <div className="text-xs font-black text-white">{contract.title}</div>
                          </div>
                          <span className="font-mono text-xs font-black text-amber-400">
                            +¥{contract.weeklyRevenueRmb.toLocaleString()}/周
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-slate-300">{contract.description}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => state.toggleContract(contract.id)}
                        className={`mt-2.5 flex w-full items-center justify-center gap-1 py-1.5 text-xs font-bold cursor-pointer ${
                          isActive
                            ? 'pixel-btn text-slate-200'
                            : isLocked
                            ? 'pixel-btn text-rose-300 opacity-75'
                            : 'pixel-btn-emerald'
                        }`}
                      >
                        {isActive ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                            <span>履约中（点此暂停）</span>
                          </>
                        ) : isLocked ? (
                          <>
                            <Lock className="h-3.5 w-3.5" />
                            <span>未解锁对应门槛</span>
                          </>
                        ) : (
                          <span>签下该合同</span>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= OVERLAY MODAL: AI STACK & 6 CS336 LABS ================= */}
      {drawer === 'labs' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs">
          <div className="pixel-panel max-h-[88vh] w-full max-w-5xl overflow-y-auto p-4">
            <div className="mb-3 flex items-center justify-between border-b border-slate-800 pb-2">
              <div className="flex items-center gap-2">
                <Microscope className="h-4 w-4 text-violet-400" />
                <h3 className="text-sm font-black text-white">
                  AI 全栈架构透视 &amp; Stanford CS336 六大原理实验台 ({completedLabsCount}/6)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDrawer('none')}
                className="pixel-btn p-1 text-slate-300 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid gap-4 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <StackCrossSection
                  gameState={state}
                  onEnterLab={(lab) => {
                    setDrawer('none');
                    state.setActiveView(lab);
                  }}
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5 lg:col-span-7">
                {[
                  { id: 'lab0' as const, title: 'Lab 0 · 推理黑盒', sub: 'Softmax 采样轮盘 / 记忆窗口' },
                  { id: 'lab1' as const, title: 'Lab 1 · CS336 A1', sub: 'BPE 分词与微 Transformer 反向传播' },
                  { id: 'lab2' as const, title: 'Lab 2 · CS336 A4', sub: '语料清洗、去重排毒与重训' },
                  { id: 'lab3' as const, title: 'Lab 3 · CS336 A2/3', sub: '显存 INT4 量化与 Chinchilla 缩放律' },
                  { id: 'lab4' as const, title: 'Lab 4 · CS336 A5', sub: 'RLHF 防拍马屁 & GRPO 慢思考' },
                  { id: 'lab5' as const, title: 'Lab 5 · Agent 沙盒', sub: 'ReAct + MCP 工具 + 防注入红队' },
                ].map((item) => {
                  const done = state.completedLabs[item.id];
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setDrawer('none');
                        state.setActiveView(item.id);
                      }}
                      className={`p-3 text-left cursor-pointer ${
                        done ? 'pixel-panel-emerald' : 'pixel-panel-dark hover:border-violet-400'
                      }`}
                    >
                      <div className="font-pixel text-[10px] text-violet-300">{item.title}</div>
                      <div className="mt-1 text-xs font-bold text-white">{item.sub}</div>
                      <div
                        className={`mt-1.5 text-[10px] font-bold ${
                          done ? 'text-emerald-300' : 'text-slate-400'
                        }`}
                      >
                        {done ? '★ 已通关（永久加成 + Arena Elo）' : '点击推门进入实验台 →'}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= LAZY-LOADED FEATURE MODALS ================= */}
      <React.Suspense fallback={null}>
        {drawer === 'mementos' && (
          <MemoryAlbumModal
            open
            gameState={state}
            onClose={() => setDrawer('none')}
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

      {/* ================= STARDEW MAILBOX & CAFE BARISTA SHOP ================= */}
      <React.Suspense fallback={null}>
        {mailboxOpen && (
          <MailboxModal
            open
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
    </div>
  );
};
