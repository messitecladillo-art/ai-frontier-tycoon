import React from 'react';
import { BookOpen, Copy, Cpu, Download, Lock, Sparkles, TrendingUp, X } from 'lucide-react';
import { CODEX_ENTRIES } from '@/engine/game/scenarios';

interface CodexDrawerProps {
  open: boolean;
  unlockedIds: string[];
  onClose: () => void;
}

export const CodexDrawer: React.FC<CodexDrawerProps> = ({ open, unlockedIds, onClose }) => {
  const [filterTier, setFilterTier] = React.useState<'ALL' | '应用层必懂' | '原理层深潜'>('ALL');
  const [copied, setCopied] = React.useState(false);

  if (!open) return null;

  const entries = CODEX_ENTRIES.filter((e) => filterTier === 'ALL' || e.tier === filterTier);

  const buildMarkdownNotes = () => {
    const unlocked = CODEX_ENTRIES.filter((e) => unlockedIds.includes(e.id));
    const lines = [
      '# 《算力纪元：AI 全球智算漫游记》个人 AI 学习笔记',
      `> 已解锁 ${unlocked.length} / ${CODEX_ENTRIES.length} 个核心 AI 词条`,
      '',
      ...unlocked.flatMap((e) => [
        `## ${e.term} (${e.enTerm}) · [${e.tier} | ${e.cs336Tag}]`,
        `- **30秒人话**：${e.plainSummary}`,
        `- **底层原理**：${e.deepPrinciple}`,
        `- **赚钱与实战价值**：${e.businessImpact}`,
        '',
      ]),
    ];
    return lines.join('\n');
  };

  const handleCopyNotes = () => {
    navigator.clipboard?.writeText(buildMarkdownNotes());
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadNotes = () => {
    const blob = new Blob([buildMarkdownNotes()], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'my-ai-study-notes.md';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-xs">
      <div className="pixel-panel flex h-full w-full max-w-xl flex-col border-y-0 border-r-0">
        <div className="flex items-center justify-between border-b-2 border-[#2a355c] bg-[#101426] p-4">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-5 w-5 text-amber-400" />
            <div>
              <h2 className="text-base font-black text-white">AI 认知图鉴 · 应用层 × CS336 百科</h2>
              <p className="text-xs text-slate-400">
                已解锁 {unlockedIds.length} / {CODEX_ENTRIES.length} 个词条（逛大厂做任务 &amp; 深潜实验台自动点亮）
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="pixel-btn p-1.5 text-slate-300 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tier filter tabs + Export Study Notes */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-[#12172b] px-4 py-2.5">
          <div className="flex flex-wrap gap-1.5">
            {(['ALL', '应用层必懂', '原理层深潜'] as const).map((tier) => (
              <button
                key={tier}
                type="button"
                onClick={() => setFilterTier(tier)}
                className={`px-2.5 py-1 text-xs font-bold cursor-pointer ${
                  filterTier === tier
                    ? tier === '原理层深潜'
                      ? 'bg-violet-600 text-white'
                      : 'bg-cyan-600 text-white'
                    : 'bg-slate-800/80 text-slate-400 hover:text-slate-200'
                }`}
              >
                {tier === 'ALL' ? '全部词条' : tier}
              </button>
            ))}
          </div>

          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={handleCopyNotes}
              className="pixel-btn flex items-center gap-1 px-2 py-1 text-[11px] font-bold text-cyan-200 cursor-pointer"
            >
              <Copy className="h-3 w-3" />
              <span>{copied ? '已复制' : '复制笔记'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadNotes}
              className="pixel-btn flex items-center gap-1 px-2 py-1 text-[11px] font-bold text-amber-200 cursor-pointer"
            >
              <Download className="h-3 w-3" />
              <span>导出 .md</span>
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {entries.map((entry) => {
            const unlocked = unlockedIds.includes(entry.id);
            return (
              <div
                key={entry.id}
                className={`p-3.5 ${
                  unlocked
                    ? 'pixel-panel-dark'
                    : 'border-2 border-dashed border-slate-800 bg-[#0c1020]/60 opacity-65'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {unlocked ? (
                      <Sparkles className="h-4 w-4 text-amber-400" />
                    ) : (
                      <Lock className="h-3.5 w-3.5 text-slate-500" />
                    )}
                    <h3 className="text-sm font-black text-white">{entry.term}</h3>
                    <span className="font-mono text-[11px] text-cyan-400">{entry.enTerm}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`px-1.5 py-0.5 text-[10px] font-bold ${
                        entry.tier === '应用层必懂'
                          ? 'bg-cyan-950 text-cyan-300'
                          : 'bg-violet-950 text-violet-300'
                      }`}
                    >
                      {entry.tier}
                    </span>
                    <span className="bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold text-slate-300">
                      {entry.cs336Tag}
                    </span>
                  </div>
                </div>

                {unlocked ? (
                  <div className="mt-2.5 space-y-2 text-xs leading-relaxed">
                    <div className="border-l-2 border-cyan-400 pl-2.5 text-slate-200">
                      <span className="font-bold text-cyan-300">30秒人话：</span>
                      {entry.plainSummary}
                    </div>
                    <div className="border-l-2 border-violet-400 pl-2.5 text-slate-300">
                      <span className="inline-flex items-center gap-1 font-bold text-violet-300">
                        <Cpu className="h-3 w-3" /> 底层机制：
                      </span>
                      {entry.deepPrinciple}
                    </div>
                    <div className="border-l-2 border-amber-400 pl-2.5 text-amber-100/90">
                      <span className="inline-flex items-center gap-1 font-bold text-amber-300">
                        <TrendingUp className="h-3 w-3" /> 赚钱与实战价值：
                      </span>
                      {entry.businessImpact}
                    </div>
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-slate-500">
                    尚未解锁 —— 去对应大厂完成应用任务或深潜「{entry.cs336Tag}」实验台即可点亮。
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
