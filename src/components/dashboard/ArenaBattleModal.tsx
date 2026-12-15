import React from 'react';
import { CheckCircle2, Eye, Scale, Sparkles, Swords, Trophy, X } from 'lucide-react';
import {
  ARENA_BATTLE_CASES,
  FLAW_TYPES,
  type FlawTypeId,
} from '@/engine/game/arenaBattle';
import { pixelSfx } from '@/engine/audio/pixelSfx';
import type { GameState } from '@/engine/game/types';

interface ArenaBattleModalProps {
  open: boolean;
  gameState: GameState;
  onClose: () => void;
  onSolveBattle: (caseId: string) => void;
}

export const ArenaBattleModal: React.FC<ArenaBattleModalProps> = ({
  open,
  gameState,
  onClose,
  onSolveBattle,
}) => {
  const solvedIds = gameState.solvedArenaIds ?? [];
  const [activeIdx, setActiveIdx] = React.useState(0);
  const [pickedWinner, setPickedWinner] = React.useState<'A' | 'B' | null>(null);
  const [pickedFlaw, setPickedFlaw] = React.useState<FlawTypeId | null>(null);
  const [feedback, setFeedback] = React.useState<{ ok: boolean; msg: string } | null>(null);

  const current = ARENA_BATTLE_CASES[activeIdx] ?? ARENA_BATTLE_CASES[0];
  const alreadySolved = solvedIds.includes(current.id);

  React.useEffect(() => {
    setPickedWinner(null);
    setPickedFlaw(null);
    setFeedback(null);
  }, [activeIdx, open]);

  if (!open) return null;

  const handleJudgeSubmit = () => {
    if (!pickedWinner || !pickedFlaw) return;
    const winOk = pickedWinner === current.winner;
    const flawOk = pickedFlaw === current.loserFlaw;
    if (winOk && flawOk) {
      setFeedback({
        ok: true,
        msg: '🎯 火眼金睛！你精准挑出了更靠谱的模型并看穿了落败方的典型 AI 漏洞！',
      });
      if (!alreadySolved) {
        onSolveBattle(current.id);
      } else {
        pixelSfx.heartUp();
      }
    } else {
      pixelSfx.error();
      setFeedback({
        ok: false,
        msg: !winOk
          ? '再仔细读一遍 A 和 B 的回答！有一个模型藏着严重的事实/安全硬伤哦！'
          : '更靠谱的模型你选对了！再看看另一个落败模型到底犯了下面哪一种典型 AI 毛病？',
      });
    }
  };

  const revealed = alreadySolved || feedback?.ok === true;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-3 backdrop-blur-xs">
      <div className="pixel-panel flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden">
        <div className="flex items-center justify-between border-b-2 border-slate-800 bg-[#121528] p-4">
          <div className="flex items-center gap-2.5">
            <Swords className="h-5 w-5 text-amber-400" />
            <div>
              <h2 className="text-base font-black text-white">
                ⚔️ 智算盲测竞技场（Blind Arena Judge · 练就火眼金睛）
              </h2>
              <p className="text-xs text-slate-400">
                化身 RLHF 人类评审：匿名对比 Model A 与 Model B，揪出隐藏幻觉/拍马屁/注入漏洞！已通关{' '}
                {solvedIds.length}/{ARENA_BATTLE_CASES.length} 场（每场奖奖金 + 算力积分 + 自研 Elo 加成）
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="pixel-btn p-1.5 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Case Selector Bar */}
        <div className="flex flex-wrap gap-1.5 border-b border-slate-800 bg-[#0b1020] px-4 py-2">
          {ARENA_BATTLE_CASES.map((c, idx) => {
            const done = solvedIds.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setActiveIdx(idx)}
                className={`px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                  idx === activeIdx
                    ? 'pixel-btn-amber'
                    : done
                    ? 'pixel-panel-emerald text-emerald-200'
                    : 'pixel-btn text-slate-300'
                }`}
              >
                #{idx + 1} {c.category} {done ? '✓' : ''}
              </button>
            );
          })}
        </div>

        <div className="space-y-4 overflow-y-auto p-4 text-xs">
          {/* Prompt Card */}
          <div className="pixel-panel-cyan p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-black text-white">{current.title}</span>
              <span className="font-mono text-xs font-bold text-amber-300">
                评委奖金：+¥{current.rewardCashRmb} · +{current.rewardCredits}⚡
              </span>
            </div>
            <div className="mt-2 rounded bg-black/40 p-2.5 font-mono text-xs whitespace-pre-line text-cyan-100">
              👤 用户提问：{current.userPrompt}
            </div>
          </div>

          {/* Model A vs Model B Side-by-Side */}
          <div className="grid gap-3 md:grid-cols-2">
            {(['A', 'B'] as const).map((side) => {
              const m = side === 'A' ? current.modelA : current.modelB;
              const selected = pickedWinner === side;
              const isWinnerRevealed = revealed && current.winner === side;
              return (
                <button
                  key={side}
                  type="button"
                  onClick={() => {
                    pixelSfx.door();
                    setPickedWinner(side);
                  }}
                  className={`flex flex-col justify-between p-3.5 text-left transition-all cursor-pointer ${
                    isWinnerRevealed
                      ? 'pixel-panel-emerald'
                      : selected
                      ? 'pixel-panel-amber ring-2 ring-amber-400'
                      : 'pixel-panel-dark hover:border-cyan-400'
                  }`}
                >
                  <div>
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="font-pixel bg-slate-900 px-2 py-0.5 text-[10px] font-black text-cyan-300">
                        {m.alias}
                      </span>
                      {revealed ? (
                        <span
                          className={`text-[10px] font-black ${
                            current.winner === side ? 'text-emerald-300' : 'text-rose-300'
                          }`}
                        >
                          {current.winner === side ? '🏆 胜出：' : '💥 翻车：'}
                          {m.revealTech}
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-400">
                          {selected ? '✓ 已选为更靠谱回答' : '点击投票给它'}
                        </span>
                      )}
                    </div>
                    <p className="leading-relaxed whitespace-pre-line text-slate-100">{m.response}</p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Step 2: Diagnose the Loser's AI Flaw */}
          <div className="pixel-panel-dark p-3.5">
            <div className="mb-2 flex items-center gap-1.5 font-black text-amber-300">
              <Eye className="h-4 w-4" />
              <span>第二步：指出另一个落败模型犯了哪种典型 AI 毛病？</span>
            </div>
            <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
              {FLAW_TYPES.map((flaw) => (
                <button
                  key={flaw.id}
                  type="button"
                  onClick={() => {
                    pixelSfx.door();
                    setPickedFlaw(flaw.id);
                  }}
                  className={`border p-2 text-left text-[11px] transition-colors cursor-pointer ${
                    pickedFlaw === flaw.id
                      ? 'border-amber-400 bg-amber-950/55 font-bold text-amber-100'
                      : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-cyan-400'
                  }`}
                >
                  {flaw.label}
                </button>
              ))}
            </div>
          </div>

          {/* Feedback & Reveal */}
          {feedback && (
            <div
              className={`p-3 ${
                feedback.ok ? 'pixel-panel-emerald text-emerald-100' : 'pixel-panel-crimson text-rose-100'
              }`}
            >
              <div className="font-black">{feedback.msg}</div>
              {revealed && (
                <div className="mt-1.5 flex items-start gap-1.5 text-[11px] leading-relaxed text-amber-100">
                  <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
                  <span>
                    <strong>底层揭秘：</strong>
                    {current.judgeExplanation}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Submit & Next Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-[11px] text-slate-400">
              <Scale className="h-3.5 w-3.5 text-cyan-400" />
              学会用肉眼挑出 AI 破绽，比死记 100 个咒语更有用！
            </span>
            <div className="flex gap-2">
              {!revealed ? (
                <button
                  type="button"
                  disabled={!pickedWinner || !pickedFlaw}
                  onClick={handleJudgeSubmit}
                  className="pixel-btn-emerald flex items-center gap-1.5 px-5 py-2 text-xs font-black disabled:opacity-45 cursor-pointer"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>提交裁决并揭晓真相</span>
                </button>
              ) : activeIdx < ARENA_BATTLE_CASES.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setActiveIdx((i) => i + 1)}
                  className="pixel-btn-amber flex items-center gap-1.5 px-5 py-2 text-xs font-black cursor-pointer"
                >
                  <Trophy className="h-4 w-4" />
                  <span>下一场盲测对决 ▸</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onClose}
                  className="pixel-btn-cyan px-4 py-2 text-xs font-black cursor-pointer"
                >
                  全部盲测已复盘完毕！返回世界
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
