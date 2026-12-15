import React from 'react';
import { Compass, Heart, Sparkles } from 'lucide-react';
import { GIANT_MODEL_PROFILES } from '@/engine/game/modelRadar';
import { COMPANY_SCENES } from '@/engine/game/worldData';
import type { CompanyId, GameState, WorldSceneId } from '@/engine/game/types';

interface AiEcosystemGraphProps {
  gameState: GameState;
  onJumpScene: (scene: WorldSceneId) => void;
}

interface GraphNode {
  id: CompanyId | 'player';
  x: number;
  y: number;
  layer: 'compute' | 'open' | 'closed' | 'multimodal' | 'player';
  short: string;
  color: string;
}

const NODES: GraphNode[] = [
  // Layer 1: Compute Base (Left)
  { id: 'nvidia', x: 105, y: 120, layer: 'compute', short: 'NVIDIA 老黄', color: '#84cc16' },
  { id: 'xai', x: 105, y: 260, layer: 'compute', short: 'xAI 十万卡', color: '#e2e8f0' },

  // Layer 2: Open-Weight Alliance (Top-Middle)
  { id: 'deepseek', x: 315, y: 65, layer: 'open', short: 'DeepSeek', color: '#3b82f6' },
  { id: 'qwen', x: 475, y: 55, layer: 'open', short: '通义 Qwen', color: '#f59e0b' },
  { id: 'meta_hf', x: 635, y: 70, layer: 'open', short: 'Meta Llama', color: '#60a5fa' },
  { id: 'mistral', x: 785, y: 95, layer: 'open', short: 'Mistral', color: '#fb923c' },
  { id: 'zhipu', x: 325, y: 155, layer: 'open', short: '智谱 GLM', color: '#818cf8' },

  // Layer 3: Closed Frontier & Safety / Long Context (Bottom-Middle)
  { id: 'openai', x: 315, y: 275, layer: 'closed', short: 'OpenAI', color: '#cbd5e1' },
  { id: 'anthropic', x: 475, y: 315, layer: 'closed', short: 'Anthropic', color: '#fb923c' },
  { id: 'deepmind', x: 635, y: 300, layer: 'closed', short: 'DeepMind', color: '#38bdf8' },
  { id: 'kimi', x: 475, y: 215, layer: 'closed', short: 'Kimi 长记忆', color: '#a855f7' },

  // Layer 4: Multimodal & Mass Consumer (Right)
  { id: 'doubao', x: 785, y: 195, layer: 'multimodal', short: '豆包 Byte', color: '#22d3ee' },
  { id: 'minimax', x: 785, y: 290, layer: 'multimodal', short: 'MiniMax', color: '#fb7185' },
  { id: 'stepfun', x: 650, y: 205, layer: 'multimodal', short: '阶跃 Step', color: '#2dd4bf' },

  // Center Player Node (15th Giant!)
  { id: 'player', x: 475, y: 140, layer: 'player', short: '你的工作室', color: '#fbbf24' },
];

const EDGES: Array<{ from: GraphNode['id']; to: GraphNode['id']; label: string; color: string }> = [
  { from: 'nvidia', to: 'openai', label: '算力供卡', color: '#84cc16' },
  { from: 'nvidia', to: 'deepseek', label: 'CUDA/效率共生', color: '#84cc16' },
  { from: 'nvidia', to: 'xai', label: '十万卡集群', color: '#84cc16' },
  { from: 'nvidia', to: 'player', label: '4090/H100', color: '#a3e635' },
  { from: 'deepseek', to: 'qwen', label: '国产开源双雄', color: '#38bdf8' },
  { from: 'qwen', to: 'meta_hf', label: '全球开源生态', color: '#60a5fa' },
  { from: 'meta_hf', to: 'mistral', label: '端侧轻量化', color: '#fb923c' },
  { from: 'deepseek', to: 'player', label: '低价路由/开源', color: '#38bdf8' },
  { from: 'openai', to: 'anthropic', label: '推理与安全竞合', color: '#f59e0b' },
  { from: 'anthropic', to: 'zhipu', label: 'MCP 安全护栏', color: '#fb923c' },
  { from: 'anthropic', to: 'deepmind', label: '前沿对齐基准', color: '#38bdf8' },
  { from: 'kimi', to: 'deepmind', label: '百万长上下文', color: '#c084fc' },
  { from: 'kimi', to: 'minimax', label: '新生代双子星', color: '#f472b6' },
  { from: 'doubao', to: 'stepfun', label: '国民多模态普及', color: '#2dd4bf' },
  { from: 'player', to: 'doubao', label: '大众普惠应用', color: '#fbbf24' },
  { from: 'player', to: 'anthropic', label: 'CS336 对齐', color: '#fbbf24' },
];

const NODE_MAP = Object.fromEntries(NODES.map((n) => [n.id, n])) as Record<GraphNode['id'], GraphNode>;

