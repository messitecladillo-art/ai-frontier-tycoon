import React from 'react';
import { Bot, Briefcase, CheckCircle2, Lock, TrendingUp, Workflow, X } from 'lucide-react';
import { previewWeeklyEconomics } from '@/engine/game/economyEngine';
import { CONTRACT_CATALOG, ROUTE_PROFILES } from '@/engine/game/scenarios';
import type { GameState, LabId } from '@/engine/game/types';

const WorkflowBuilderPanel = React.lazy(() =>
  import('./WorkflowBuilderPanel').then((m) => ({ default: m.WorkflowBuilderPanel }))
);
const LiveModelSandboxPanel = React.lazy(() =>
  import('./LiveModelSandboxPanel').then((m) => ({ default: m.LiveModelSandboxPanel }))
);

interface WorkstationModalProps {
  open: boolean;
  gameState: GameState;
  onClose: () => void;
  onToggleContract: (contractId: string) => void;
  onOpenCoolingGame: () => void;
  onJumpLab?: (lab: LabId) => void;
}

export const WorkstationModal: React.FC<WorkstationModalProps> = ({
  open,
  gameState,
  onClose,
  onToggleContract,
  onOpenCoolingGame,
  onJumpLab,
}) => {
  const [deskTab, setDeskTab] = React.useState<'contracts' | 'workflow' | 'sandbox'>('contracts');

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const profile = ROUTE_PROFILES[gameState.route];
  const preview = previewWeeklyEconomics(gameState);
  const availableContracts = CONTRACT_CATALOG.filter(
    (c) => (c.routeFilter === 'both' || c.routeFilter === gameState.route) && c.minWeek <= gameState.week + 2
  );

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs">
      <div className="pixel-panel max-h-[88vh] w-full max-w-6xl overflow-y-auto p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
          <div className="flex flex-wrap items-center gap-2">
            <Briefcase className="h-4 w-4 text-amber-400" />
            <h3 className="text-sm font-black text-white">
              {profile.title} · 电脑工作台
            </h3>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setDeskTab('contracts')}
                className={`px-2.5 py-1 text-[11px] font-black cursor-pointer ${
                  deskTab === 'contracts' ? 'pixel-btn-amber' : 'pixel-btn text-slate-300'
                }`}
              >
                💼 商业订单与收支
              </button>
              <button
                type="button"
                onClick={() => setDeskTab('workflow')}
                className={`flex items-center gap-1 px-2.5 py-1 text-[11px] font-black cursor-pointer ${
                  deskTab === 'workflow' ? 'pixel-btn-emerald' : 'pixel-btn text-slate-300'
                }`}
              >
                <Workflow className="h-3.5 w-3.5" />
                <span>🧩 无代码 AI 工作流积木台</span>
              </button>
              <button
                type="button"
                onClick={() => setDeskTab('sandbox')}
                className={`flex items-center gap-1 px-2.5 py-1 text-[11px] font-black cursor-pointer ${
                  deskTab === 'sandbox' ? 'pixel-btn-cyan' : 'pixel-btn text-slate-300'
                }`}
              >
                <Bot className="h-3.5 w-3.5" />
                <span>🧪 实时测一测我的 AI</span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenCoolingGame();
              }}
              className="pixel-btn-cyan px-2.5 py-1 text-[11px] font-black cursor-pointer"
            >
              ❄️ GPU 散热微操挑战 (+¥1,200)
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="pixel-btn p-1 text-slate-300 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {deskTab === 'sandbox' ? (
          <React.Suspense
            fallback={<div className="p-8 text-center text-xs text-cyan-300">正在唤醒实时 AI 实测沙盒...</div>}
          >
            <LiveModelSandboxPanel
              gameState={gameState}
              onJumpLab={
                onJumpLab
                  ? (lab) => {
                      onClose();
                      onJumpLab(lab);
                    }
                  : undefined
              }
            />
          </React.Suspense>
        ) : deskTab === 'workflow' ? (
          <React.Suspense
            fallback={<div className="p-8 text-center text-xs text-cyan-300">正在加载无代码 AI 工作流积木台...</div>}
          >
            <WorkflowBuilderPanel />
          </React.Suspense>
        ) : (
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
                <span>+ 行业/并网/区域/分红红利</span>
                <span>+¥{preview.eventBonusRmb.toLocaleString()}</span>
              </div>
            )}
            <div className="flex justify-between text-cyan-300">
              <span>
                - {gameState.stack.deployMode === 'local_gpu' ? '本地显卡电费' : `云 API (${preview.activeProviderName})`}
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
              const isActive = gameState.activeContractIds.includes(contract.id);
              const lockedApp =
                !!contract.requiresAppTaskId &&
                !gameState.completedAppTaskIds.includes(contract.requiresAppTaskId);
              const lockedClean = contract.requiresCleanData && !gameState.completedLabs.lab2;
              const lockedPrivate =
                contract.requiresPrivateDeploy &&
                (gameState.stack.deployMode !== 'local_gpu' || gameState.stack.isOom);
              const lockedAgent = contract.requiresAgentPassed && !gameState.completedLabs.lab5;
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
                    onClick={() => onToggleContract(contract.id)}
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
        )}
      </div>
    </div>
  );
};
