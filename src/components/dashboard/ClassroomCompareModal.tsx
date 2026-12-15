import React from 'react';
import {
  Check,
  Copy,
  GraduationCap,
  Link2,
  PlusCircle,
  Swords,
  Trash2,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { pixelSfx } from '@/engine/audio/pixelSfx';
import {
  buildChallengeShareUrl,
  buildClassroomDeepLinkUrl,
  buildSnapshotFromGameState,
  computeSixAxisComparison,
  CURATED_BENCHMARK_RIVALS,
  decodeChallengeSnapshot,
  encodeChallengeSnapshot,
  formatShortRmb,
  loadImportedPeerSnapshots,
  markPeerChallengeUsed,
  removeImportedPeerSnapshot,
  saveImportedPeerSnapshot,
  type ComparisonAxis,
  type PeerChallengeSnapshot,
} from '@/engine/game/snapshotShare';
import type { GameState, ViewMode, WorldSceneId } from '@/engine/game/types';
import { ALL_COMPANIES } from '@/engine/game/worldData';

interface ClassroomCompareModalProps {
  open: boolean;
  gameState: GameState;
  initialSelectedPeerId?: string | null;
  onClose: () => void;
  onSyncAchievements?: () => void;
  onJumpScene?: (scene: WorldSceneId) => void;
  onJumpView?: (view: ViewMode) => void;
}

const SixAxisRadarSvg: React.FC<{ axes: ComparisonAxis[]; myName: string; peerName: string }> = ({
  axes,
  myName,
  peerName,
}) => {
  const cx = 135;
  const cy = 112;
  const radius = 74;
  const n = axes.length;

  const pt = (idx: number, ratio: number): [number, number] => {
    const angle = -Math.PI / 2 + (idx * Math.PI * 2) / n;
    return [cx + Math.cos(angle) * radius * ratio, cy + Math.sin(angle) * radius * ratio];
  };

  const toPoly = (vals: number[]) =>
    vals.map((v, i) => pt(i, Math.max(0.08, Math.min(1, v / 100))).join(',')).join(' ');

  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 270 226" className="h-[212px] w-[260px]" role="img" aria-label="六维能力雷达对比图">
        {[0.25, 0.5, 0.75, 1].map((ring) => (
          <polygon
            key={ring}
            points={axes.map((_, i) => pt(i, ring).join(',')).join(' ')}
            fill="none"
            stroke="rgba(148, 163, 184, 0.24)"
            strokeWidth={ring === 1 ? 1.5 : 1}
          />
        ))}
        {axes.map((ax, i) => {
          const [ex, ey] = pt(i, 1);
          const [lx, ly] = pt(i, 1.24);
          return (
            <g key={ax.id}>
              <line x1={cx} y1={cy} x2={ex} y2={ey} stroke="rgba(148, 163, 184, 0.2)" strokeWidth={1} />
              <text
                x={lx}
                y={ly}
                textAnchor="middle"
                dominantBaseline="middle"
                fill="#cbd5e1"
                fontSize="9"
                fontWeight="700"
              >
                {ax.shortLabel}
              </text>
            </g>
          );
        })}
        <polygon
          points={toPoly(axes.map((a) => a.peer))}
          fill="rgba(251, 191, 36, 0.22)"
          stroke="#fbbf24"
          strokeWidth={2}
        />
        <polygon
          points={toPoly(axes.map((a) => a.mine))}
          fill="rgba(34, 211, 238, 0.26)"
          stroke="#22d3ee"
          strokeWidth={2.2}
        />
        {axes.map((a, i) => {
          const [mx, my] = pt(i, Math.max(0.08, a.mine / 100));
          const [px, py] = pt(i, Math.max(0.08, a.peer / 100));
          return (
            <g key={a.id + '-dots'}>
              <circle cx={px} cy={py} r={3} fill="#fbbf24" />
              <circle cx={mx} cy={my} r={3.2} fill="#22d3ee" />
            </g>
          );
        })}
      </svg>
      <div className="flex flex-wrap items-center justify-center gap-3 text-[11px]">
        <span className="flex items-center gap-1.5 font-bold text-cyan-300">
          <span className="inline-block h-2.5 w-2.5 bg-cyan-400" />
          我：{myName}
        </span>
        <span className="flex items-center gap-1.5 font-bold text-amber-300">
          <span className="inline-block h-2.5 w-2.5 bg-amber-400" />
          对手：{peerName}
        </span>
      </div>
    </div>
  );
};

