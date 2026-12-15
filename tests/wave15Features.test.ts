import { describe, expect, it } from 'vitest';
import {
  cosineSimilarityVec,
  EMBEDDING_NODES,
  solveVectorAnalogy,
} from '@/engine/ai/embeddingSim';

describe('Wave 15 (v17.0) Features: Embedding Vector Space & Real 6D Semantic Arithmetic', () => {
  it('places semantically related pairs much closer than unrelated pairs in 6D cosine space', () => {
    const rtx = EMBEDDING_NODES.find((n) => n.id === 'rtx4090')!;
    const vram = EMBEDDING_NODES.find((n) => n.id === 'vram')!;
    const coffee = EMBEDDING_NODES.find((n) => n.id === 'coffee')!;

    const simHardware = cosineSimilarityVec(rtx.vec, vram.vec);
    const simUnrelated = cosineSimilarityVec(rtx.vec, coffee.vec);

    expect(simHardware).toBeGreaterThan(0.95);
    expect(simUnrelated).toBeLessThan(0.2);
  });

  it('solves canonical vector arithmetic analogies (King - Man + Woman = Queen, NVIDIA - GPU + Transformer = DeepSeek)', () => {
    const royal = solveVectorAnalogy('king', 'man', 'woman');
    expect(royal.bestMatch.id).toBe('queen');
    expect(royal.similarity).toBeGreaterThan(0.95);

    const aiCross = solveVectorAnalogy('nvidia', 'rtx4090', 'transformer');
    expect(['deepseek', 'qwen']).toContain(aiCross.bestMatch.id);
    expect(aiCross.similarity).toBeGreaterThan(0.85);
  });
});
