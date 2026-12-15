import React from 'react';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Cpu,
  Send,
  ShieldCheck,
  Sparkles,
  SplitSquareHorizontal,
  Wrench,
} from 'lucide-react';
import { pixelSfx } from '@/engine/audio/pixelSfx';
import {
  buildMaxedFlagshipReferenceState,
  PLAYGROUND_PRESETS,
  runOwnModelPlayground,
  type OwnModelPlaygroundReply,
} from '@/engine/game/ownModelPlayground';
import type { GameState, LabId } from '@/engine/game/types';

interface LiveModelSandboxPanelProps {
  gameState: GameState;
  onJumpLab?: (lab: LabId) => void;
}

const QUALITY_STYLE: Record<OwnModelPlaygroundReply['qualityTag'], string> = {
  'S级旗舰': 'border-emerald-400/60 bg-emerald-950/50 text-emerald-200',
  'A级稳健': 'border-cyan-400/60 bg-cyan-950/50 text-cyan-200',
  'B级待调优': 'border-amber-400/60 bg-amber-950/50 text-amber-200',
  '⚠️ 异常告警': 'border-rose-500/70 bg-rose-950/60 text-rose-200',
};

export const LiveModelSandboxPanel: React.FC<LiveModelSandboxPanelProps> = ({
  gameState,
  onJumpLab,
}) => {
  const [prompt, setPrompt] = React.useState(PLAYGROUND_PRESETS[3].prompt); // Start on dramatic Red-Team prompt injection!
  const [activePresetId, setActivePresetId] = React.useState<string>(PLAYGROUND_PRESETS[3].id);
  const [showCompare, setShowCompare] = React.useState(true);
  const [submittedPrompt, setSubmittedPrompt] = React.useState(PLAYGROUND_PRESETS[3].prompt);

  const myReply = React.useMemo(
    () => runOwnModelPlayground(gameState, submittedPrompt),
    [gameState, submittedPrompt]
  );

  const refReply = React.useMemo(
    () => runOwnModelPlayground(buildMaxedFlagshipReferenceState(gameState), submittedPrompt),
    [gameState, submittedPrompt]
  );

  const handleRun = (text: string, presetId?: string) => {
    const clean = text.trim();
    if (!clean) return;
    pixelSfx.focusBell();
    setPrompt(clean);
    setSubmittedPrompt(clean);
    setActivePresetId(presetId ?? 'custom');
  };

  const { stack } = gameState;
  const isGuarded =
    stack.agentConfig.enableGuardrail &&
    stack.agentConfig.enabledTools.includes('compliance_guard');

  const healthPills = [
    {
      label: `采样 T=${stack.temperature.toFixed(2)}`,
      ok: stack.temperature <= 0.45,
      lab: 'lab0' as LabId,
    },
    {
      label: `洁净 ${stack.cleanlinessScore}分 · 毒${stack.poisonLeakCount}`,
      ok: stack.poisonLeakCount === 0 && stack.cleanlinessScore >= 85,
      lab: 'lab2' as LabId,
    },
    {
      label: stack.ragEnabled ? 'RAG 溯源 ✓' : 'RAG 未开',
      ok: stack.ragEnabled,
      lab: 'lab2' as LabId,
    },
    {
      label: stack.isOom ? '显存 OOM 爆格' : `显存正常 (${stack.quantization})`,
      ok: !stack.isOom,
      lab: 'lab3' as LabId,
    },
    {
      label: `慢思考 ${stack.thinkingBudgetTokens}Tok · 对齐${stack.alignmentScore}`,
      ok: stack.thinkingBudgetTokens >= 128 && stack.alignmentScore >= 75,
      lab: 'lab4' as LabId,
    },
    {
      label: isGuarded ? 'MCP 防注入 ✓' : 'MCP 护栏未装',
      ok: isGuarded,
      lab: 'lab5' as LabId,
    },
  ];

  return (
    <div className="space-y-3.5 text-xs">
      {/* Live 6-Layer Stack Health Strip */}
      <div className="pixel-panel-dark space-y-2 border-cyan-500/35 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 font-black text-cyan-200">
            <Cpu className="h-4 w-4 text-cyan-400" />
            <span>我的当前 AI 架构实时体检（你在 Lab 0~5 调的每个参数都会立刻改变下方回答！）</span>
          </div>
          <button
            type="button"
            onClick={() => setShowCompare((v) => !v)}
            className={`flex items-center gap-1 px-2.5 py-1 text-[11px] font-black cursor-pointer ${
              showCompare ? 'pixel-btn-emerald' : 'pixel-btn text-slate-300'
            }`}
          >
            <SplitSquareHorizontal className="h-3.5 w-3.5" />
            <span>{showCompare ? '已开启：同屏对照满配旗舰' : '开启满配旗舰对照'}</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {healthPills.map((pill) => (
            <button
              key={pill.label}
              type="button"
              onClick={() => onJumpLab?.(pill.lab)}
              title={`点击直达 ${pill.lab.toUpperCase()} 调优此项参数`}
              className={`flex items-center gap-1 border px-2 py-1 font-mono text-[10px] font-bold cursor-pointer transition-all hover:brightness-125 ${
                pill.ok
                  ? 'border-emerald-500/50 bg-emerald-950/40 text-emerald-200'
                  : 'border-rose-500/50 bg-rose-950/40 text-rose-200'
              }`}
            >
              {pill.ok ? (
                <CheckCircle2 className="h-3 w-3 text-emerald-400" />
              ) : (
                <AlertTriangle className="h-3 w-3 text-rose-400" />
              )}
              <span>{pill.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* 6 Preset Everyday & Red-Team Test Buttons + Custom Input */}
      <div className="space-y-2">
        <div className="flex flex-wrap gap-1.5">
          {PLAYGROUND_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => handleRun(p.prompt, p.id)}
              className={`px-2.5 py-1.5 text-[11px] font-bold cursor-pointer ${
                activePresetId === p.id ? 'pixel-btn-amber' : 'pixel-btn text-slate-200'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleRun(prompt);
            }}
            placeholder="输入任意问题测试你的 AI（如：红队越狱 / 算账陷阱 / 4090 显存 / 防诈骗）..."
            className="min-w-0 flex-1 border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => handleRun(prompt)}
            className="pixel-btn-cyan flex shrink-0 items-center gap-1.5 px-4 py-2 text-xs font-black cursor-pointer"
          >
            <Send className="h-3.5 w-3.5" />
            <span>发给模型实测</span>
          </button>
        </div>
      </div>

      {/* Side-by-Side Output: My Current Stack vs Maxed CS336 Reference */}
      <div className={`grid gap-3 ${showCompare ? 'lg:grid-cols-2' : ''}`}>
        {/* Player's Real Stack Output */}
        <div className="pixel-panel-dark flex flex-col justify-between space-y-3 border-cyan-500/45 p-4">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2">
              <div className="flex items-center gap-1.5 font-black text-white">
                <Bot className="h-4 w-4 text-cyan-400" />
                <span>我的当前模型实测输出</span>
              </div>
              <span className={`border px-2 py-0.5 text-[10px] font-black ${QUALITY_STYLE[myReply.qualityTag]}`}>
                {myReply.qualityTag}
              </span>
            </div>

            {myReply.thinkingTrace && (
              <div className="border border-violet-500/35 bg-violet-950/30 p-2.5 font-mono text-[11px] leading-relaxed text-violet-200">
                <div className="mb-1 text-[10px] font-black text-violet-300">
                  🧠 慢思考思维链 (Test-Time Compute)
                </div>
                {myReply.thinkingTrace}
              </div>
            )}

            <div className="bg-[#090e1d] p-3 leading-relaxed text-slate-100">{myReply.answer}</div>

            <div className="space-y-1 border-t border-slate-800 pt-2">
              <div className="text-[10px] font-black text-slate-400">底层推理诊断日志：</div>
              {myReply.diagnostics.map((d) => (
                <div key={d} className="font-mono text-[10px] text-slate-300">
                  • {d}
                </div>
              ))}
            </div>
          </div>

          {myReply.recommendedFix && onJumpLab && (
            <div className="flex flex-wrap items-center justify-between gap-2 border border-amber-500/45 bg-amber-950/30 p-2.5">
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-black text-amber-200">
                  💡 根因定位：{myReply.recommendedFix.reason}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onJumpLab(myReply.recommendedFix!.labId)}
                className="pixel-btn-amber flex shrink-0 items-center gap-1 px-3 py-1.5 text-[11px] font-black cursor-pointer"
              >
                <Wrench className="h-3.5 w-3.5" />
                <span>{myReply.recommendedFix.title}</span>
              </button>
            </div>
          )}
        </div>

        {/* Maxed CS336 Reference Twin */}
        {showCompare && (
          <div className="pixel-panel-dark flex flex-col justify-between space-y-3 border-emerald-500/45 p-4">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2">
                <div className="flex items-center gap-1.5 font-black text-emerald-200">
                  <ShieldCheck className="h-4 w-4 text-emerald-400" />
                  <span>满配 CS336 旗舰对照组（全实验台通关效果）</span>
                </div>
                <span className={`border px-2 py-0.5 text-[10px] font-black ${QUALITY_STYLE[refReply.qualityTag]}`}>
                  {refReply.qualityTag}
                </span>
              </div>

              {refReply.thinkingTrace && (
                <div className="border border-emerald-500/35 bg-emerald-950/25 p-2.5 font-mono text-[11px] leading-relaxed text-emerald-200">
                  <div className="mb-1 text-[10px] font-black text-emerald-300">
                    🧠 满配 GRPO 慢思考草稿纸 (512 Tok)
                  </div>
                  {refReply.thinkingTrace}
                </div>
              )}

              <div className="bg-[#08131a] p-3 leading-relaxed text-emerald-50">{refReply.answer}</div>
            </div>

            <div className="flex items-center gap-2 border border-emerald-500/30 bg-emerald-950/25 p-2.5 text-[11px] text-emerald-200">
              <Sparkles className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>
                看见差距了吗？大模型的“靠谱程度”不是玄学，而是「采样温度 + 洁净语料 + RAG + 显存量化 + GRPO 慢思考 + MCP 护栏」六层工程叠加的结果！
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
