import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Play,
  Workflow,
} from 'lucide-react';
import {
  exportWorkflowBlueprintMarkdown,
  simulateAiWorkflow,
  WORKFLOW_NODES,
  WORKFLOW_SCENARIOS,
  type WorkflowNodeId,
  type WorkflowScenarioId,
} from '@/engine/ai/workflowSim';
import { pixelSfx } from '@/engine/audio/pixelSfx';

export const WorkflowBuilderPanel: React.FC = () => {
  const [scenarioId, setScenarioId] = React.useState<WorkflowScenarioId>('ecommerce_refund');
  const [enabled, setEnabled] = React.useState<Record<WorkflowNodeId, boolean>>({
    pii_redact: false,
    rag_lookup: true,
    low_temp_llm: true,
    mcp_tool: false,
    human_gate: false,
  });
  const [animStep, setAnimStep] = React.useState<number>(99);
  const [copied, setCopied] = React.useState(false);

  const result = React.useMemo(
    () => simulateAiWorkflow(scenarioId, enabled),
    [scenarioId, enabled]
  );

  const runTraceAnimation = () => {
    pixelSfx.door();
    setAnimStep(0);
    const total = result.traceSteps.length;
    for (let i = 1; i <= total; i++) {
      window.setTimeout(() => {
        setAnimStep(i);
        if (i === total) {
          if (result.productionReady) pixelSfx.levelUp();
          else pixelSfx.error();
        } else {
          pixelSfx.voiceBlip(460 + i * 45);
        }
      }, i * 220);
    }
  };

  const applyRecommended = () => {
    const next: Record<WorkflowNodeId, boolean> = {
      pii_redact: false,
      rag_lookup: false,
      low_temp_llm: false,
      mcp_tool: false,
      human_gate: false,
    };
    result.scenario.requiredNodes.forEach((id) => {
      next[id] = true;
    });
    setEnabled(next);
    pixelSfx.coin();
  };

  return (
    <div className="space-y-3 text-xs">
      <div className="pixel-panel-cyan flex flex-wrap items-center justify-between gap-2 p-3">
        <div>
          <div className="flex items-center gap-1.5 text-sm font-black text-cyan-200">
            <Workflow className="h-4 w-4 text-cyan-300" />
            🧩 无代码 AI 工作流积木台（秒懂 Dify / Coze / n8n 真实自动化流水线）
          </div>
          <p className="mt-0.5 text-[11px] text-slate-300">
            企业里真正能 24 小时干活的 AI 从来不是单个聊天框，而是一串首尾相接的积木管道！挑一个场景、开关节点并点击模拟运行！
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={applyRecommended}
            className="pixel-btn-emerald px-2.5 py-1.5 text-[11px] font-black cursor-pointer"
          >
            ✨ 填入生产级推荐编排
          </button>
          <button
            type="button"
            onClick={runTraceAnimation}
            className="pixel-btn-amber flex items-center gap-1 px-3 py-1.5 text-[11px] font-black cursor-pointer"
          >
            <Play className="h-3.5 w-3.5" />
            <span>▶ 模拟跑通工作流</span>
          </button>
        </div>
      </div>

      {/* 4 Everyday Scenarios */}
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {WORKFLOW_SCENARIOS.map((sc) => {
          const active = sc.id === scenarioId;
          return (
            <button
              key={sc.id}
              type="button"
              onClick={() => {
                pixelSfx.voiceBlip(520);
                setScenarioId(sc.id);
                setAnimStep(99);
              }}
              className={`border-2 p-2.5 text-left transition cursor-pointer ${
                active
                  ? 'border-amber-300 bg-slate-900'
                  : 'border-slate-700 bg-slate-950/75 hover:border-cyan-400/50'
              }`}
            >
              <div className="font-black text-white">{sc.title}</div>
              <div className="mt-1 text-[10px] text-cyan-300">{sc.recommendedPlatform}</div>
            </button>
          );
        })}
      </div>

      {/* Visual Horizontal Node Pipeline Builder */}
      <div className="pixel-panel-dark space-y-2.5 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-black text-amber-300">
            🔧 点击开关编排 5 枚工业积木（带 ★ 为当前场景必选防坑节点）
          </span>
          <span className="font-mono text-[10px] text-slate-400">
            已启用 {result.enabledNodes.length}/5 个节点
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {WORKFLOW_NODES.map((node, idx) => {
            const on = enabled[node.id];
            const required = result.scenario.requiredNodes.includes(node.id);
            return (
              <React.Fragment key={node.id}>
                <button
                  type="button"
                  onClick={() => {
                    pixelSfx.voiceBlip(on ? 410 : 580);
                    setEnabled((prev) => ({ ...prev, [node.id]: !prev[node.id] }));
                    setAnimStep(99);
                  }}
                  className={`min-w-[148px] flex-1 border-2 p-2 text-left transition cursor-pointer ${
                    on
                      ? 'border-emerald-400 bg-emerald-950/45 text-emerald-100'
                      : required
                      ? 'border-rose-500/60 bg-rose-950/20 text-slate-300 hover:border-rose-400'
                      : 'border-slate-700 bg-slate-900/75 text-slate-400 hover:border-slate-500'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-black text-[11px]">{node.title}</span>
                    {required && <span className="text-[10px] text-amber-300">★</span>}
                  </div>
                  <div className="mt-0.5 flex items-center justify-between font-mono text-[9px] text-slate-400">
                    <span>{node.badge}</span>
                    <span>+{node.latencyMs}ms</span>
                  </div>
                </button>
                {idx < WORKFLOW_NODES.length - 1 && (
                  <ArrowRight className="hidden h-3.5 w-3.5 shrink-0 text-slate-600 lg:block" />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Live Metrics + Trace Output + Markdown Blueprint Copy */}
      <div className="grid gap-3 lg:grid-cols-12">
        <div className="pixel-panel-dark space-y-2 p-3 lg:col-span-4">
          <div className="text-xs font-black text-white">📊 流水线实时体检指标</div>
          <div className="grid grid-cols-2 gap-2 font-mono">
            <div className="border border-slate-800 bg-slate-950 p-2 text-center">
              <div className="text-[10px] text-slate-400">端到端延迟</div>
              <div className="text-sm font-black text-cyan-300">{result.totalLatencyMs} ms</div>
            </div>
            <div className="border border-slate-800 bg-slate-950 p-2 text-center">
              <div className="text-[10px] text-slate-400">千次运行成本</div>
              <div className="text-sm font-black text-amber-300">¥{result.costPer1000RunsRmb}</div>
            </div>
            <div className="border border-slate-800 bg-slate-950 p-2 text-center">
              <div className="text-[10px] text-slate-400">业务准确率</div>
              <div
                className={`text-sm font-black ${
                  result.accuracyPct >= 88 ? 'text-emerald-300' : 'text-rose-400'
                }`}
              >
                {result.accuracyPct}%
              </div>
            </div>
            <div className="border border-slate-800 bg-slate-950 p-2 text-center">
              <div className="text-[10px] text-slate-400">隐私安全分</div>
              <div
                className={`text-sm font-black ${
                  result.privacyScore >= 80 ? 'text-emerald-300' : 'text-amber-300'
                }`}
              >
                {result.privacyScore}/100
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(exportWorkflowBlueprintMarkdown(result));
              pixelSfx.coin();
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1600);
            }}
            className="pixel-btn-cyan flex w-full items-center justify-center gap-1.5 py-1.5 text-[11px] font-black cursor-pointer"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? '已复制 Dify/Coze 蓝图！' : '复制 Dify / Coze 落地方案蓝图'}</span>
          </button>
        </div>

        <div className="pixel-panel-dark space-y-1.5 p-3 lg:col-span-8">
          <div className="flex items-center justify-between">
            <span className="font-black text-cyan-300">🔍 数据包逐节点追踪回放 (Packet Trace)</span>
            <span
              className={`px-2 py-0.5 text-[10px] font-black ${
                result.productionReady
                  ? 'bg-emerald-950 text-emerald-300'
                  : 'bg-rose-950 text-rose-300'
              }`}
            >
              {result.productionReady ? '✓ 生产级就绪' : '⚠ 存在安全/准确漏洞'}
            </span>
          </div>
          <div className="space-y-1.5">
            {result.traceSteps.map((step, i) => {
              const visible = i <= animStep;
              return (
                <div
                  key={`${step.nodeTitle}-${i}`}
                  className={`flex items-start gap-2 border px-2.5 py-1.5 text-[11px] transition-opacity duration-200 ${
                    visible ? 'opacity-100' : 'opacity-25'
                  } ${
                    step.status === 'warn'
                      ? 'border-rose-500/50 bg-rose-950/25 text-rose-200'
                      : 'border-slate-800 bg-slate-950/85 text-slate-200'
                  }`}
                >
                  {step.status === 'warn' ? (
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" />
                  ) : (
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                  )}
                  <div>
                    <strong className="text-white">{step.nodeTitle}：</strong>
                    <span>{step.detail}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
