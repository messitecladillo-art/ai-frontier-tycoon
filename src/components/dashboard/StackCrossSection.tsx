import React from 'react';
import { Bot, Brain, Cpu, Database, DollarSign, Layers } from 'lucide-react';
import { GPU_CLUSTERS } from '@/engine/ai/vramScaling';
import { previewWeeklyEconomics } from '@/engine/game/economyEngine';
import type { GameState, LabId } from '@/engine/game/types';

interface StackCrossSectionProps {
  gameState: GameState;
  onEnterLab: (lab: LabId) => void;
}

export const StackCrossSection: React.FC<StackCrossSectionProps> = ({ gameState, onEnterLab }) => {
  const { stack, completedLabs } = gameState;
  const preview = previewWeeklyEconomics(gameState);
  const activeGpu = GPU_CLUSTERS.find((g) => g.id === stack.activeGpuId);

  const layers: Array<{
    code: string;
    name: string;
    icon: React.ReactNode;
    status: 'good' | 'warn' | 'danger';
    metric: string;
    detail: string;
    targetLab: LabId;
    btnText: string;
  }> = [
    {
      code: 'L5',
      name: '商业盈利与单位经济层',
      icon: <DollarSign className="h-4 w-4 text-amber-400" />,
      status: preview.netProfitRmb >= 0 ? 'good' : 'danger',
      metric: `${preview.netProfitRmb >= 0 ? '+' : ''}¥${preview.netProfitRmb.toLocaleString()}/周`,
      detail: `营收 ¥${preview.revenueRmb.toLocaleString()} · 幻觉率 ${preview.effectiveHallucinationPct}%`,
      targetLab: 'lab0',
      btnText: '降本排错',
    },
    {
      code: 'L4',
      name: 'Agent 编排与 MCP 护栏层',
      icon: <Bot className="h-4 w-4 text-pink-400" />,
      status: completedLabs.lab5 ? 'good' : stack.passedAgentCases.length > 0 ? 'warn' : 'danger',
      metric: `${stack.passedAgentCases.length}/3 考题通过`,
      detail: `工具槽 ${stack.agentConfig.enabledTools.length}/4 · 护栏 ${
        stack.agentConfig.enableGuardrail ? '已启用' : '裸奔中'
      }`,
      targetLab: 'lab5',
      btnText: '编排 Agent',
    },
    {
      code: 'L3',
      name: '数据治理与 RAG 知识层',
      icon: <Database className="h-4 w-4 text-emerald-400" />,
      status:
        stack.poisonLeakCount === 0 && stack.cleanlinessScore >= 85
          ? 'good'
          : stack.poisonLeakCount > 0
          ? 'danger'
          : 'warn',
      metric: `干净度 ${stack.cleanlinessScore}分`,
      detail:
        stack.poisonLeakCount > 0
          ? `⚠️ 存在 ${stack.poisonLeakCount} 条 1元购毒化样本！`
          : `去重 ${stack.dedupScore}% · RAG ${stack.ragEnabled ? '激活' : '未激活'}`,
      targetLab: 'lab2',
      btnText: '清洗语料',
    },
    {
      code: 'L2',
      name: '模型训练、对齐与慢思考层',
      icon: <Brain className="h-4 w-4 text-violet-400" />,
      status: completedLabs.lab1 && completedLabs.lab4 ? 'good' : 'warn',
      metric: `BPE ${stack.bpeCharsPerToken} · Loss ${stack.miniModelLoss.toFixed(2)} · 对齐 ${stack.alignmentScore}分`,
      detail: `T=${stack.temperature.toFixed(2)} · 慢思考草稿 ${stack.thinkingBudgetTokens} Tok`,
      targetLab: completedLabs.lab1 ? 'lab4' : 'lab1',
      btnText: completedLabs.lab1 ? 'RLHF/GRPO' : '炼丹/BPE',
    },
    {
      code: 'L1',
      name: '硬件算力与推理部署层',
      icon: <Cpu className="h-4 w-4 text-cyan-400" />,
      status: stack.isOom ? 'danger' : stack.deployMode === 'local_gpu' ? 'good' : 'warn',
      metric:
        stack.deployMode === 'local_gpu'
          ? `${activeGpu?.name ?? '本地GPU'} (${stack.quantization})`
          : '云端 API 弹性计费',
      detail: stack.isOom
        ? '🔥 显存爆格 OOM！快去 Lab 3 做 INT4 量化'
        : stack.deployMode === 'local_gpu'
        ? `吞吐 ${stack.estimatedTps} tok/s · 数据不出内网`
        : `周消耗 ${preview.totalMillionTokens}M Tokens · 折扣 -${stack.apiDiscountPct}%`,
      targetLab: 'lab3',
      btnText: '算力机柜',
    },
  ];

  const statusBadge = {
    good: 'bg-emerald-400 shadow-[0_0_8px_#34d399]',
    warn: 'bg-amber-400 shadow-[0_0_8px_#fbbf24]',
    danger: 'bg-rose-500 shadow-[0_0_8px_#f43f5e] animate-pulse',
  };

  return (
    <div className="pixel-panel p-4">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-cyan-400" />
          <h3 className="text-sm font-black text-white">AI 五层全栈架构纵剖图</h3>
        </div>
        <span className="font-pixel text-[10px] text-slate-400">5-LAYER AI STACK</span>
      </div>

      <div className="space-y-2">
        {layers.map((layer) => (
          <div
            key={layer.code}
            className={`pixel-panel-dark flex items-center justify-between gap-3 p-2.5 transition-colors ${
              layer.status === 'danger' ? 'border-rose-500/70' : 'hover:border-cyan-500/50'
            }`}
          >
            <div className="flex min-w-0 items-start gap-2.5">
              <div className="mt-0.5 flex flex-col items-center gap-1">
                <span className="font-pixel bg-slate-900 px-1.5 py-0.5 text-[10px] text-slate-300">
                  {layer.code}
                </span>
                <span className={`h-2 w-2 ${statusBadge[layer.status]}`} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  {layer.icon}
                  <span className="truncate text-xs font-bold text-slate-100">{layer.name}</span>
                </div>
                <div className="font-mono mt-0.5 text-xs font-bold text-cyan-300">
                  {layer.metric}
                </div>
                <div className="mt-0.5 text-[11px] text-slate-400">{layer.detail}</div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onEnterLab(layer.targetLab)}
              className="pixel-btn shrink-0 px-2.5 py-1.5 text-[11px] font-bold text-cyan-200 cursor-pointer"
            >
              {layer.btnText}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
