import React from 'react';
import { CheckCircle2, ClipboardList, HelpCircle, Lightbulb, Sparkles, Wand2, X } from 'lucide-react';
import {
  getWeeklyTermPuzzles,
  scoreTermChallengeReward,
} from '@/engine/game/aiTermChallenge';
import {
  evaluatePromptCraft,
  getWeeklyBulletinCommissions,
  type BulletinCommission,
} from '@/engine/game/bulletinEngine';
import { pixelSfx } from '@/engine/audio/pixelSfx';
import type { GameState } from '@/engine/game/types';

interface BulletinBoardModalProps {
  open: boolean;
  gameState: GameState;
  onClose: () => void;
  onCompleteCommission: (commissionId: string) => void;
  onClaimTermPuzzle?: (puzzleId: string, cluesRevealed: 1 | 2 | 3) => void;
}

export const BulletinBoardModal: React.FC<BulletinBoardModalProps> = ({
  open,
  gameState,
  onClose,
  onCompleteCommission,
  onClaimTermPuzzle,
}) => {
  const commissions = React.useMemo(
    () => getWeeklyBulletinCommissions(gameState.week),
    [gameState.week]
  );
  const termPuzzles = getWeeklyTermPuzzles(gameState.week);
  const [boardTab, setBoardTab] = React.useState<'prompt' | 'riddle'>('prompt');
  const [activeId, setActiveId] = React.useState<string>(commissions[0]?.id ?? '');
  const [cluesByPuzzle, setCluesByPuzzle] = React.useState<Record<string, 1 | 2 | 3>>({});
  const [wrongGuessByPuzzle, setWrongGuessByPuzzle] = React.useState<Record<string, string[]>>({});
  const active: BulletinCommission | undefined = React.useMemo(
    () => commissions.find((c) => c.id === activeId) ?? commissions[0],
    [commissions, activeId]
  );

  const [picks, setPicks] = React.useState<{
    role: string;
    guardrail: string;
    context: string;
    format: string;
  }>({ role: '', guardrail: '', context: '', format: '' });

  React.useEffect(() => {
    if (!active) return;
    setPicks({
      role: active.slots.role[active.slots.role.length - 1]?.id ?? '',
      guardrail: active.slots.guardrail[active.slots.guardrail.length - 1]?.id ?? '',
      context: active.slots.context[active.slots.context.length - 1]?.id ?? '',
      format: active.slots.format[active.slots.format.length - 1]?.id ?? '',
    });
  }, [active]);

  if (!open || !active) return null;

  const doneIds = gameState.completedBulletinIds ?? [];
  const isDone = doneIds.includes(`${gameState.week}:${active.id}`);
  const evalRes = evaluatePromptCraft(active, picks);

  const slotDefs: Array<{
    key: 'role' | 'guardrail' | 'context' | 'format';
    title: string;
    badge: string;
  }> = [
    { key: 'role', title: '1. 角色定位 (Role)', badge: '定语气' },
    { key: 'guardrail', title: '2. 边界与红线 (Guardrail)', badge: '防幻觉' },
    { key: 'context', title: '3. 真实素材 (Grounding)', badge: '给依据' },
    { key: 'format', title: '4. 输出格式 (Format)', badge: '可直用' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-xs">
      <div className="pixel-panel flex max-h-[90vh] w-full max-w-6xl flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b-2 border-slate-800 bg-[#141220] p-4">
          <div className="flex items-center gap-2.5">
            <ClipboardList className="h-5 w-5 text-amber-400" />
            <div>
              <h2 className="text-base font-black text-white">
                📋 智算小镇每周悬赏公告栏 · 实战提示词拼装工作台 (第 {gameState.week} 周)
              </h2>
              <p className="text-xs text-slate-400">
                每周轮换 2 个生活实战委托 —— 亲手组合 4 大提示词积木，实时对比烂提示词与神提示词的 AI 输出效果！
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

        {/* Mode Switcher + Weekly Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-[#0d1122] px-4 py-2.5">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setBoardTab('prompt')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-black cursor-pointer ${
                boardTab === 'prompt' ? 'pixel-btn-amber' : 'pixel-btn text-slate-300'
              }`}
            >
              <Wand2 className="h-3.5 w-3.5" />
              <span>提示词拼装悬赏 ({commissions.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setBoardTab('riddle')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-black cursor-pointer ${
                boardTab === 'riddle' ? 'pixel-btn-cyan' : 'pixel-btn text-slate-300'
              }`}
            >
              <HelpCircle className="h-3.5 w-3.5" />
              <span>🧩 每周 AI 术语拆谜 ({termPuzzles.length})</span>
            </button>
          </div>

          {boardTab === 'prompt' && (
            <div className="flex flex-wrap gap-2">
              {commissions.map((item) => {
                const done = doneIds.includes(`${gameState.week}:${item.id}`);
                const selected = active.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveId(item.id)}
                    className={`flex items-center gap-2 px-3 py-1.5 text-xs font-black cursor-pointer ${
                      selected
                        ? 'pixel-btn-emerald'
                        : done
                        ? 'pixel-panel-emerald text-emerald-200'
                        : 'pixel-btn text-slate-200'
                    }`}
                  >
                    <span>{item.clientEmoji}</span>
                    <span>{item.clientName}</span>
                    {done ? (
                      <span className="text-[10px] text-emerald-300">✓ 已交付</span>
                    ) : (
                      <span className="font-mono text-[10px] text-amber-300">
                        +¥{item.rewardCashRmb}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {boardTab === 'riddle' ? (
          <div className="grid flex-1 gap-4 overflow-y-auto p-4 md:grid-cols-2">
            {termPuzzles.map((puzzle) => {
              const solved = doneIds.includes(`term:${gameState.week}:${puzzle.id}`);
              const revealed: 1 | 2 | 3 = solved ? 3 : (cluesByPuzzle[puzzle.id] ?? 1);
              const wrongs = wrongGuessByPuzzle[puzzle.id] ?? [];
              const potential = scoreTermChallengeReward(revealed);

              return (
                <div
                  key={puzzle.id}
                  className={`flex flex-col justify-between space-y-3 p-4 ${
                    solved ? 'pixel-panel-emerald' : 'pixel-panel-dark'
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-pixel bg-cyan-950 px-2 py-0.5 text-[10px] text-cyan-300">
                        {puzzle.category} · 术语猜猜乐
                      </span>
                      <span className="font-mono text-xs font-bold text-amber-300">
                        {solved
                          ? '✓ 本周已破解'
                          : `当前猜中奖金：+¥${potential.cashRmb} · +${potential.credits}⚡`}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      {puzzle.clues.slice(0, revealed).map((clue, ci) => (
                        <div
                          key={ci}
                          className="border-l-2 border-amber-400 bg-[#080d1a] p-2 text-xs leading-relaxed text-amber-100"
                        >
                          {clue}
                        </div>
                      ))}
                    </div>

                    {!solved && revealed < 3 && (
                      <button
                        type="button"
                        onClick={() => {
                          pixelSfx.door();
                          setCluesByPuzzle((prev) => ({
                            ...prev,
                            [puzzle.id]: Math.min(3, revealed + 1) as 1 | 2 | 3,
                          }));
                        }}
                        className="pixel-btn flex items-center gap-1.5 px-3 py-1 text-[11px] font-bold text-cyan-200 cursor-pointer"
                      >
                        <Lightbulb className="h-3.5 w-3.5 text-amber-400" />
                        <span>再掀开一条线索（目前 {revealed}/3 条，线索越少奖金越高！）</span>
                      </button>
                    )}

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      {puzzle.options.map((opt) => {
                        const isAnswer = opt === puzzle.answer;
                        const wasWrong = wrongs.includes(opt);
                        return (
                          <button
                            key={opt}
                            type="button"
                            disabled={solved || wasWrong}
                            onClick={() => {
                              if (isAnswer) {
                                onClaimTermPuzzle?.(puzzle.id, revealed);
                              } else {
                                pixelSfx.error();
                                setWrongGuessByPuzzle((prev) => ({
                                  ...prev,
                                  [puzzle.id]: [...(prev[puzzle.id] ?? []), opt],
                                }));
                                if (revealed < 3) {
                                  setCluesByPuzzle((prev) => ({
                                    ...prev,
                                    [puzzle.id]: Math.min(3, revealed + 1) as 1 | 2 | 3,
                                  }));
                                }
                              }
                            }}
                            className={`border p-2 text-left text-xs font-bold transition-colors cursor-pointer disabled:cursor-default ${
                              solved && isAnswer
                                ? 'border-emerald-400 bg-emerald-950/70 text-emerald-200'
                                : wasWrong
                                ? 'border-rose-500/40 bg-rose-950/30 text-rose-400 line-through opacity-60'
                                : 'border-slate-700 bg-slate-900/80 text-slate-100 hover:border-cyan-400'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {solved && (
                    <div className="rounded border border-emerald-400/40 bg-black/35 p-2.5 text-xs text-emerald-200">
                      <strong>💡 破谜科普：</strong>
                      {puzzle.takeaway}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
        /* Main Prompt-Craft Workbench */
        <div className="grid flex-1 gap-4 overflow-y-auto p-4 lg:grid-cols-12">
          {/* Left 7 cols: 4 Modular Prompt Slots */}
          <div className="space-y-3 lg:col-span-7">
            <div className="pixel-panel-dark p-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-black text-white">
                  {active.clientEmoji} {active.title}
                </span>
                <span className="font-mono text-xs font-bold text-amber-300">
                  悬赏：+¥{active.rewardCashRmb.toLocaleString()} · +{active.rewardCredits}⚡ · 声望 +
                  {active.rewardReputation}
                </span>
              </div>
              <p className="mt-1.5 leading-relaxed text-slate-300">{active.storyBrief}</p>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              {slotDefs.map((slot) => {
                const options = active.slots[slot.key];
                return (
                  <div key={slot.key} className="pixel-panel-dark space-y-2 p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-cyan-300">{slot.title}</span>
                      <span className="bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300">
                        {slot.badge}
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {options.map((opt) => {
                        const checked = picks[slot.key] === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              pixelSfx.door();
                              setPicks((prev) => ({ ...prev, [slot.key]: opt.id }));
                            }}
                            className={`w-full border p-2 text-left text-[11px] leading-snug transition-colors cursor-pointer ${
                              checked
                                ? 'border-amber-400 bg-amber-950/50 font-bold text-amber-100'
                                : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-cyan-400'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right 5 cols: Live Simulated AI Output & Quality Score */}
          <div className="flex flex-col justify-between gap-3 lg:col-span-5">
            <div
              className={`space-y-3 p-4 ${
                evalRes.passed
                  ? 'pixel-panel-emerald'
                  : evalRes.score >= 50
                  ? 'pixel-panel-amber'
                  : 'pixel-panel-crimson'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-black text-white">
                  <Wand2 className="h-4 w-4 text-amber-300" />
                  实时 AI 输出仿真预览
                </span>
                <span className="font-mono text-sm font-black text-white">
                  Prompt 质量：{evalRes.score} / 100
                </span>
              </div>

              <div className="h-2 w-full bg-black/45">
                <div
                  className={`h-full transition-all ${
                    evalRes.passed
                      ? 'bg-emerald-400'
                      : evalRes.score >= 50
                      ? 'bg-amber-400'
                      : 'bg-rose-400'
                  }`}
                  style={{ width: `${evalRes.score}%` }}
                />
              </div>

              <div className="rounded border border-white/15 bg-black/45 p-3 font-mono text-xs leading-relaxed whitespace-pre-line text-slate-100">
                {evalRes.previewText}
              </div>

              <div className="space-y-1 text-[11px]">
                <div className="font-black text-amber-200">🔍 逐项诊断反馈：</div>
                {evalRes.critiques.map((c, idx) => (
                  <div key={idx} className="text-slate-100/90">
                    • {c}
                  </div>
                ))}
              </div>
            </div>

            <div className="pixel-panel-dark space-y-2.5 p-3.5 text-xs">
              <div className="flex items-start gap-1.5 text-cyan-200">
                <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                <span>
                  <strong>实战心法：</strong>
                  {active.takeawayTip}
                </span>
              </div>

              <button
                type="button"
                disabled={isDone || !evalRes.passed}
                onClick={() => onCompleteCommission(active.id)}
                className={`flex w-full items-center justify-center gap-2 py-2.5 text-xs font-black cursor-pointer ${
                  isDone
                    ? 'pixel-btn text-emerald-300 opacity-75'
                    : evalRes.passed
                    ? 'pixel-btn-emerald'
                    : 'pixel-btn text-slate-400 opacity-60'
                }`}
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>
                  {isDone
                    ? '✓ 本周已成功交付该悬赏'
                    : evalRes.passed
                    ? `质量达标 (${evalRes.score}分)！提交给「${active.clientName}」领奖`
                    : '请调整左侧 4 块提示词积木至 ≥85 分且无翻车陷阱'}
                </span>
              </button>
            </div>
          </div>
        </div>
        )}
      </div>
    </div>
  );
};
