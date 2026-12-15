import React, { Suspense } from 'react';
import { setBgmMuted, setBgmTrack, setRainAmbience, setSfxMuted } from '@/engine/audio/pixelSfx';
import { getActiveTownFestival } from '@/engine/game/npcSchedule';
import { getTimePeriod } from '@/engine/world/rpgSceneRenderer';
import { useGameStore } from '@/store/gameStore';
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

export const App: React.FC = () => {
  const state = useGameStore();
  const {
    started,
    activeView,
    startRoute,
    unlockedCodexIds,
    latestToast,
    sfxMuted,
    bgmMuted,
    activeCutsceneId,
    finishCutscene,
    currentScene,
    timeOfDayMinutes,
  } = state;
  const [codexOpen, setCodexOpen] = React.useState(false);
  const [passportOpen, setPassportOpen] = React.useState(false);
  const [visibleToastId, setVisibleToastId] = React.useState<number | null>(null);

  React.useEffect(() => {
    setSfxMuted(sfxMuted);
  }, [sfxMuted]);

  React.useEffect(() => {
    setBgmMuted(bgmMuted);
  }, [bgmMuted]);

  // Adaptive 5-track To-the-Moon / Stardew BGM + Gentle Rain Ambience switching
  React.useEffect(() => {
    const isFestivalNow =
      currentScene === 'festival_plaza' && getActiveTownFestival(state.week) !== null;
    if (!started || activeCutsceneId) {
      setBgmTrack('piano');
    } else if (activeView !== 'world') {
      setBgmTrack('lab');
    } else if (currentScene === 'starlight_cafe') {
      setBgmTrack('cafe');
    } else if (isFestivalNow) {
      setBgmTrack('festival');
    } else if (currentScene === 'home' && getTimePeriod(timeOfDayMinutes) === 'night') {
      setBgmTrack('piano');
    } else {
      setBgmTrack('town');
    }

    const isOutdoors =
      currentScene === 'street_west' ||
      currentScene === 'street_east' ||
      currentScene === 'street_frontier' ||
      currentScene === 'festival_plaza';
    const rainyCutscene =
      activeCutsceneId === 'prologue' || activeCutsceneId === 'act3_rainy_crisis';
    const rainyOutdoor = activeView === 'world' && isOutdoors && state.week % 3 === 1;
    setRainAmbience(started && (rainyCutscene || rainyOutdoor));
  }, [started, activeCutsceneId, activeView, currentScene, timeOfDayMinutes, state.week]);

  React.useEffect(() => {
    if (!started) return;
    state.syncAchievements();
  }, [
    started,
    state.completedAppTaskIds.length,
    state.stack.ownedGpuIds.length,
    state.completedBulletinIds.length,
    state.answeredQuizIds.length,
    state.seenCafeCrossoverIds.length,
    state.claimedFestivalWeeks.length,
    state.ownedDecorIds.length,
    state.botEvolutionTier,
    state.market.capital.completedRounds.length,
    state.market.ownModel.launched,
    state.market.realizedTradingProfitRmb,
    Object.keys(state.market.portfolio).length,
    state.unlockedCodexIds.length,
    state.cashRmb >= 1_000_000,
    Object.values(state.completedLabs).filter(Boolean).length,
    Object.values(state.friendship).filter((h) => (h ?? 0) >= 5).length,
  ]);

  React.useEffect(() => {
    if (!latestToast) return;
    setVisibleToastId(latestToast.id);
    const t = window.setTimeout(() => {
      setVisibleToastId((curr) => (curr === latestToast.id ? null : curr));
    }, 4200);
    return () => window.clearTimeout(t);
  }, [latestToast]);

  if (!started) {
    return <RouteSelectScreen onStart={startRoute} onImportSave={state.importSaveState} />;
  }

  const toastTone = {
    cyan: 'pixel-panel-cyan text-cyan-100',
    amber: 'pixel-panel-amber text-amber-100',
    emerald: 'pixel-panel-emerald text-emerald-100',
    rose: 'pixel-panel-crimson text-rose-100',
  };

  return (
    <div className={activeView === 'world' ? 'h-screen w-screen overflow-hidden' : 'bg-pixel-grid min-h-screen pb-10'}>
      {activeView === 'world' && (
        <MainConsole
          onOpenCodex={() => setCodexOpen(true)}
          onOpenPassport={() => setPassportOpen(true)}
          externalOverlayOpen={codexOpen || passportOpen}
        />
      )}
      {activeView !== 'world' && (
        <Suspense fallback={<LabLoadingFallback />}>
          {activeView === 'market' && <GlobalMarketTerminal />}
          {activeView === 'lab0' && <Lab0Inference />}
          {activeView === 'lab1' && <Lab1Basics />}
          {activeView === 'lab2' && <Lab2DataPipeline />}
          {activeView === 'lab3' && <Lab3VramDeploy />}
          {activeView === 'lab4' && <Lab4Alignment />}
          {activeView === 'lab5' && <Lab5AgentSandbox />}
        </Suspense>
      )}

      {activeCutsceneId && (
        <Suspense fallback={null}>
          <StoryCutscenePlayer
            cutsceneId={activeCutsceneId}
            gameState={state}
            onFinish={finishCutscene}
          />
        </Suspense>
      )}

      <OnboardingTourOverlay
        visible={started && activeView === 'world' && !activeCutsceneId && state.week <= 2}
      />

      <Suspense fallback={null}>
        {codexOpen && (
          <CodexDrawer
            open={codexOpen}
            unlockedIds={unlockedCodexIds}
            gameState={state}
            onAnswerQuiz={state.recordQuizAnswer}
            onUnlockCodex={state.unlockCodex}
            onJumpScene={state.enterScene}
            onClose={() => setCodexOpen(false)}
          />
        )}
        {passportOpen && (
          <PassportModal
            open={passportOpen}
            gameState={state}
            onClose={() => setPassportOpen(false)}
            onJumpScene={state.enterScene}
            onJumpLab={state.setActiveView}
          />
        )}
      </Suspense>

      {latestToast && visibleToastId === latestToast.id && (
        <div className="pointer-events-none fixed right-4 bottom-4 z-50 max-w-md">
          <div className={`px-4 py-3 text-xs font-bold shadow-2xl ${toastTone[latestToast.tone]}`}>
            {latestToast.text}
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
