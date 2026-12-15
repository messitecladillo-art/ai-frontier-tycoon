import React from 'react';
import { Scale, Sparkles } from 'lucide-react';
import type { DilemmaChoice, MoralDilemmaEvent } from '@/engine/game/dilemmaEvents';

interface DilemmaModalProps {
  dilemma: MoralDilemmaEvent | null;
  onChoose: (dilemmaId: string, choiceId: string) => void;
}

export const DilemmaModal: React.FC<DilemmaModalProps> = ({ dilemma, onChoose }) => {
  const [resolvedChoice, setResolvedChoice] = React.useState<DilemmaChoice | null>(null);

  React.useEffect(() => {
    setResolvedChoice(null);
  }, [dilemma?.id]);

  if (!dilemma) return null;

  const toneBtn = {
    emerald: 'pixel-panel-emerald hover:border-white',
    amber: 'pixel-panel-amber hover:border-white',
    cyan: 'pixel-panel-cyan hover:border-white',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-4 backdrop-blur-xs">
      <div className="pixel-panel-amber w-full max-w-2xl bg-[#111528]/96 p-5 shadow-2xl">
        <div className="mb-3 flex items-center gap-2.5 border-b border-slate-800 pb-3">
          <span className="text-3xl">{dilemma.emoji}</span>
          <div>
            <div className="flex items-center gap-2">
              <Scale className="h-3.5 w-3.5 text-amber-400" />
              <span className="font-pixel bg-amber-400 px-1.5 py-0.5 text-[9px] font-black text-slate-950">
                {dilemma.tag}
              </span>
            </div>
            <h2 className="mt-1 text-base font-black text-white">{dilemma.title}</h2>
          </div>
        </div>

        <p className="pixel-panel-dark p-3.5 text-sm leading-relaxed text-amber-50">
          {dilemma.story}
        </p>

        {!resolvedChoice ? (
          <div className="mt-4 space-y-2.5">
            <div className="text-xs font-black text-cyan-300">你的抉择（将真实影响声望、资金与掌门人羁绊）：</div>
            {dilemma.choices.map((ch) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => setResolvedChoice(ch)}
                className={`w-full p-3.5 text-left transition-all cursor-pointer ${toneBtn[ch.tone]}`}
              >
                <div className="text-xs font-black text-white">▸ {ch.label}</div>
                <div className="mt-1 font-mono text-[11px] text-amber-200/90">{ch.sublabel}</div>
              </button>
            ))}
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            <div className="pixel-panel-emerald p-3.5 text-xs leading-relaxed text-emerald-50">
              <div className="mb-1 flex items-center gap-1.5 font-black text-emerald-300">
                <Sparkles className="h-4 w-4" />
                <span>抉择回响</span>
              </div>
              <p>{resolvedChoice.outcomeSummary}</p>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => onChoose(dilemma.id, resolvedChoice.id)}
                className="pixel-btn-amber px-5 py-2 text-xs font-black cursor-pointer"
              >
                铭记选择 · 继续前行 ▸
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