export const ClassroomCompareModal: React.FC<ClassroomCompareModalProps> = ({
  open,
  gameState,
  initialSelectedPeerId,
  onClose,
  onSyncAchievements,
  onJumpScene,
  onJumpView,
}) => {
  const [tab, setTab] = React.useState<'pk' | 'teacher'>('pk');
  const [importedPeers, setImportedPeers] = React.useState<PeerChallengeSnapshot[]>(() =>
    loadImportedPeerSnapshots()
  );
  const [selectedId, setSelectedId] = React.useState<string>(
    initialSelectedPeerId ?? loadImportedPeerSnapshots()[0]?.id ?? CURATED_BENCHMARK_RIVALS[0].id
  );
  const [pasteInput, setPasteInput] = React.useState('');
  const [feedback, setFeedback] = React.useState<{ tone: 'ok' | 'err'; text: string } | null>(null);
  const [copiedKey, setCopiedKey] = React.useState<string | null>(null);

  // Teacher link builder state
  const [teacherJump, setTeacherJump] = React.useState<ViewMode>('lab3');
  const [teacherScene, setTeacherScene] = React.useState<WorldSceneId>('deepseek');
  const [teacherSandbox, setTeacherSandbox] = React.useState(true);

  React.useEffect(() => {
    if (!open) return;
    const latest = loadImportedPeerSnapshots();
    setImportedPeers(latest);
    if (initialSelectedPeerId) {
      setSelectedId(initialSelectedPeerId);
    }
  }, [open, initialSelectedPeerId]);

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const mySnap = React.useMemo(() => buildSnapshotFromGameState(gameState), [gameState]);
  const allRivals = React.useMemo(
    () => [...importedPeers, ...CURATED_BENCHMARK_RIVALS],
    [importedPeers]
  );
  const selectedPeer =
    allRivals.find((p) => p.id === selectedId) ?? allRivals[0] ?? CURATED_BENCHMARK_RIVALS[0];

  const comparison = React.useMemo(
    () => computeSixAxisComparison(mySnap, selectedPeer),
    [mySnap, selectedPeer]
  );

  const shareUrl = React.useMemo(() => buildChallengeShareUrl(mySnap), [mySnap]);
  const shareCode = React.useMemo(() => encodeChallengeSnapshot(mySnap), [mySnap]);
  const teacherUrl = React.useMemo(
    () =>
      buildClassroomDeepLinkUrl({
        classroom: teacherSandbox,
        jump: teacherJump,
        scene: teacherScene,
      }),
    [teacherSandbox, teacherJump, teacherScene]
  );

  const leaderboard = React.useMemo(() => {
    const entries = [
      { snap: mySnap, isMe: true },
      ...allRivals.map((snap) => ({ snap, isMe: false })),
    ];
    return entries
      .map((entry) => {
        const score = computeSixAxisComparison(entry.snap, entry.snap).myComposite;
        return { ...entry, score };
      })
      .sort((a, b) => b.score - a.score || b.snap.valuationRmb - a.snap.valuationRmb);
  }, [mySnap, allRivals]);

  if (!open) return null;

  const copyText = async (text: string, key: string, successMsg: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback for non-HTTPS local preview
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    pixelSfx.coin();
    markPeerChallengeUsed();
    onSyncAchievements?.();
    setCopiedKey(key);
    setFeedback({ tone: 'ok', text: successMsg });
    window.setTimeout(() => setCopiedKey((curr) => (curr === key ? null : curr)), 2200);
  };

  const handleImportPeer = () => {
    const res = decodeChallengeSnapshot(pasteInput);
    if (!res.ok) {
      pixelSfx.error();
      setFeedback({ tone: 'err', text: res.error });
      return;
    }
    pixelSfx.levelUp();
    const updated = saveImportedPeerSnapshot(res.snapshot);
    setImportedPeers(updated);
    setSelectedId(res.snapshot.id);
    setPasteInput('');
    onSyncAchievements?.();
    setFeedback({
      tone: 'ok',
      text: `已成功导入「${res.snapshot.name}」(W${res.snapshot.week} · 估值 ${formatShortRmb(res.snapshot.valuationRmb)}) 的成绩快照！`,
    });
  };

  const handleDeletePeer = (id: string) => {
    const updated = removeImportedPeerSnapshot(id);
    setImportedPeers(updated);
    if (selectedId === id) {
      setSelectedId(updated[0]?.id ?? CURATED_BENCHMARK_RIVALS[0].id);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-4 backdrop-blur-xs">
      <div
        role="dialog"
        aria-label="课堂与好友实时成绩 PK 面板"
        className="pixel-panel flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#2a355c] bg-[#101426] p-4">
          <div className="flex items-center gap-2.5">
            <Swords className="h-6 w-6 text-cyan-400" />
            <div>
              <h2 className="text-base font-black text-white">
                课堂 &amp; 好友实时成绩 PK 看板（纯前端无服务器快照互通）
              </h2>
              <p className="text-xs text-slate-400">
                一键生成加密校验 PK 分享链接发群里，或粘贴同学/老师快照码同屏六维对比！
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('pk')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-black cursor-pointer ${
                tab === 'pk' ? 'pixel-btn-cyan' : 'pixel-btn text-slate-300'
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              <span>6 维成绩 PK ({allRivals.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('teacher')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-black cursor-pointer ${
                tab === 'teacher' ? 'pixel-btn-amber' : 'pixel-btn text-slate-300'
              }`}
            >
              <GraduationCap className="h-3.5 w-3.5" />
              <span>课堂直链 &amp; 排行榜</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="关闭 PK 面板"
              className="pixel-btn p-1.5 text-slate-300 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {feedback && (
            <div
              className={`border px-3 py-2 text-xs font-bold ${
                feedback.tone === 'ok'
                  ? 'border-emerald-500/50 bg-emerald-950/40 text-emerald-200'
                  : 'border-rose-500/50 bg-rose-950/40 text-rose-200'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {tab === 'pk' && (
            <>
              {/* Top Action Strip: Share Mine + Import Peer */}
              <div className="grid gap-3 md:grid-cols-2">
                <div className="pixel-panel-cyan space-y-2 p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-cyan-200">
                      📤 分享我的实时战绩快照（W{mySnap.week} · 完美度 {mySnap.perfectionPct}%）
                    </span>
                    <span className="font-mono text-[10px] text-slate-400">
                      {mySnap.labsDone}/6台 · {mySnap.exhibitsDone}/14展品
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        copyText(
                          shareUrl,
                          'url',
                          '已复制 PK 挑战链接！发给微信/QQ 好友或课堂群，点开即自动载入你的成绩单！'
                        )
                      }
                      className="pixel-btn-emerald flex items-center gap-1.5 px-3 py-1.5 text-xs font-black cursor-pointer"
                    >
                      {copiedKey === 'url' ? <Check className="h-3.5 w-3.5" /> : <Link2 className="h-3.5 w-3.5" />}
                      <span>{copiedKey === 'url' ? '已复制分享链接' : '复制我的 PK 挑战链接'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        copyText(
                          shareCode,
                          'code',
                          '已复制纯文字挑战码 (AFT1_...)！离线局域网也能直接粘贴导入。'
                        )
                      }
                      className="pixel-btn flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-cyan-100 cursor-pointer"
                    >
                      {copiedKey === 'code' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      <span>{copiedKey === 'code' ? '已复制短码' : '复制短挑战码'}</span>
                    </button>
                  </div>
                </div>

                <div className="pixel-panel-dark space-y-2 border-amber-500/40 p-3">
                  <div className="text-xs font-black text-amber-200">
                    📥 导入同学 / 好友挑战链接或短码
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={pasteInput}
                      onChange={(e) => setPasteInput(e.target.value)}
                      placeholder="粘贴 ?challenge=... 链接或 AFT1_... 短码"
                      className="min-w-0 flex-1 border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-xs text-slate-100 focus:border-amber-400 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleImportPeer}
                      className="pixel-btn-amber flex shrink-0 items-center gap-1 px-3 py-1.5 text-xs font-black cursor-pointer"
                    >
                      <PlusCircle className="h-3.5 w-3.5" />
                      <span>导入 PK</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Main 2-Column Comparison Arena */}
              <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
                {/* Left Rival Roster */}
                <div className="pixel-panel-dark space-y-2 p-3">
                  <div className="text-[11px] font-black text-slate-300">
                    选择对比对手（导入好友 + 4 位标杆榜样）
                  </div>
                  <div className="max-h-[340px] space-y-1.5 overflow-y-auto pr-1">
                    {allRivals.map((peer) => {
                      const active = peer.id === selectedPeer.id;
                      return (
                        <div
                          key={peer.id}
                          className={`flex items-center justify-between gap-1 border p-2 transition-all ${
                            active
                              ? 'border-amber-400 bg-amber-950/40'
                              : 'border-slate-800 bg-[#090e1e] hover:border-slate-600'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedId(peer.id)}
                            className="min-w-0 flex-1 text-left cursor-pointer"
                          >
                            <div className="flex items-center gap-1.5">
                              <span className="truncate text-xs font-black text-white">
                                {peer.name}
                              </span>
                              <span
                                className={`shrink-0 px-1 text-[9px] font-bold ${
                                  peer.isPreset
                                    ? 'bg-slate-800 text-slate-300'
                                    : 'bg-emerald-900/70 text-emerald-200'
                                }`}
                              >
                                {peer.isPreset ? '标杆' : '好友'}
                              </span>
                            </div>
                            <div className="mt-0.5 font-mono text-[10px] text-slate-400">
                              W{peer.week} · {peer.labsDone}/6台 · {formatShortRmb(peer.valuationRmb)}
                            </div>
                          </button>
                          {!peer.isPreset && (
                            <button
                              type="button"
                              onClick={() => handleDeletePeer(peer.id)}
                              title="移除该快照"
                              className="p-1 text-slate-500 hover:text-rose-400 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Right Radar + 6-Axis Breakdown */}
                <div className="pixel-panel-dark space-y-3 border-cyan-500/35 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-black text-white">
                          {mySnap.name} <span className="text-slate-500">VS</span>{' '}
                          <span className="text-amber-300">{selectedPeer.name}</span>
                        </span>
                        <span
                          className={`px-2 py-0.5 text-[11px] font-black ${
                            comparison.verdict === 'lead'
                              ? 'bg-emerald-900/70 text-emerald-200'
                              : comparison.verdict === 'chase'
                              ? 'bg-rose-900/70 text-rose-200'
                              : 'bg-amber-900/70 text-amber-200'
                          }`}
                        >
                          {comparison.verdictLabel}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-cyan-200/90">💡 {comparison.highlightTip}</p>
                    </div>
                    <div className="flex items-center gap-3 font-mono text-xs">
                      <div className="text-center">
                        <div className="text-[10px] text-slate-400">我的综合分</div>
                        <div className="text-lg font-black text-cyan-300">
                          {comparison.myComposite}
                        </div>
                      </div>
                      <span className="text-slate-600">:</span>
                      <div className="text-center">
                        <div className="text-[10px] text-slate-400">对手综合分</div>
                        <div className="text-lg font-black text-amber-300">
                          {comparison.peerComposite}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="grid items-center gap-4 md:grid-cols-[260px_1fr]">
                    <SixAxisRadarSvg
                      axes={comparison.axes}
                      myName={mySnap.name}
                      peerName={selectedPeer.name}
                    />

                    <div className="space-y-2">
                      {comparison.axes.map((ax) => {
                        const winning = ax.mine >= ax.peer;
                        return (
                          <div key={ax.id} className="space-y-1">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="font-bold text-slate-200">{ax.label}</span>
                              <span className="font-mono text-[10px]">
                                <span className={winning ? 'font-black text-cyan-300' : 'text-slate-300'}>
                                  我 {ax.mineDisplay}
                                </span>
                                <span className="mx-1.5 text-slate-600">|</span>
                                <span className={!winning ? 'font-black text-amber-300' : 'text-slate-400'}>
                                  彼 {ax.peerDisplay}
                                </span>
                              </span>
                            </div>
                            <div className="grid grid-cols-2 gap-1">
                              <div className="h-2 bg-slate-900">
                                <div
                                  className="h-full bg-cyan-400 transition-all"
                                  style={{ width: `${Math.max(4, ax.mine)}%` }}
                                />
                              </div>
                              <div className="h-2 bg-slate-900">
                                <div
                                  className="h-full bg-amber-400 transition-all"
                                  style={{ width: `${Math.max(4, ax.peer)}%` }}
                                />
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {tab === 'teacher' && (
            <div className="space-y-4">
              {/* Classroom Deep-Link Generator */}
              <div className="pixel-panel-amber space-y-3 p-4">
                <div>
                  <h3 className="text-sm font-black text-amber-200">
                    🏫 教师 / 科普讲师一键课堂直链生成器
                  </h3>
                  <p className="text-xs text-slate-300">
                    把生成的链接贴到 PPT 二维码或教学群里，学生扫码即可免序章直达指定 CS336 实验台或 AI 巨头总部！
                  </p>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <label className="space-y-1 text-xs">
                    <span className="font-bold text-slate-300">直达模块 / 实验台</span>
                    <select
                      value={teacherJump}
                      onChange={(e) => setTeacherJump(e.target.value as ViewMode)}
                      className="w-full border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-white"
                    >
                      <option value="world">像素世界漫游（不弹实验台）</option>
                      <option value="lab0">Lab 0 · 采样黑盒与幻觉</option>
                      <option value="lab1">Lab 1 · BPE 分词与微模训练</option>
                      <option value="lab2">Lab 2 · 数据排毒与 RAG</option>
                      <option value="lab3">Lab 3 · 显存量化与 Chinchilla 律</option>
                      <option value="lab4">Lab 4 · RLHF &amp; GRPO 慢思考对齐</option>
                      <option value="lab5">Lab 5 · Agent 工具调用与安全护栏</option>
                      <option value="market">全球虚拟智算交易所</option>
                    </select>
                  </label>
                  <label className="space-y-1 text-xs">
                    <span className="font-bold text-slate-300">落脚像素场景 / 总部</span>
                    <select
                      value={teacherScene}
                      onChange={(e) => setTeacherScene(e.target.value as WorldSceneId)}
                      className="w-full border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-white"
                    >
                      <option value="home">创业起点小屋</option>
                      <option value="street_west">西区硅谷大街</option>
                      <option value="street_east">东区江南智算大道</option>
                      <option value="street_frontier">先锋海港大道</option>
                      {ALL_COMPANIES.map((c) => (
                        <option key={c.id} value={c.id}>
                          总部内景 · {c.shortName} ({c.npcName})
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="flex items-end gap-2 pb-1.5 text-xs text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={teacherSandbox}
                      onChange={(e) => setTeacherSandbox(e.target.checked)}
                      className="h-4 w-4 accent-amber-400"
                    />
                    <span className="font-bold">启用课堂沙盒模式（免序章+全资金）</span>
                  </label>
                </div>
                <div className="flex flex-wrap items-center gap-2 border border-slate-700 bg-slate-950/90 p-2 font-mono text-[11px] text-cyan-300">
                  <span className="min-w-0 flex-1 truncate">{teacherUrl}</span>
                  <button
                    type="button"
                    onClick={() =>
                      copyText(teacherUrl, 'teacher', '已复制课堂直达链接！可直接生成二维码投屏。')
                    }
                    className="pixel-btn-emerald flex items-center gap-1 px-2.5 py-1 text-xs font-black cursor-pointer"
                  >
                    {copiedKey === 'teacher' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>复制直链</span>
                  </button>
                  {onJumpScene && onJumpView && (
                    <button
                      type="button"
                      onClick={() => {
                        onJumpScene(teacherScene);
                        onJumpView(teacherJump);
                        onClose();
                      }}
                      className="pixel-btn-cyan px-2.5 py-1 text-xs font-black cursor-pointer"
                    >
                      立即预览
                    </button>
                  )}
                </div>
              </div>

              {/* Classroom / Peer Leaderboard */}
              <div className="pixel-panel-dark space-y-2.5 p-4">
                <h3 className="flex items-center gap-1.5 text-xs font-black text-cyan-300">
                  <Trophy className="h-4 w-4 text-amber-400" />
                  <span>当前课堂 &amp; 好友综合积分榜（共 {leaderboard.length} 份档案）</span>
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-800 text-[10px] text-slate-400">
                        <th className="py-1.5 pr-2">#</th>
                        <th className="py-1.5 pr-2">工作室 / 挑战者</th>
                        <th className="py-1.5 pr-2">周次</th>
                        <th className="py-1.5 pr-2">CS336 实验台</th>
                        <th className="py-1.5 pr-2">展品 / 委托</th>
                        <th className="py-1.5 pr-2">本地显存</th>
                        <th className="py-1.5 pr-2">商业估值</th>
                        <th className="py-1.5 text-right">综合分</th>
                      </tr>
                    </thead>
                    <tbody>
                      {leaderboard.map((row, idx) => (
                        <tr
                          key={row.isMe ? 'me' : row.snap.id}
                          className={`border-b border-slate-900 ${
                            row.isMe ? 'bg-cyan-950/35 text-cyan-100' : 'text-slate-300'
                          }`}
                        >
                          <td className="py-2 pr-2 font-mono font-black text-amber-300">
                            {idx + 1}
                          </td>
                          <td className="py-2 pr-2 font-bold">
                            {row.snap.name}
                            {row.isMe && (
                              <span className="ml-1.5 bg-cyan-500/25 px-1 text-[9px] text-cyan-200">
                                我
                              </span>
                            )}
                          </td>
                          <td className="py-2 pr-2 font-mono">W{row.snap.week}</td>
                          <td className="py-2 pr-2 font-mono">{row.snap.labsDone}/6</td>
                          <td className="py-2 pr-2 font-mono">
                            {row.snap.exhibitsDone}/14 · {row.snap.appsDone}/14
                          </td>
                          <td className="py-2 pr-2 font-mono">{row.snap.totalVramGb} GB</td>
                          <td className="py-2 pr-2 font-mono text-emerald-300">
                            {formatShortRmb(row.snap.valuationRmb)}
                          </td>
                          <td className="py-2 text-right font-mono font-black text-amber-300">
                            {row.score}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
