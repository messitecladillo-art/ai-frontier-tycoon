import React, { Suspense } from 'react';
import { useShallow } from 'zustand/react/shallow';
import {
  setBgmDucking,
  setBgmMuted,
  setBgmTrack,
  setRainAmbience,
  setSfxMuted,
} from '@/engine/audio/pixelSfx';
import { getActiveTownFestival } from '@/engine/game/npcSchedule';
import { isValidSceneId } from '@/engine/game/saveSanitizer';
import type { ViewMode } from '@/engine/game/types';
import { loadPlayerPrefs, subscribePlayerPrefs } from '@/engine/game/playerPrefs';
import {
  decodeChallengeSnapshot,
  saveImportedPeerSnapshot,
  type PeerChallengeSnapshot,
} from '@/engine/game/snapshotShare';
import { getTimePeriod } from '@/engine/world/rpgSceneRenderer';
import { useGameStore } from '@/store/gameStore';
import { resumeSaving, saveWarning, watchSaveWarning } from '@/engine/game/communicationStorage';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { MainConsole } from '@/components/dashboard/MainConsole';
import { OnboardingTourOverlay } from '@/components/dashboard/OnboardingTourOverlay';
import { RouteSelectScreen } from '@/components/dashboard/RouteSelectScreen';

const StoryCutscenePlayer = React.lazy(() =>
  import('@/components/world/StoryCutscenePlayer').then((m) => ({ default: m.StoryCutscenePlayer }))
);
const CodexDrawer = React.lazy(() =>
  import('@/components/dashboard/CodexDrawer').then((m) => ({ default: m.CodexDrawer }))
);
const PassportModal = React.lazy(() =>
  import('@/components/dashboard/PassportModal').then((m) => ({ default: m.PassportModal }))
);
const ClassroomCompareModal = React.lazy(() =>
  import('@/components/dashboard/ClassroomCompareModal').then((m) => ({
    default: m.ClassroomCompareModal,
  }))
);
const Lab0Inference = React.lazy(() =>
  import('@/components/labs/Lab0Inference').then((m) => ({ default: m.Lab0Inference }))
);
const Lab1Basics = React.lazy(() =>
  import('@/components/labs/Lab1Basics').then((m) => ({ default: m.Lab1Basics }))
);
const Lab2DataPipeline = React.lazy(() =>
  import('@/components/labs/Lab2DataPipeline').then((m) => ({ default: m.Lab2DataPipeline }))
);
const Lab3VramDeploy = React.lazy(() =>
  import('@/components/labs/Lab3VramDeploy').then((m) => ({ default: m.Lab3VramDeploy }))
);
const Lab4Alignment = React.lazy(() =>
  import('@/components/labs/Lab4Alignment').then((m) => ({ default: m.Lab4Alignment }))
);
const Lab5AgentSandbox = React.lazy(() =>
  import('@/components/labs/Lab5AgentSandbox').then((m) => ({ default: m.Lab5AgentSandbox }))
);
const GlobalMarketTerminal = React.lazy(() =>
  import('@/components/market/GlobalMarketTerminal').then((m) => ({
    default: m.GlobalMarketTerminal,
  }))
);

const LabLoadingFallback: React.FC = () => (
  <div className="flex min-h-[60vh] items-center justify-center">
    <div className="pixel-panel px-6 py-4 text-xs font-bold text-cyan-300">
      正在启动 CS336 原理实验台...
    </div>
  </div>
);

