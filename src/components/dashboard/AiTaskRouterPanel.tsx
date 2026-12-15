import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Shield,
  Sparkles,
  Target,
  Trophy,
} from 'lucide-react';
import { pixelSfx } from '@/engine/audio/pixelSfx';
import {
  evaluateTaskRouterChoice,
  loadSolvedRouterIds,
  markRouterScenarioSolved,
  ROUTER_GUARDRAIL_OPTIONS,
  ROUTER_MODEL_OPTIONS,
  TASK_ROUTER_SCENARIOS,
  type RouterEvaluationResult,
  type RouterGuardrailChoice,
  type RouterModelChoice,
} from '@/engine/game/aiTaskRouterGame';

interface AiTaskRouterPanelProps {
  onScenarioSolved?: (scenarioId: string) => void;
}

export const AiTaskRouterPanel: React.FC<AiTaskRouterPanelProps> = ({ onScenarioSolved }) => {
  const [selectedId, setSelectedId] = React.useState(TASK_ROUTER_SCENARIOS[0].id);
  const [modelPick, setModelPick] = React.useState<RouterModelChoice>('china_moe_value');
  const [guardPick, setGuardPick] = React.useState<RouterGuardrailChoice>('low_temp_strict');
  const [result, setResult] = React.useState<RouterEvaluationResult | null>(null);
  const [solvedIds, setSolvedIds] = React.useState<string[]>(() => loadSolvedRouterIds());
  const resultRef = React.useRef<HTMLDivElement | null>(null);

  const scenario =
    TASK_ROUTER_SCENARIOS.find((s) => s.id === selectedId) ?? TASK_ROUTER_SCENARIOS[0];

  const handleSelectScenario = (id: string) => {
    setSelectedId(id);
    setResult(null);
  };

  const handleEvaluate = () => {
    const ev = evaluateTaskRouterChoice(scenario, modelPick, guardPick);
    setResult(ev);
    if (ev.grade === 'S' || ev.passed) {
      pixelSfx.levelUp();
      if (!solvedIds.includes(scenario.id)) {
        const next = markRouterScenarioSolved(scenario.id);
        setSolvedIds(next);
        onScenarioSolved?.(scenario.id);
      }
    } else {
      pixelSfx.error();
    }
    window.setTimeout(() => {
      resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 40);
  };

  return (
    <div className="flex-1 space-y-3 overflow-y-auto p-4 text-xs">
      {/* Compact Header Banner */}
      <div className="pixel-panel-cyan flex flex-wrap items-center justify-between gap-2 p-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-sm font-black text-white">
            <Target className="h-4 w-4 shrink-0 text-cyan-300" />
            <span>真实生活 · AI 场景实战派单模拟器</span>
          </div>
          <p className="mt-0.5 text-[11px] text-slate-300">
            8 道高频真实需求：选对「模型底座 + 工程防线」，避开数据泄密与 OOM 大坑！
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5 bg-slate-950/75 px-2.5 py-1 font-mono text-xs font-black text-amber-300">
          <Trophy className="h-3.5 w-3.5 text-amber-400" />
          <span>
            {solvedIds.length}/{TASK_ROUTER_SCENARIOS.length} 通关
          </span>
        </div>
      </div>

      {/* Horizontal 2-Column Scenario Selector Pills (fits drawer width cleanly!) */}
      <div className="grid grid-cols-2 gap-1.5">
        {TASK_ROUTER_SCENARIOS.map((sc, idx) => {
          const active = sc.id === scenario.id;
          const done = solvedIds.includes(sc.id);
          return (
            <button
              key={sc.id}
              type="button"
              onClick={() => handleSelectScenario(sc.id)}
              className={`flex items-center justify-between gap-1.5 border px-2.5 py-1.5 text-left text-[11px] transition-all cursor-pointer ${
                active
                  ? 'border-amber-400 bg-amber-950/45 font-black text-white'
                  : done
                  ? 'border-emerald-500/45 bg-emerald-950/20 text-emerald-100 hover:border-emerald-400'
                  : 'border-slate-800 bg-[#090e1e] text-slate-300 hover:border-cyan-400/60'
              }`}
            >
              <span className="truncate">
                {idx + 1}. {sc.title}
              </span>
              {done && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />}
            </button>
          );
        })}
      </div>

      {/* Scenario Brief */}
      <div className="pixel-panel-dark space-y-1.5 border-amber-500/40 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-black text-white">{scenario.title}</h3>
          <span className="bg-amber-950/70 px-2 py-0.5 text-[10px] font-bold text-amber-300">
            委托人：{scenario.userRole}
          </span>
        </div>
        <p className="leading-relaxed text-slate-200">{scenario.brief}</p>
        <div className="border-l-2 border-cyan-400 bg-cyan-950/25 px-2.5 py-1 text-[11px] font-bold text-cyan-200">
          📌 现实约束：{scenario.budgetHint}
        </div>
      </div>

      {/* Evaluation Result (placed right above submit or below pickers — rendered cleanly!) */}
      <div className="grid gap-2.5 sm:grid-cols-2">
        <div className="pixel-panel-dark space-y-1.5 p-2.5">
          <div className="flex items-center gap-1.5 text-[11px] font-black text-cyan-300">
            <Cpu className="h-3.5 w-3.5" />
            <span>第 1 步：挑选模型底座</span>
          </div>
          <div className="space-y-1">
            {ROUTER_MODEL_OPTIONS.map((opt) => {
              const picked = modelPick === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setModelPick(opt.id);
                    setResult(null);
                  }}
                  className={`flex w-full items-center justify-between gap-1.5 border px-2 py-1.5 text-left text-[11px] cursor-pointer ${
                    picked
                      ? 'border-cyan-400 bg-cyan-950/45 text-white'
                      : 'border-slate-800 bg-[#080c1a] text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-bold leading-snug">{opt.label}</div>
                    <div className="font-mono text-[9px] text-slate-400">{opt.costHint}</div>
                  </div>
                  <span className="shrink-0 bg-slate-900 px-1.5 py-0.5 text-[9px] text-cyan-300">
                    {opt.shortTag}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="pixel-panel-dark space-y-1.5 p-2.5">
          <div className="flex items-center gap-1.5 text-[11px] font-black text-emerald-300">
            <Shield className="h-3.5 w-3.5" />
            <span>第 2 步：加装工程防线</span>
          </div>
          <div className="space-y-1">
            {ROUTER_GUARDRAIL_OPTIONS.map((opt) => {
              const picked = guardPick === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setGuardPick(opt.id);
                    setResult(null);
                  }}
                  className={`flex w-full items-center justify-between gap-1.5 border px-2 py-1.5 text-left text-[11px] cursor-pointer ${
                    picked
                      ? 'border-emerald-400 bg-emerald-950/45 text-white'
                      : 'border-slate-800 bg-[#080c1a] text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-bold leading-snug">{opt.label}</div>
                    <div className="font-mono text-[9px] text-slate-400">{opt.costHint}</div>
                  </div>
                  <span className="shrink-0 bg-slate-900 px-1.5 py-0.5 text-[9px] text-emerald-300">
                    {opt.shortTag}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Submit Action */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] text-slate-400">
          通关自动点亮关联 AI 百科词条，学完就能直接用到现实生活！
        </span>
        <button
          type="button"
          onClick={handleEvaluate}
          className="pixel-btn-amber flex shrink-0 items-center gap-1.5 px-4 py-1.5 text-xs font-black cursor-pointer"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>提交架构方案 · 实测评分</span>
        </button>
      </div>

      {/* Evaluation Scorecard */}
      {result && (
        <div
          ref={resultRef}
          className={`space-y-2.5 border-2 p-3.5 ${
            result.grade === 'S'
              ? 'border-emerald-400 bg-emerald-950/35'
              : result.passed
              ? 'border-cyan-400 bg-cyan-950/30'
              : 'border-rose-500 bg-rose-950/35'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-black text-white">
              {result.passed ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              ) : (
                <AlertTriangle className="h-4 w-4 text-rose-400" />
              )}
              <span>{result.headline}</span>
            </div>
            <span className="font-mono text-sm font-black text-amber-300">
              {result.grade} 级 · {result.score} 分
            </span>
          </div>

          <div className="grid grid-cols-4 gap-1.5">
            {[
              { label: '准确率', val: result.metrics.accuracy, cls: 'bg-cyan-400' },
              { label: '隐私安全', val: result.metrics.privacy, cls: 'bg-emerald-400' },
              { label: '成本效率', val: result.metrics.costEfficiency, cls: 'bg-amber-400' },
              { label: '响应速度', val: result.metrics.speed, cls: 'bg-violet-400' },
            ].map((m) => (
              <div key={m.label} className="bg-black/40 p-1.5">
                <div className="flex justify-between text-[10px]">
                  <span className="text-slate-300">{m.label}</span>
                  <span className="font-mono font-black text-white">{m.val}</span>
                </div>
                <div className="mt-1 h-1.5 bg-slate-900">
                  <div className={`h-full ${m.cls}`} style={{ width: `${m.val}%` }} />
                </div>
              </div>
            ))}
          </div>

          <p className="leading-relaxed text-slate-100">{result.detail}</p>
          <div className="border-t border-white/15 pt-1.5 text-[11px] text-amber-200">
            💡 现实落地锦囊：{scenario.realLifeTip}
          </div>
        </div>
      )}
    </div>
  );
};