export const AiEcosystemGraph: React.FC<AiEcosystemGraphProps> = ({ gameState, onJumpScene }) => {
  const [selectedId, setSelectedId] = React.useState<GraphNode['id']>('nvidia');
  const selectedCompany = selectedId !== 'player' ? COMPANY_SCENES[selectedId] : null;
  const selectedProfile = selectedId !== 'player' ? GIANT_MODEL_PROFILES[selectedId] : null;

  return (
    <div className="space-y-3">
      <div className="pixel-panel-dark relative overflow-hidden p-2">
        <div className="mb-1 flex flex-wrap items-center justify-between gap-2 px-2 text-[10px] text-slate-400">
          <span>🕸️ 点击任意星图节点查看其在全球 AI 产业链的真实角色（绿圈=已完成委托）</span>
          <span className="flex flex-wrap gap-2">
            <span className="text-lime-400">● 算力底座</span>
            <span className="text-sky-400">● 开源联盟</span>
            <span className="text-violet-400">● 闭源/长文安全</span>
            <span className="text-rose-400">● 多模态国民应用</span>
            <span className="text-amber-300">★ 你的工作室</span>
          </span>
        </div>

        <svg viewBox="0 0 900 375" className="h-auto w-full select-none">
          {/* Subtle Layer Backdrop Zones */}
          <rect x="24" y="24" width="165" height="325" rx="8" fill="rgba(132,204,22,0.06)" stroke="rgba(132,204,22,0.22)" strokeDasharray="4 4" />
          <rect x="220" y="18" width="490" height="158" rx="8" fill="rgba(56,189,248,0.05)" stroke="rgba(56,189,248,0.18)" strokeDasharray="4 4" />
          <rect x="220" y="188" width="480" height="162" rx="8" fill="rgba(168,85,247,0.05)" stroke="rgba(168,85,247,0.18)" strokeDasharray="4 4" />
          <rect x="716" y="24" width="160" height="325" rx="8" fill="rgba(244,63,94,0.05)" stroke="rgba(244,63,94,0.18)" strokeDasharray="4 4" />

          {/* Edges */}
          {EDGES.map((e) => {
            const a = NODE_MAP[e.from];
            const b = NODE_MAP[e.to];
            const hi = selectedId === e.from || selectedId === e.to;
            return (
              <g key={`${e.from}-${e.to}`}>
                <line
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke={e.color}
                  strokeOpacity={hi ? 0.85 : 0.25}
                  strokeWidth={hi ? 2.4 : 1.2}
                />
                {hi && (
                  <text
                    x={(a.x + b.x) / 2}
                    y={(a.y + b.y) / 2 - 4}
                    textAnchor="middle"
                    fill="#fef08a"
                    fontSize="10"
                    fontWeight="bold"
                  >
                    {e.label}
                  </text>
                )}
              </g>
            );
          })}

          {/* Nodes */}
          {NODES.map((n) => {
            const isSelected = selectedId === n.id;
            const isPlayer = n.id === 'player';
            const taskDone =
              !isPlayer && gameState.completedAppTaskIds.includes(COMPANY_SCENES[n.id as CompanyId].appTask.id);
            const hearts = !isPlayer ? gameState.friendship[n.id as CompanyId] ?? 0 : 0;
            const shares = !isPlayer ? gameState.market.portfolio?.[n.id as CompanyId]?.shares ?? 0 : 0;

            return (
              <g
                key={n.id}
                onClick={() => setSelectedId(n.id)}
                className="cursor-pointer"
              >
                <circle
                  cx={n.x}
                  cy={n.y}
                  r={isPlayer ? 25 : isSelected ? 22 : 18}
                  fill={isSelected ? '#1e293b' : '#0c1224'}
                  stroke={taskDone ? '#34d399' : n.color}
                  strokeWidth={isSelected ? 3.5 : taskDone ? 2.5 : 1.8}
                />
                <text
                  x={n.x}
                  y={n.y + 3}
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize={isPlayer ? '10' : '9.5'}
                  fontWeight="bold"
                >
                  {isPlayer ? (gameState.market.ownModel.launched ? '第15巨头' : '你(基地)') : n.short.slice(0, 6)}
                </text>
                {(hearts > 0 || shares > 0) && (
                  <text
                    x={n.x}
                    y={n.y + 31}
                    textAnchor="middle"
                    fill="#fbbf24"
                    fontSize="9"
                    fontWeight="bold"
                  >
                    {hearts > 0 ? `${hearts}♥` : ''} {shares > 0 ? `持${shares}股` : ''}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected Node Inspector */}
      {selectedCompany && selectedProfile ? (
        <div className="pixel-panel-cyan flex flex-wrap items-center justify-between gap-3 p-3.5 text-xs">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-black text-white">
                {selectedCompany.name} · {selectedCompany.npcName}
              </span>
              <span
                className="px-1.5 py-0.5 text-[10px] font-bold text-slate-950"
                style={{ backgroundColor: selectedCompany.accentColor }}
              >
                {selectedProfile.flagshipExample}
              </span>
              <span className="flex items-center gap-0.5 text-[11px] text-rose-300">
                <Heart className="h-3 w-3 fill-rose-400 text-rose-400" />
                {gameState.friendship[selectedCompany.id] ?? 0}/5
              </span>
            </div>
            <p className="text-slate-200">{selectedProfile.bestForPlainCn}</p>
          </div>
          <button
            type="button"
            onClick={() => onJumpScene(selectedCompany.id)}
            className="pixel-btn-amber flex shrink-0 items-center gap-1.5 px-4 py-2 text-xs font-black cursor-pointer"
          >
            <Compass className="h-3.5 w-3.5" />
            <span>立刻前往拜访 →</span>
          </button>
        </div>
      ) : (
        <div className="pixel-panel-amber flex flex-wrap items-center justify-between gap-3 p-3.5 text-xs">
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-sm font-black text-white">
              <Sparkles className="h-4 w-4 text-amber-400" />
              <span>
                {gameState.companyName}（{gameState.market.ownModel.launched ? `全球第 15 大厂商 · Arena #${gameState.market.ownModel.arenaRank}` : '成长中的独立 AI 工作室'}）
              </span>
            </div>
            <p className="text-amber-100/90">
              位于算力、开源、对齐与大众应用交汇中心：买老黄显卡、借开源生态、用 CS336 原理把 AI 带给普通人！
            </p>
          </div>
          <button
            type="button"
            onClick={() => onJumpScene('home')}
            className="pixel-btn-cyan px-4 py-2 text-xs font-black cursor-pointer"
          >
            回到我的基地
          </button>
        </div>
      )}
    </div>
  );
};