/** Isolated audio/BGM director: subscribes only to audio-relevant coarse flags, not raw clock ticks. */
const AudioDirector: React.FC = () => {
  const {
    started,
    sfxMuted,
    bgmMuted,
    activeCutsceneId,
    activeView,
    currentScene,
    isHomeNight,
    week,
    duckAudio,
  } = useGameStore(
    useShallow((s) => ({
      started: s.started,
      sfxMuted: s.sfxMuted,
      bgmMuted: s.bgmMuted,
      activeCutsceneId: s.activeCutsceneId,
      activeView: s.activeView,
      currentScene: s.currentScene,
      isHomeNight:
        s.currentScene === 'home' && getTimePeriod(s.timeOfDayMinutes) === 'night',
      week: s.week,
      duckAudio: Boolean(s.comms.activeCall || s.comms.meeting),
    }))
  );

  React.useEffect(() => {
    setSfxMuted(sfxMuted);
  }, [sfxMuted]);

  React.useEffect(() => {
    setBgmMuted(bgmMuted);
  }, [bgmMuted]);

  React.useEffect(() => {
    setBgmDucking(duckAudio ? 0.28 : 1.0);
  }, [duckAudio]);

  React.useEffect(() => {
    const isFestivalNow =
      (currentScene === 'festival_plaza' || currentScene === 'town_hub') &&
      getActiveTownFestival(week) !== null;
    const stargazeHqs = currentScene === 'kimi' || currentScene === 'stepfun' || currentScene === 'deepmind';
    const computeHqs =
      currentScene === 'nvidia' ||
      currentScene === 'xai' ||
      currentScene === 'meta_hf' ||
      currentScene === 'openai' ||
      currentScene === 'doubao';
    const atelierHqs =
      currentScene === 'deepseek' ||
      currentScene === 'anthropic' ||
      currentScene === 'mistral' ||
      currentScene === 'qwen' ||
      currentScene === 'zhipu' ||
      currentScene === 'minimax';

    if (!started || activeCutsceneId) {
      setBgmTrack('piano');
    } else if (activeView !== 'world') {
      setBgmTrack('lab');
    } else if (currentScene === 'starlight_cafe' || atelierHqs) {
      setBgmTrack('cafe');
    } else if (stargazeHqs) {
      setBgmTrack('stargaze');
    } else if (computeHqs) {
      setBgmTrack('lab');
    } else if (isFestivalNow) {
      setBgmTrack('festival');
    } else if (isHomeNight) {
      setBgmTrack('piano');
    } else {
      setBgmTrack('town');
    }

    const isOutdoors =
      currentScene === 'town_hub' ||
      currentScene === 'street_west' ||
      currentScene === 'street_east' ||
      currentScene === 'street_frontier' ||
      currentScene === 'festival_plaza';
    const rainyCutscene =
      activeCutsceneId === 'prologue' || activeCutsceneId === 'act3_rainy_crisis';
    const rainyOutdoor = activeView === 'world' && isOutdoors && week % 3 === 1;
    setRainAmbience(started && (rainyCutscene || rainyOutdoor));
  }, [started, activeCutsceneId, activeView, currentScene, isHomeNight, week]);

  return null;
};

/** Isolated achievement watcher: prevents Root App from re-rendering on gameplay milestones. */
const AchievementWatcher: React.FC = () => {
  const sig = useGameStore(
    useShallow((s) => ({
      started: s.started,
      tasks: s.completedAppTaskIds.length,
      gpus: s.stack.ownedGpuIds.length,
      bulletins: s.completedBulletinIds.length,
      quizzes: s.answeredQuizIds.length,
      crossovers: s.seenCafeCrossoverIds.length,
      festivals: s.claimedFestivalWeeks.length,
      decors: s.ownedDecorIds.length,
      botTier: s.botEvolutionTier,
      rounds: s.market.capital.completedRounds.length,
      launched: s.market.ownModel.launched,
      profit: s.market.realizedTradingProfitRmb,
      holdings: Object.keys(s.market.portfolio).length,
      codex: s.unlockedCodexIds.length,
      millionaire: s.cashRmb >= 1_000_000,
      labs: Object.values(s.completedLabs).filter(Boolean).length,
      fiveHearts: Object.values(s.friendship).filter((h) => (h ?? 0) >= 5).length,
      photos: s.comms.photos.length,
      metCount: s.comms.appointments.filter((a) => a.status === 'met').length,
      teamCount: s.comms.team.length,
      deliveredProjects: s.comms.projects.filter((p) => p.status === 'delivered').length,
      flags: s.comms.flags.length,
      exhibits: (s.inspectedExhibitIds ?? []).length,
    }))
  );

  React.useEffect(() => {
    if (!sig.started) return;
    useGameStore.getState().syncAchievements();
  }, [sig]);

  return null;
};

