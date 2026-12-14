import React from 'react';
import { useGameStore } from '@/store/gameStore';
import { CodexDrawer } from '@/components/dashboard/CodexDrawer';
import { MainConsole } from '@/components/dashboard/MainConsole';
import { RouteSelectScreen } from '@/components/dashboard/RouteSelectScreen';
import { Lab0Inference } from '@/components/labs/Lab0Inference';
import { Lab1Basics } from '@/components/labs/Lab1Basics';
import { Lab2DataPipeline } from '@/components/labs/Lab2DataPipeline';
import { Lab3VramDeploy } from '@/components/labs/Lab3VramDeploy';
import { Lab5AgentSandbox } from '@/components/labs/Lab5AgentSandbox';

export const App: React.FC = () => {
  const { started, activeView, startRoute, unlockedCodexIds, latestToast } = useGameStore();
  const [codexOpen, setCodexOpen] = React.useState(false);
  const [visibleToastId, setVisibleToastId] = React.useState<number | null>(null);

  React.useEffect(() => {
    if (!latestToast) return;
    setVisibleToastId(latestToast.id);
    const t = window.setTimeout(() => {
      setVisibleToastId((curr) => (curr === latestToast.id ? null : curr));
    }, 4200);
    return () => window.clearTimeout(t);
  }, [latestToast]);

  if (!started) {
    return <RouteSelectScreen onStart={startRoute} />;
  }

  const toastTone = {
    cyan: 'pixel-panel-cyan text-cyan-100',
    amber: 'pixel-panel-amber text-amber-100',
    emerald: 'pixel-panel-emerald text-emerald-100',
    rose: 'pixel-panel-crimson text-rose-100',
  };

  return (
    <div className="bg-pixel-grid min-h-screen pb-10">
      {activeView === 'world' && <MainConsole onOpenCodex={() => setCodexOpen(true)} />}
      {activeView === 'lab0' && <Lab0Inference />}
      {activeView === 'lab1' && <Lab1Basics />}
      {activeView === 'lab2' && <Lab2DataPipeline />}
      {activeView === 'lab3' && <Lab3VramDeploy />}
      {activeView === 'lab5' && <Lab5AgentSandbox />}

      <CodexDrawer
        open={codexOpen}
        unlockedIds={unlockedCodexIds}
        onClose={() => setCodexOpen(false)}
      />

      {/* Crisp Pixel Toast Notification */}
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
