import React from 'react';
import { Cpu, Flame, Play, Snowflake, Sparkles, Trash2, Trophy, X } from 'lucide-react';
import { pixelSfx } from '@/engine/audio/pixelSfx';

interface GpuNodeState {
  id: number;
  label: string;
  tempC: number; // 45..100 (over 85 throttles, 100 shuts down!)
  kvPct: number; // 15..100 (over 90 risks OOM!)
  tps: number;
}

interface GpuCoolingMiniGameModalProps {
  open: boolean;
  alreadyClaimedThisWeek: boolean;
  onClose: () => void;
  onWinReward: (tokensServedK: number) => void;
}

const INITIAL_NODES: GpuNodeState[] = [
  { id: 0, label: 'GPU-01 · Prefill 节点', tempC: 58, kvPct: 32, tps: 145 },
  { id: 1, label: 'GPU-02 · Decode 节点', tempC: 62, kvPct: 40, tps: 138 },
  { id: 2, label: 'GPU-03 · MoE 路由节点', tempC: 55, kvPct: 28, tps: 152 },
  { id: 3, label: 'GPU-04 · RAG 向量节点', tempC: 60, kvPct: 35, tps: 140 },
];

export const GpuCoolingMiniGameModal: React.FC<GpuCoolingMiniGameModalProps> = ({
  open,
  alreadyClaimedThisWeek,
  onClose,
  onWinReward,
}) => {
  const [phase, setPhase] = React.useState<'ready' | 'playing' | 'won' | 'failed'>('ready');
  const [timeLeft, setTimeLeft] = React.useState(18);
  const [tokensServedK, setTokensServedK] = React.useState(0);
  const [failReason, setFailReason] = React.useState('');
  const [nodes, setNodes] = React.useState<GpuNodeState[]>(INITIAL_NODES);

  const resetGame = () => {
    setNodes(INITIAL_NODES.map((n) => ({ ...n })));
    setTimeLeft(18);
    setTokensServedK(0);
    setFailReason('');
    setPhase('playing');
    pixelSfx.levelUp();
  };

  React.useEffect(() => {
    if (!open || phase !== 'playing') return;
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setPhase('won');
          pixelSfx.levelUp();
          return 0;
        }
        return prev - 1;
      });

      setNodes((prevNodes) => {
        let crashedMsg = '';
        let tickTokens = 0;
        const next = prevNodes.map((n) => {
          const tempRise = 4 + Math.floor(Math.random() * 6);
          const kvRise = 5 + Math.floor(Math.random() * 8);
          const tempC = Math.min(100, n.tempC + tempRise);
          const kvPct = Math.min(100, n.kvPct + kvRise);
          const throttled = tempC >= 85;
          const tps = throttled ? 52 : 148 + Math.floor(Math.random() * 20);
          tickTokens += Math.round(tps / 10);
          if (tempC >= 100 && !crashedMsg) {
            crashedMsg = `${n.label} 突破 100°C 触发过热保护宕机！`;
          }
          if (kvPct >= 100 && !crashedMsg) {
            crashedMsg = `${n.label} KV-Cache 塞爆 100% 触发 CUDA OOM 崩溃！`;
          }
          return { ...n, tempC, kvPct, tps };
        });

        setTokensServedK((t) => t + tickTokens);
        if (crashedMsg) {
          setFailReason(crashedMsg);
          setPhase('failed');
          pixelSfx.error();
        }
        return next;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [open, phase]);

  React.useEffect(() => {
    if (phase === 'won' && !alreadyClaimedThisWeek) {
      onWinReward(tokensServedK);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  if (!open) return null;

  const coolNode = (id: number) => {
    if (phase !== 'playing') return;
    pixelSfx.coin();
    setNodes((prev) =>
      prev.map((n) => (n.id === id ? { ...n, tempC: Math.max(42, n.tempC - 22) } : n))
    );
  };

  const flushKvCache = (id: number) => {
    if (phase !== 'playing') return;
    pixelSfx.door();
    setNodes((prev) =>
      prev.map((n) => (n.id === id ? { ...n, kvPct: Math.max(12, n.kvPct - 30) } : n))
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-xs">
      <div className="pixel-panel w-full max-w-3xl space-y-4 p-4">
        <div className="flex items-center justify-between border-b-2 border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Cpu className="h-5 w-5 text-cyan-400" />
            <div>
              <h2 className="text-base font-black text-white">
                ❄️ 像素机房运维微操：GPU 液冷散热 &amp; KV-Cache 防爆挑战 (18 秒)
              </h2>
              <p className="text-xs text-slate-400">
                高峰流量来袭！点击「❄️ 注入液冷」防过热降频，点击「🧹 清理 KV-Cache」防 OOM 爆显存，稳扛 18 秒赢运维津贴！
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

        {/* Status Bar */}
        <div className="grid grid-cols-3 gap-2 font-mono text-xs">
          <div className="pixel-panel-dark p-2.5 text-center">
            <div className="text-[10px] text-slate-400">剩余高峰倒计时</div>
            <div className={`text-lg font-black ${timeLeft <= 5 ? 'text-amber-300' : 'text-cyan-300'}`}>
              {timeLeft}s
            </div>
          </div>
          <div className="pixel-panel-dark p-2.5 text-center">
            <div className="text-[10px] text-slate-400">累计稳态吞吐</div>
            <div className="text-lg font-black text-emerald-300">{tokensServedK}K Tok</div>
          </div>
          <div className="pixel-panel-dark p-2.5 text-center">
            <div className="text-[10px] text-slate-400">本周运维奖金</div>
            <div className="text-sm font-black text-amber-300">
              {alreadyClaimedThisWeek ? '✓ 本周已领' : '+¥1,200 · +90⚡'}
            </div>
          </div>
        </div>

        {/* 4 GPU Rack Nodes */}
        <div className="grid gap-3 sm:grid-cols-2">
          {nodes.map((node) => {
            const tempDanger = node.tempC >= 82;
            const kvDanger = node.kvPct >= 82;
            return (
              <div
                key={node.id}
                className={`space-y-2.5 p-3 ${
                  tempDanger || kvDanger ? 'pixel-panel-crimson' : 'pixel-panel-dark'
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-black text-white">{node.label}</span>
                  <span className="font-mono text-[11px] text-emerald-300">{node.tps} tok/s</span>
                </div>

                {/* Temp Bar */}
                <div>
                  <div className="mb-1 flex justify-between font-mono text-[11px]">
                    <span className="flex items-center gap-1 text-amber-300">
                      <Flame className="h-3 w-3" /> 核心温度
                    </span>
                    <span className={tempDanger ? 'font-black text-rose-300' : 'text-slate-200'}>
                      {node.tempC}°C {tempDanger ? '(过热告警!)' : ''}
                    </span>
                  </div>
                  <div className="h-2.5 w-full bg-slate-950">
                    <div
                      className={`h-full transition-all ${
                        node.tempC >= 85 ? 'bg-rose-500' : node.tempC >= 70 ? 'bg-amber-400' : 'bg-cyan-400'
                      }`}
                      style={{ width: `${node.tempC}%` }}
                    />
                  </div>
                </div>

                {/* KV-Cache Bar */}
                <div>
                  <div className="mb-1 flex justify-between font-mono text-[11px]">
                    <span className="text-violet-300">KV-Cache 显存占用</span>
                    <span className={kvDanger ? 'font-black text-rose-300' : 'text-slate-200'}>
                      {node.kvPct}% {kvDanger ? '(即将 OOM!)' : ''}
                    </span>
                  </div>
                  <div className="h-2.5 w-full bg-slate-950">
                    <div
                      className={`h-full transition-all ${
                        node.kvPct >= 85 ? 'bg-rose-500' : node.kvPct >= 70 ? 'bg-amber-400' : 'bg-violet-400'
                      }`}
                      style={{ width: `${node.kvPct}%` }}
                    />
                  </div>
                </div>

                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    disabled={phase !== 'playing'}
                    onClick={() => coolNode(node.id)}
                    className="pixel-btn-cyan flex flex-1 items-center justify-center gap-1 py-1.5 text-[11px] font-black disabled:opacity-45 cursor-pointer"
                  >
                    <Snowflake className="h-3.5 w-3.5" /> 注入液冷
                  </button>
                  <button
                    type="button"
                    disabled={phase !== 'playing'}
                    onClick={() => flushKvCache(node.id)}
                    className="pixel-btn-amber flex flex-1 items-center justify-center gap-1 py-1.5 text-[11px] font-black disabled:opacity-45 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> 清理 KV-Cache
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom Control / Result Banner */}
        {phase === 'ready' && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-3">
            <span className="flex items-center gap-1.5 text-xs text-cyan-200">
              <Sparkles className="h-4 w-4 text-amber-400" />
              科普直觉：液冷防 GPU 热节流降频，PagedAttention/清理 KV-Cache 防长对话显存爆炸！
            </span>
            <button
              type="button"
              onClick={resetGame}
              className="pixel-btn-emerald flex items-center gap-1.5 px-5 py-2 text-xs font-black cursor-pointer"
            >
              <Play className="h-4 w-4" /> 开始 18 秒运维保卫战！
            </button>
          </div>
        )}

        {phase === 'won' && (
          <div className="pixel-panel-emerald flex flex-wrap items-center justify-between gap-2 p-3 text-xs">
            <div className="flex items-center gap-2 font-black text-emerald-200">
              <Trophy className="h-5 w-5 text-amber-400" />
              <span>
                🎉 集群稳如泰山！成功服务 {tokensServedK}K Tokens，
                {alreadyClaimedThisWeek ? '本周津贴已入账，欢迎继续练手！' : '赢得 +¥1,200 · +90⚡ 运维津贴！'}
              </span>
            </div>
            <button
              type="button"
              onClick={resetGame}
              className="pixel-btn-amber px-4 py-1.5 text-xs font-black cursor-pointer"
            >
              再来一局
            </button>
          </div>
        )}

        {phase === 'failed' && (
          <div className="pixel-panel-crimson flex flex-wrap items-center justify-between gap-2 p-3 text-xs">
            <span className="font-bold text-rose-200">💥 运维中断：{failReason}</span>
            <button
              type="button"
              onClick={resetGame}
              className="pixel-btn-amber px-4 py-1.5 text-xs font-black cursor-pointer"
            >
              立即重启集群再战！
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