/** Isolated toast banner so transient toasts never re-render the canvas or labs. */
const ToastBanner: React.FC = () => {
  const latestToast = useGameStore((s) => s.latestToast);
  const [visibleToastId, setVisibleToastId] = React.useState<number | null>(null);

  React.useEffect(() => {
    if (!latestToast) return;
    setVisibleToastId(latestToast.id);
    const t = window.setTimeout(() => {
      setVisibleToastId((curr) => (curr === latestToast.id ? null : curr));
    }, 4200);
    return () => window.clearTimeout(t);
  }, [latestToast]);

  if (!latestToast || visibleToastId !== latestToast.id) return null;

  const toastTone = {
    cyan: 'pixel-panel-cyan text-cyan-100',
    amber: 'pixel-panel-amber text-amber-100',
    emerald: 'pixel-panel-emerald text-emerald-100',
    rose: 'pixel-panel-crimson text-rose-100',
  };

  return (
    <div className="pointer-events-none fixed right-4 bottom-4 z-50 max-w-md max-sm:bottom-24 max-sm:left-16 max-sm:right-2">
      <div className={`px-4 py-3 text-xs font-bold shadow-2xl ${toastTone[latestToast.tone]}`}>
        {latestToast.text}
      </div>
    </div>
  );
};

/** Keeps global accessibility largeText preference bi-directionally synced with Star Isle comms.prefs. */
const PrefsSyncBridge: React.FC = () => {
  React.useEffect(() => {
    const syncToComms = (largeText: boolean) => {
      const curr = useGameStore.getState();
      if (curr.comms.prefs.largeText !== largeText) {
        curr.communicate({ type: 'prefs', patch: { largeText } });
      }
    };
    syncToComms(loadPlayerPrefs().largeText);
    return subscribePlayerPrefs((prefs) => syncToComms(prefs.largeText));
  }, []);
  return null;
};

/** Lazy overlay wrapper so App itself only subscribes to full state when a drawer/cutscene is actually open. */
const ActiveOverlays: React.FC<{
  codexOpen: boolean;
  passportOpen: boolean;
  compareOpen: boolean;
  comparePeerId: string | null;
  onCloseCodex: () => void;
  onClosePassport: () => void;
  onCloseCompare: () => void;
  onOpenCompare: () => void;
}> = ({
  codexOpen,
  passportOpen,
  compareOpen,
  comparePeerId,
  onCloseCodex,
  onClosePassport,
  onCloseCompare,
  onOpenCompare,
}) => {
  const activeCutsceneId = useGameStore((s) => s.activeCutsceneId);
  if (!activeCutsceneId && !codexOpen && !passportOpen && !compareOpen) return null;
  return (
    <ActiveOverlaysInner
      codexOpen={codexOpen}
      passportOpen={passportOpen}
      compareOpen={compareOpen}
      comparePeerId={comparePeerId}
      onCloseCodex={onCloseCodex}
      onClosePassport={onClosePassport}
      onCloseCompare={onCloseCompare}
      onOpenCompare={onOpenCompare}
    />
  );
};

