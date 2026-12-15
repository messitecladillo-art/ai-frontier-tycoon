import React from 'react';
import { BookOpen, Microscope, X } from 'lucide-react';
import { AI_JARGON_DECODER } from '@/engine/game/weeklyTelemetry';
import type { GameState, LabId } from '@/engine/game/types';
import { StackCrossSection } from './StackCrossSection';

interface LabsCatalogModalProps {
  open: boolean;
  gameState: GameState;
  completedLabsCount: number;
  onClose: () => void;
  onEnterLab: (lab: LabId) => void;
}

const LAB_CARDS: Array<{ id: LabId; title: string; sub: string }> = [
  { id: 'lab0', title: 'Lab 0 · 推理黑盒', sub: 'Softmax 采样轮盘 / 双温剧场 / 记忆窗口' },
  { id: 'lab1', title: 'Lab 1 · CS336 A1', sub: 'BPE 分词与微 Transformer 反向传播' },
  { id: 'lab2', title: 'Lab 2 · CS336 A4', sub: '语料清洗、去重排毒与自定义 Mini-RAG' },
  { id: 'lab3', title: 'Lab 3 · CS336 A2/3', sub: '显存 INT4 量化 / MoE / 家用显卡 Ollama 速查' },
  { id: 'lab4', title: 'Lab 4 · CS336 A5', sub: 'RLHF 防拍马屁 & GRPO 慢思考显微镜' },
  { id: 'lab5', title: 'Lab 5 · Agent 沙盒', sub: 'ReAct + MCP + 红队对抗 + Python 代码导出' },
];

export const LabsCatalogModal: React.FC<LabsCatalogModalProps> = ({
  open,
  gameState,
  completedLabsCount,
  onClose,
  onEnterLab,
}) => {
  const [selectedTerm, setSelectedTerm] = React.useState(AI_JARGON_DECODER[0].term);

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const activeJargon =
    AI_JARGON_DECODER.find((j) => j.term === selectedTerm) ?? AI_JARGON_DECODER[0];

  const jumpLab = (lab: LabId) => {
    onClose();
    onEnterLab(lab);
  };

  return (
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
            onClick={onClose}
            className="pixel-btn p-1 text-slate-300 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid gap-3 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <StackCrossSection gameState={gameState} onEnterLab={jumpLab} />
          </div>
          <div className="grid grid-cols-2 gap-2 lg:col-span-7">
            {LAB_CARDS.map((item) => {
              const done = gameState.completedLabs[item.id];
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => jumpLab(item.id)}
                  className={`p-2.5 text-left cursor-pointer ${
                    done ? 'pixel-panel-emerald' : 'pixel-panel-dark hover:border-violet-400'
                  }`}
                >
                  <div className="font-pixel text-[10px] text-violet-300">{item.title}</div>
                  <div className="mt-0.5 text-[11px] font-bold text-white">{item.sub}</div>
                  <div
                    className={`mt-1 text-[10px] font-bold ${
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

        {/* 30-Second Plain-Chinese AI Jargon Decoder Bar */}
        <div className="pixel-panel-dark mt-3 space-y-2 border-cyan-500/35 p-3 text-xs">
          <div className="flex items-center gap-1.5 font-black text-cyan-300">
            <BookOpen className="h-4 w-4 text-cyan-400" />
            <span>🌱 零基础 30 秒 AI 黑话「人话速查卡」（点任意术语看大白话类比，直通对应实验台）</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {AI_JARGON_DECODER.map((item) => (
              <button
                key={item.term}
                type="button"
                onClick={() => setSelectedTerm(item.term)}
                className={`px-2 py-1 text-[11px] font-bold cursor-pointer ${
                  activeJargon.term === item.term ? 'pixel-btn-amber' : 'pixel-btn text-slate-300'
                }`}
              >
                {item.term}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border border-slate-800 bg-[#080d1c] p-3">
            <div className="min-w-0 flex-1 space-y-1">
              <div className="font-black text-white">
                {activeJargon.term} — <span className="text-amber-300">{activeJargon.plainCn}</span>
              </div>
              <div className="text-[11px] leading-relaxed text-slate-300">
                💡 生活类比：{activeJargon.analogy}
              </div>
            </div>
            <button
              type="button"
              onClick={() => jumpLab(activeJargon.labId)}
              className="pixel-btn-cyan shrink-0 px-3 py-1.5 text-xs font-black cursor-pointer"
            >
              去 {activeJargon.labId.toUpperCase()} 亲手玩懂它 →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
