import React from 'react';
import { CheckCircle2, Eye, Flame, Play, Scale, Sparkles, Swords, Timer, Trophy, X, Zap } from 'lucide-react';
import {
  ARENA_BATTLE_CASES,
  computeSprintAnswerScore,
  drawLightningSprintQuestions,
  FLAW_TYPES,
  type FlawTypeId,
} from '@/engine/game/arenaBattle';
import type { AiQuizQuestion } from '@/engine/game/aiLiteracyQuiz';
import { pixelSfx } from '@/engine/audio/pixelSfx';
import type { GameState } from '@/engine/game/types';

const SPRINT_BEST_KEY = 'ai-frontier-sprint-best-v1';

function readSprintBest(): number {
  try {
    return Number(window.localStorage.getItem(SPRINT_BEST_KEY) || 0) || 0;
  } catch {
    return 0;
  }
}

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
  const [arenaTab, setArenaTab] = React.useState<'blind' | 'sprint'>('blind');
  const [activeIdx, setActiveIdx] = React.useState(0);
  const [pickedWinner, setPickedWinner] = React.useState<'A' | 'B' | null>(null);
  const [pickedFlaw, setPickedFlaw] = React.useState<FlawTypeId | null>(null);
  const [feedback, setFeedback] = React.useState<{ ok: boolean; msg: string } | null>(null);

  // 60-Second AI Lightning Quiz Sprint State
  const [sprintPhase, setSprintPhase] = React.useState<'ready' | 'playing' | 'done'>('ready');
  const [sprintQs, setSprintQs] = React.useState<AiQuizQuestion[]>([]);
  const [sprintIdx, setSprintIdx] = React.useState(0);
  const [sprintTime, setSprintTime] = React.useState(60);
  const [sprintScore, setSprintScore] = React.useState(0);
  const [sprintCombo, setSprintCombo] = React.useState(0);
  const [sprintCorrect, setSprintCorrect] = React.useState(0);
  const [sprintBest, setSprintBest] = React.useState<number>(() => readSprintBest());

  const startSprint = () => {
    setSprintQs(drawLightningSprintQuestions(5));
    setSprintIdx(0);
    setSprintTime(60);
    setSprintScore(0);
    setSprintCombo(0);
    setSprintCorrect(0);
    setSprintPhase('playing');
    pixelSfx.levelUp();
  };

  React.useEffect(() => {
    if (!open || arenaTab !== 'sprint' || sprintPhase !== 'playing') return;
    const t = window.setInterval(() => {
      setSprintTime((prev) => {
        if (prev <= 1) {
          setSprintPhase('done');
          pixelSfx.focusBell();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [open, arenaTab, sprintPhase]);

  const handleSprintPick = (optIdx: number) => {
    if (sprintPhase !== 'playing') return;
    const q = sprintQs[sprintIdx];
    if (!q) return;
    let nextScore = sprintScore;
    if (optIdx === q.correctIndex) {
      const nextCombo = sprintCombo + 1;
      const gained = computeSprintAnswerScore(nextCombo, sprintTime);
      nextScore = sprintScore + gained;
      setSprintScore(nextScore);
      setSprintCombo(nextCombo);
      setSprintCorrect((c) => c + 1);
      pixelSfx.coin();
    } else {
      setSprintCombo(0);
      pixelSfx.error();
    }
    if (sprintIdx + 1 >= sprintQs.length) {
      setSprintPhase('done');
      pixelSfx.festivalFanfare();
      if (nextScore > sprintBest) {
        setSprintBest(nextScore);
        try {
          window.localStorage.setItem(SPRINT_BEST_KEY, String(nextScore));
        } catch {
          // ignore
        }
      }
    } else {
      setSprintIdx((i) => i + 1);
    }
  };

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

        {/* Mode Switcher + Case Selector Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-[#0b1020] px-4 py-2">
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setArenaTab('blind')}
              className={`px-3 py-1 text-xs font-black cursor-pointer ${
                arenaTab === 'blind' ? 'pixel-btn-amber' : 'pixel-btn text-slate-300'
              }`}
            >
              ⚔️ 盲测评审 ({solvedIds.length}/{ARENA_BATTLE_CASES.length})
            </button>
            <button
              type="button"
              onClick={() => setArenaTab('sprint')}
              className={`flex items-center gap-1 px-3 py-1 text-xs font-black cursor-pointer ${
                arenaTab === 'sprint' ? 'pixel-btn-cyan' : 'pixel-btn text-slate-300'
              }`}
            >
              <Zap className="h-3.5 w-3.5" />
              <span>⚡ 60 秒 AI 极速闪电赛</span>
            </button>
          </div>

          {arenaTab === 'blind' && (
            <div className="flex flex-wrap gap-1.5">
              {ARENA_BATTLE_CASES.map((c, idx) => {
                const done = solvedIds.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setActiveIdx(idx)}
                    className={`px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                      idx === activeIdx
                        ? 'pixel-btn-cyan'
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
          )}
        </div>

        {arenaTab === 'sprint' ? (
          <div className="space-y-4 overflow-y-auto p-5 text-xs">
            <div className="grid grid-cols-4 gap-2 font-mono text-center">
              <div className="pixel-panel-dark p-2.5">
                <div className="text-[10px] text-slate-400">倒计时</div>
                <div className={`flex items-center justify-center gap-1 text-lg font-black ${sprintTime <= 12 ? 'text-rose-400' : 'text-cyan-300'}`}>
                  <Timer className="h-4 w-4" />
                  {sprintTime}s
                </div>
              </div>
              <div className="pixel-panel-dark p-2.5">
                <div className="text-[10px] text-slate-400">当前得分</div>
                <div className="text-lg font-black text-amber-300">{sprintScore}</div>
              </div>
              <div className="pixel-panel-dark p-2.5">
                <div className="text-[10px] text-slate-400">连击倍率</div>
                <div className="flex items-center justify-center gap-1 text-lg font-black text-emerald-300">
                  <Flame className="h-4 w-4 text-amber-400" />×{Math.min(3, Math.max(1, sprintCombo))}
                </div>
              </div>
              <div className="pixel-panel-dark p-2.5">
                <div className="text-[10px] text-slate-400">历史最高分</div>
                <div className="text-lg font-black text-violet-300">{sprintBest}</div>
              </div>
            </div>

            {sprintPhase === 'ready' && (
              <div className="pixel-panel-cyan space-y-3 p-6 text-center">
                <div className="text-lg font-black text-white">⚡ 60 秒 AI 防坑与原理极速闪电赛</div>
                <p className="mx-auto max-w-lg text-xs leading-relaxed text-cyan-100">
                  从 20 道真实 AI 科普与防诈题库随机抽取 5 题，越快答对、连击越高分越炸裂（最高 ×3 倍率）！非常适合课堂抢答或跟朋友比拼谁是真 AI 达人！
                </p>
                <button
                  type="button"
                  onClick={startSprint}
                  className="pixel-btn-amber mx-auto flex items-center gap-1.5 px-6 py-2.5 text-sm font-black cursor-pointer"
                >
                  <Play className="h-4 w-4" /> 立刻开赛！
                </button>
              </div>
            )}

            {sprintPhase === 'playing' && sprintQs[sprintIdx] && (
              <div className="pixel-panel-dark space-y-3 p-4">
                <div className="flex items-center justify-between text-[11px] text-cyan-300">
                  <span className="font-bold">
                    第 {sprintIdx + 1} / {sprintQs.length} 题 · {sprintQs[sprintIdx].category}
                  </span>
                  <span>连对 {sprintCombo} 题</span>
                </div>
                <div className="text-sm font-black leading-relaxed text-white">
                  {sprintQs[sprintIdx].question}
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {sprintQs[sprintIdx].options.map((opt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSprintPick(idx)}
                      className="pixel-btn p-3 text-left text-xs font-bold text-slate-100 hover:border-cyan-400 cursor-pointer"
                    >
                      {String.fromCharCode(65 + idx)}. {opt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {sprintPhase === 'done' && (
              <div className="pixel-panel-emerald space-y-3 p-6 text-center">
                <Trophy className="mx-auto h-10 w-10 text-amber-400" />
                <div className="text-xl font-black text-white">
                  ⚡ 闪电赛完赛！最终得分：{sprintScore} 分
                </div>
                <p className="text-xs text-emerald-100">
                  命中 {sprintCorrect} / {sprintQs.length} 题 · 剩余 {sprintTime} 秒 · 历史最佳：{sprintBest} 分
                </p>
                <button
                  type="button"
                  onClick={startSprint}
                  className="pixel-btn-amber px-6 py-2 text-xs font-black cursor-pointer"
                >
                  再冲一局破纪录！
                </button>
              </div>
            )}
          </div>
        ) : (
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
        )}
      </div>
    </div>
  );
};