const ActiveOverlaysInner: React.FC<{
  codexOpen: boolean;
  passportOpen: boolean;
  compareOpen: boolean;
  comparePeerId: string | null;
  onCloseCodex: () => void;
  onClosePassport: () => void;
  onCloseCompare: () => void;
  onOpenCompare: () => void;
}> = ({
  codexOpen,
  passportOpen,
  compareOpen,
  comparePeerId,
  onCloseCodex,
  onClosePassport,
  onCloseCompare,
  onOpenCompare,
}) => {
  const state = useGameStore();
  return (
    <>
      {state.activeCutsceneId && (
        <ErrorBoundary scope="panel" title="剧情过场异常保护" onRecover={state.finishCutscene}>
          <Suspense fallback={null}>
            <StoryCutscenePlayer
              cutsceneId={state.activeCutsceneId}
              gameState={state}
              onFinish={state.finishCutscene}
            />
          </Suspense>
        </ErrorBoundary>
      )}
      <Suspense fallback={null}>
        {codexOpen && (
          <ErrorBoundary scope="panel" title="科普百科抽屉异常保护" onRecover={onCloseCodex}>
            <CodexDrawer
              open={codexOpen}
              unlockedIds={state.unlockedCodexIds}
              gameState={state}
              onAnswerQuiz={state.recordQuizAnswer}
              onUnlockCodex={state.unlockCodex}
              onJumpScene={state.enterScene}
              onClose={onCloseCodex}
            />
          </ErrorBoundary>
        )}
        {passportOpen && (
          <ErrorBoundary scope="panel" title="毕业档案异常保护" onRecover={onClosePassport}>
            <PassportModal
              open={passportOpen}
              gameState={state}
              onClose={onClosePassport}
              onJumpScene={state.enterScene}
              onJumpLab={state.setActiveView}
              onOpenCompare={() => {
                onClosePassport();
                onOpenCompare();
              }}
            />
          </ErrorBoundary>
        )}
        {compareOpen && (
          <ErrorBoundary scope="panel" title="课堂 PK 对比面板异常保护" onRecover={onCloseCompare}>
            <ClassroomCompareModal
              open={compareOpen}
              gameState={state}
              initialSelectedPeerId={comparePeerId}
              onClose={onCloseCompare}
              onSyncAchievements={state.syncAchievements}
              onJumpScene={state.enterScene}
              onJumpView={state.setActiveView}
            />
          </ErrorBoundary>
        )}
      </Suspense>
    </>
  );
};

