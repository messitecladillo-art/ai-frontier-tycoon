import React from 'react';
import { Compass, Sparkles } from 'lucide-react';
import {
  CLUSTER_META,
  cosineSimilarityVec,
  EMBEDDING_NODES,
  solveVectorAnalogy,
  VECTOR_ANALOGY_PRESETS,
} from '@/engine/ai/embeddingSim';

export const EmbeddingSpacePanel: React.FC = () => {
  const [pickA, setPickA] = React.useState('rtx4090');
  const [pickB, setPickB] = React.useState('vram');
  const [analogyId, setAnalogyId] = React.useState(VECTOR_ANALOGY_PRESETS[0].id);

  const nodeA = EMBEDDING_NODES.find((n) => n.id === pickA) ?? EMBEDDING_NODES[0];
  const nodeB = EMBEDDING_NODES.find((n) => n.id === pickB) ?? EMBEDDING_NODES[2];
  const pairSim = cosineSimilarityVec(nodeA.vec, nodeB.vec);

  const analogyPreset =
    VECTOR_ANALOGY_PRESETS.find((p) => p.id === analogyId) ?? VECTOR_ANALOGY_PRESETS[0];
  const analogyRes = React.useMemo(
    () => solveVectorAnalogy(analogyPreset.aId, analogyPreset.bId, analogyPreset.cId),
    [analogyPreset]
  );

  const handleNodeClick = (id: string) => {
    if (id === pickA) return;
    setPickB(pickA);
    setPickA(id);
  };

  return (
    <div className="flex-1 space-y-3.5 overflow-y-auto p-4 text-xs">
      <div className="pixel-panel-dark space-y-1.5 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 font-black text-cyan-300">
            <Compass className="h-4 w-4 text-amber-400" />
            🌌 Embedding 词向量语义空间：电脑到底是怎么“听懂”词义的？
          </span>
          <span className="font-mono text-[10px] text-amber-300">cos(u, v) = (u·v) / (‖u‖‖v‖)</span>
        </div>
        <p className="leading-relaxed text-slate-300">
          电脑不认识汉字，它把每个词映射成高维坐标系里的一个点（<strong>Embedding 向量</strong>）：意思越近的词坐标挨得越紧（如「RTX 4090」和「显存」），毫无关系的词则隔着十万八千里——这就是 RAG 语义检索和推荐系统的核心秘密！
        </p>
      </div>

      {/* Interactive 2D Semantic Star Map SVG */}
      <div className="pixel-panel-cyan space-y-2 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <span className="font-bold text-white">
            点击星图上任意两个词，实时测量它们的高维语义余弦相似度：
          </span>
          <span className="font-mono font-black text-amber-300">
            {nodeA.emoji}
            {nodeA.label} ↔ {nodeB.emoji}
            {nodeB.label}：cos = {(pairSim * 100).toFixed(1)}%
          </span>
        </div>

        <svg viewBox="0 0 560 272" className="w-full rounded border border-slate-700 bg-[#070c1a]">
          {/* Subtle coordinate grid */}
          {[70, 140, 210].map((gy) => (
            <line key={gy} x1={12} y1={gy} x2={548} y2={gy} stroke="rgba(148,163,184,0.12)" />
          ))}
          {[140, 280, 420].map((gx) => (
            <line key={gx} x1={gx} y1={12} x2={gx} y2={260} stroke="rgba(148,163,184,0.12)" />
          ))}

          {/* Active pair glowing connector */}
          <line
            x1={nodeA.x}
            y1={nodeA.y}
            x2={nodeB.x}
            y2={nodeB.y}
            stroke={pairSim >= 0.7 ? '#34d399' : pairSim >= 0.35 ? '#fbbf24' : '#fb7185'}
            strokeWidth="2.5"
            strokeDasharray="5 3"
          />

          {/* 16 Word Nodes */}
          {EMBEDDING_NODES.map((n) => {
            const isSelected = n.id === pickA || n.id === pickB;
            const isAnalogyHit = n.id === analogyRes.bestMatch.id;
            const color = CLUSTER_META[n.cluster].color;
            return (
              <g
                key={n.id}
                onClick={() => handleNodeClick(n.id)}
                className="cursor-pointer"
              >
                {isAnalogyHit && (
                  <circle
                    cx={n.x}
                    cy={n.y}
                    r={18}
                    fill="none"
                    stroke="#fbbf24"
                    strokeWidth="2"
                    strokeDasharray="3 2"
                  />
                )}
                <circle
                  cx={n.x}
                  cy={n.y}
                  r={isSelected ? 12 : 9}
                  fill={isSelected ? color : '#0f172a'}
                  stroke={color}
                  strokeWidth={isSelected ? 2.5 : 1.8}
                />
                <text
                  x={n.x}
                  y={n.y - 14}
                  textAnchor="middle"
                  fill={isSelected ? '#fef08a' : '#e2e8f0'}
                  fontSize="10"
                  fontWeight="bold"
                >
                  {n.emoji} {n.label}
                </text>
              </g>
            );
          })}
        </svg>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
          <div className="flex flex-wrap gap-3">
            {Object.values(CLUSTER_META).map((c) => (
              <span key={c.label} style={{ color: c.color }} className="font-bold">
                ● {c.label}
              </span>
            ))}
          </div>
          <span className="text-slate-300">
            {pairSim >= 0.75
              ? '🔥 语义高度亲近（RAG 检索会第一时间一起召回！）'
              : pairSim >= 0.35
              ? '✨ 存在跨领域关联'
              : '❄️ 语义相距甚远（几乎无关）'}
          </span>
        </div>
      </div>

      {/* Real 6D Vector Arithmetic Analogy Calculator */}
      <div className="pixel-panel-dark space-y-2.5 p-3.5">
        <div className="flex items-center gap-1.5 font-black text-amber-300">
          <Sparkles className="h-4 w-4 text-amber-400" />
          <span>🧮 真·高维向量算术魔法（用加减法做语义推理！）</span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {VECTOR_ANALOGY_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setAnalogyId(p.id)}
              className={`px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                analogyId === p.id ? 'pixel-btn-amber' : 'pixel-btn text-slate-300'
              }`}
            >
              {p.title}
            </button>
          ))}
        </div>

        <div className="pixel-panel-emerald space-y-2 p-3">
          <div className="font-mono text-xs font-black text-white">
            {analogyPreset.formulaText} ≈{' '}
            <span className="text-amber-300">
              {analogyRes.bestMatch.emoji} {analogyRes.bestMatch.label}
            </span>{' '}
            (余弦相似度 {(analogyRes.similarity * 100).toFixed(1)}%)
          </div>
          <p className="text-[11px] text-emerald-100">{analogyPreset.plainNote}</p>
          <div className="flex flex-wrap gap-2 font-mono text-[10px] text-slate-300">
            {analogyRes.top3.map((row, idx) => (
              <span key={row.node.id} className="bg-black/40 px-2 py-0.5">
                Top-{idx + 1}: {row.node.emoji}
                {row.node.label} ({(row.similarity * 100).toFixed(1)}%)
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
