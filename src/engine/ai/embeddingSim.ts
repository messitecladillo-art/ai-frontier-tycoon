export type SemanticCluster = 'compute' | 'ai_model' | 'royalty' | 'daily_life';

export interface WordEmbeddingNode {
  id: string;
  label: string;
  emoji: string;
  cluster: SemanticCluster;
  // 2D projected coordinates inside 560x260 SVG canvas
  x: number;
  y: number;
  // 6D interpretable semantic feature vector:
  // [tech_ai, hardware_silicon, open_software, royalty_rank, female_gender, cozy_daily]
  vec: [number, number, number, number, number, number];
}

export interface VectorAnalogyPreset {
  id: string;
  title: string;
  aId: string;
  bId: string;
  cId: string;
  formulaText: string;
  plainNote: string;
}

export const CLUSTER_META: Record<SemanticCluster, { label: string; color: string }> = {
  compute: { label: '🟢 算力与芯片簇', color: '#84cc16' },
  ai_model: { label: '🔵 大模型与算法簇', color: '#38bdf8' },
  royalty: { label: '👑 经典语言类比簇', color: '#f59e0b' },
  daily_life: { label: '☕ 日常生活簇', color: '#f472b6' },
};

export const EMBEDDING_NODES: WordEmbeddingNode[] = [
  // Compute & Hardware Cluster (top-left)
  { id: 'nvidia', label: 'NVIDIA', emoji: '🟢', cluster: 'compute', x: 105, y: 58, vec: [0.9, 1.0, 0.2, 0.2, 0.0, 0.0] },
  { id: 'rtx4090', label: 'RTX 4090', emoji: '🎮', cluster: 'compute', x: 78, y: 112, vec: [0.85, 0.98, 0.15, 0.0, 0.0, 0.1] },
  { id: 'vram', label: '显存 VRAM', emoji: '🧊', cluster: 'compute', x: 158, y: 102, vec: [0.85, 0.92, 0.25, 0.0, 0.0, 0.0] },
  { id: 'datacenter', label: '液冷机房', emoji: '🏢', cluster: 'compute', x: 145, y: 155, vec: [0.82, 0.9, 0.2, 0.1, 0.0, 0.1] },

  // AI Models & Algorithms Cluster (top-right)
  { id: 'deepseek', label: 'DeepSeek', emoji: '🐋', cluster: 'ai_model', x: 350, y: 55, vec: [0.96, 0.25, 0.98, 0.2, 0.0, 0.0] },
  { id: 'qwen', label: '通义千问', emoji: '✨', cluster: 'ai_model', x: 432, y: 72, vec: [0.95, 0.22, 0.95, 0.15, 0.0, 0.05] },
  { id: 'transformer', label: 'Transformer', emoji: '⚡', cluster: 'ai_model', x: 325, y: 112, vec: [0.98, 0.3, 0.88, 0.1, 0.0, 0.0] },
  { id: 'rag', label: 'RAG 知识库', emoji: '🔎', cluster: 'ai_model', x: 455, y: 128, vec: [0.9, 0.15, 0.85, 0.0, 0.0, 0.2] },

  // Classic Royalty & Gender Analogy Cluster (bottom-left)
  { id: 'king', label: '国王', emoji: '👑', cluster: 'royalty', x: 96, y: 205, vec: [0.0, 0.0, 0.0, 0.95, -0.8, 0.1] },
  { id: 'queen', label: '女王', emoji: '👸', cluster: 'royalty', x: 202, y: 205, vec: [0.0, 0.0, 0.0, 0.95, 0.85, 0.1] },
  { id: 'man', label: '男人', emoji: '👨', cluster: 'royalty', x: 96, y: 245, vec: [0.0, 0.0, 0.0, 0.1, -0.8, 0.2] },
  { id: 'woman', label: '女人', emoji: '👩', cluster: 'royalty', x: 202, y: 245, vec: [0.0, 0.0, 0.0, 0.1, 0.85, 0.2] },

  // Cozy Daily Life Cluster (bottom-right)
  { id: 'coffee', label: '手冲咖啡', emoji: '☕', cluster: 'daily_life', x: 356, y: 196, vec: [0.05, 0.0, 0.0, 0.0, 0.0, 0.98] },
  { id: 'cat', label: '橘猫图灵', emoji: '🐱', cluster: 'daily_life', x: 462, y: 190, vec: [0.1, 0.0, 0.0, 0.0, 0.1, 0.95] },
  { id: 'tea', label: '龙井绿茶', emoji: '🍵', cluster: 'daily_life', x: 382, y: 242, vec: [0.02, 0.0, 0.0, 0.0, 0.0, 0.96] },
  { id: 'studio', label: '极客小窝', emoji: '🏡', cluster: 'daily_life', x: 486, y: 238, vec: [0.45, 0.35, 0.35, 0.0, 0.0, 0.88] },
];

export const VECTOR_ANALOGY_PRESETS: VectorAnalogyPreset[] = [
  {
    id: 'king_queen',
    title: '👑 教科书级经典：国王 - 男人 + 女人 = ？',
    aId: 'king',
    bId: 'man',
    cId: 'woman',
    formulaText: 'vec(国王) - vec(男人) + vec(女人)',
    plainNote: '减掉“男性方向”、加上“女性方向”，向量箭头竟精准落到「女王」身上！',
  },
  {
    id: 'nvda_deepseek',
    title: '🐋 算力跨界类比：NVIDIA - 显卡 + 开源架构 = ？',
    aId: 'nvidia',
    bId: 'rtx4090',
    cId: 'transformer',
    formulaText: 'vec(NVIDIA) - vec(RTX 4090) + vec(Transformer)',
    plainNote: '把硬件属性置换成大模型算法属性，语义向量立刻指向开源先锋「DeepSeek」！',
  },
  {
    id: 'coffee_studio',
    title: '🏡 生活+科技融合：手冲咖啡 + 显卡 ≈ ？',
    aId: 'coffee',
    bId: 'tea',
    cId: 'vram',
    formulaText: 'vec(手冲咖啡) - vec(龙井绿茶) + vec(显存) ',
    plainNote: '把日常温馨感叠加硬件算力，语义坐标向「极客小窝 / RTX 4090」靠拢！',
  },
];

export function cosineSimilarityVec(a: number[], b: number[]): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  if (denom < 1e-8) return 0;
  return Number((dot / denom).toFixed(3));
}

export function solveVectorAnalogy(
  aId: string,
  bId: string,
  cId: string
): {
  targetVec: number[];
  bestMatch: WordEmbeddingNode;
  similarity: number;
  top3: Array<{ node: WordEmbeddingNode; similarity: number }>;
} {
  const a = EMBEDDING_NODES.find((n) => n.id === aId) ?? EMBEDDING_NODES[0];
  const b = EMBEDDING_NODES.find((n) => n.id === bId) ?? EMBEDDING_NODES[1];
  const c = EMBEDDING_NODES.find((n) => n.id === cId) ?? EMBEDDING_NODES[2];
  const targetVec = a.vec.map((val, i) => val - b.vec[i] + c.vec[i]);

  const ranked = EMBEDDING_NODES.filter((n) => n.id !== a.id && n.id !== b.id && n.id !== c.id)
    .map((node) => ({
      node,
      similarity: cosineSimilarityVec(targetVec, node.vec),
    }))
    .sort((u, v) => v.similarity - u.similarity);

  return {
    targetVec,
    bestMatch: ranked[0].node,
    similarity: ranked[0].similarity,
    top3: ranked.slice(0, 3),
  };
}
