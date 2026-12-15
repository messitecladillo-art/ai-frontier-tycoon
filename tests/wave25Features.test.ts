import { describe, expect, it } from 'vitest';
import { answerTutorQuestionOffline, TUTOR_QUICK_PROMPTS } from '@/engine/ai/companionTutor';
import { createInitialGameState } from '@/engine/game/economyEngine';
import { CODEX_ENTRIES } from '@/engine/game/scenarios';

describe('Wave 25 (v27.0): 30-Entry Complete AI Codex & 10-Pillar Companion Tutor', () => {
  it('reaches 30 unique Codex glossary entries covering all 10 modern AI pillars', () => {
    expect(CODEX_ENTRIES.length).toBe(30);
    const ids = new Set(CODEX_ENTRIES.map((e) => e.id));
    expect(ids.size).toBe(30);

    const requiredIds = [
      'token',
      'hallucination',
      'rag',
      'prompt_engineering',
      'voice_cloning',
      'local_ollama',
      'diffusion_cfg',
      'embedding_cosine',
      'dit_world_model',
      'vram_kvcache',
      'grpo_ttc',
      'mcp_protocol',
    ];
    for (const id of requiredIds) {
      expect(ids.has(id)).toBe(true);
    }
  });

  it('routes all modern AI pillar queries cleanly inside the offline Companion Tutor engine', () => {
    const gs = createInitialGameState('grad', true);
    expect(TUTOR_QUICK_PROMPTS.length).toBe(8);

    const voiceReply = answerTutorQuestionOffline('3秒AI声音克隆诈骗和假视频怎么防？', gs);
    expect(voiceReply.text).toContain('家庭私密暗语');

    const promptReply = answerTutorQuestionOffline('为什么问AI总换来废话？怎么写提示词？', gs);
    expect(promptReply.text).toContain('四步手术法');

    const diffReply = answerTutorQuestionOffline('AI 画图 Diffusion 是拼贴素材吗？', gs);
    expect(diffReply.text).toContain('雪花噪点');

    const embReply = answerTutorQuestionOffline('什么是词向量 Embedding？', gs);
    expect(embReply.text).toContain('余弦');

    const kvReply = answerTutorQuestionOffline('什么是 KV Cache？', gs);
    expect(kvReply.text).toContain('KV Cache');

    const ragReply = answerTutorQuestionOffline('大白话解释什么是 RAG 和幻觉', gs);
    expect(ragReply.text).toMatch(/RAG|幻觉/);
  });
});