export const App: React.FC = () => {
  const ready = React.useSyncExternalStore(
    useGameStore.persist.onFinishHydration,
    useGameStore.persist.hasHydrated
  );
  const issue = React.useSyncExternalStore(watchSaveWarning, saveWarning);
  if (!ready || issue === 'damaged' || issue === 'recovery') {
    return (
      <div className="bg-pixel-grid grid h-screen place-items-center p-5 text-amber-100">
        <div className="pixel-panel max-w-md space-y-4 p-6 leading-7" role="status">
          {!ready ? (
            '正在整理相册与通讯记录…'
          ) : (
            <>
              <h2 className="font-bold">暂时无法读取完整存档</h2>
              <p>
                {issue === 'recovery'
                  ? '主进度还在。部分照片和历史消息暂时无法读取，自动保存已暂停。使用本地摘要继续后，将从最近的消息重新保存。'
                  : '自动存档损坏或浏览器无法读取。可以重试，或返回标题页从手动槽位或文件恢复。'}
              </p>
              <div className="flex flex-wrap gap-3">
                <button className="pixel-btn-amber px-3" onClick={() => window.location.reload()}>
                  重新读取
                </button>
                <button className="pixel-btn px-3" onClick={resumeSaving}>
                  {issue === 'recovery' ? '使用本地摘要继续' : '返回标题页'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }
  return (
    <>
      <Game />
      {issue === 'quota' && (
        <div
          className="fixed inset-x-2 top-2 z-[100] mx-auto w-fit bg-rose-950 px-4 py-2 text-sm text-white"
          role="alert"
        >
          自动保存失败。请检查浏览器存储空间，先在设置里导出存档。
        </div>
      )}
    </>
  );
};

const Game: React.FC = () => {
  const {
    started,
    activeView,
    activeCutsceneId,
    week,
    startRoute,
    importSaveState,
    setActiveView,
  } = useGameStore(
    useShallow((s) => ({
      started: s.started,
      activeView: s.activeView,
      activeCutsceneId: s.activeCutsceneId,
      week: s.week,
      startRoute: s.startRoute,
      importSaveState: s.importSaveState,
      setActiveView: s.setActiveView,
    }))
  );
  const [codexOpen, setCodexOpen] = React.useState(false);
  const [passportOpen, setPassportOpen] = React.useState(false);
  const [compareOpen, setCompareOpen] = React.useState(false);
  const [comparePeerId, setComparePeerId] = React.useState<string | null>(null);
  const [incomingChallenge, setIncomingChallenge] = React.useState<PeerChallengeSnapshot | null>(null);

  // URL Deep-Linking for Teachers, Classroom Demos & Peer PK Challenge Links (?mode=classroom&jump=lab3&scene=deepseek&challenge=AFT1_...)
  React.useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const mode = params.get('mode');
      const jump = params.get('jump');
      const scene = params.get('scene');
      const challenge = params.get('challenge');
      const live = useGameStore.getState();

      if (challenge) {
        const decoded = decodeChallengeSnapshot(challenge);
        if (decoded.ok) {
          saveImportedPeerSnapshot(decoded.snapshot);
          setComparePeerId(decoded.snapshot.id);
          setIncomingChallenge(decoded.snapshot);
          if (live.started) {
            setCompareOpen(true);
            live.syncAchievements();
          }
        }
      }

      if (mode === 'classroom' && !live.started) {
        live.startRoute('grad', 'AI 科普课堂沙盒', true);
      } else if ((jump || scene) && !live.started) {
        live.startRoute('grad', undefined, false);
      }

      const validViews: ViewMode[] = ['world', 'market', 'lab0', 'lab1', 'lab2', 'lab3', 'lab4', 'lab5'];
      if (jump && validViews.includes(jump as ViewMode)) {
        useGameStore.getState().setActiveView(jump as ViewMode);
      }
      if (scene && isValidSceneId(scene)) {
        useGameStore.getState().enterScene(scene);
      }
    } catch {
      // ignore invalid URL params
    }
  }, []);

  const openCodex = React.useCallback(() => setCodexOpen(true), []);
  const openPassport = React.useCallback(() => setPassportOpen(true), []);
  const openCompare = React.useCallback(() => setCompareOpen(true), []);
  const closeCodex = React.useCallback(() => setCodexOpen(false), []);
  const closePassport = React.useCallback(() => setPassportOpen(false), []);
  const closeCompare = React.useCallback(() => setCompareOpen(false), []);
  const returnToWorld = React.useCallback(() => setActiveView('world'), [setActiveView]);

  if (!started) {
    return (
      <>
        <AudioDirector />
        <PrefsSyncBridge />
        <RouteSelectScreen
          onStart={startRoute}
          onImportSave={importSaveState}
          incomingChallenge={incomingChallenge}
        />
      </>
    );
  }

  return (
    <div
      className={
        activeView === 'world' ? 'h-screen w-screen overflow-hidden' : 'bg-pixel-grid min-h-screen pb-10'
      }
    >
      <AudioDirector />
      <AchievementWatcher />
      <PrefsSyncBridge />

      {activeView === 'world' && (
        <MainConsole
          onOpenCodex={openCodex}
          onOpenPassport={openPassport}
          onOpenCompare={openCompare}
          externalOverlayOpen={codexOpen || passportOpen || compareOpen}
        />
      )}

      {activeView !== 'world' && (
        <ErrorBoundary scope="panel" title="实验台 / 交易所异常保护" onRecover={returnToWorld}>
          <Suspense fallback={<LabLoadingFallback />}>
            {activeView === 'market' && <GlobalMarketTerminal />}
            {activeView === 'lab0' && <Lab0Inference />}
            {activeView === 'lab1' && <Lab1Basics />}
            {activeView === 'lab2' && <Lab2DataPipeline />}
            {activeView === 'lab3' && <Lab3VramDeploy />}
            {activeView === 'lab4' && <Lab4Alignment />}
            {activeView === 'lab5' && <Lab5AgentSandbox />}
          </Suspense>
        </ErrorBoundary>
      )}

      <ActiveOverlays
        codexOpen={codexOpen}
        passportOpen={passportOpen}
        compareOpen={compareOpen}
        comparePeerId={comparePeerId}
        onCloseCodex={closeCodex}
        onClosePassport={closePassport}
        onCloseCompare={closeCompare}
        onOpenCompare={openCompare}
      />

      <OnboardingTourOverlay
        visible={started && activeView === 'world' && !activeCutsceneId && week <= 2}
      />

      <ToastBanner />
    </div>
  );
};

export default App;
