import { describe, expect, it } from 'vitest';
import {
  RAW_CORPUS_DOCUMENTS,
  retrieveMiniRagTopK,
  type RawCorpusDoc,
} from '@/engine/ai/dataPipeline';
import { STORY_CUTSCENES } from '@/engine/game/storyData';

describe('Wave 12 (v14.0) Features: Custom Mini-RAG Document Injection & Cutscene Cinema Integrity', () => {
  it('ranks player-injected custom private documents as Top-1 when queried in Mini-RAG', () => {
    const customDoc: RawCorpusDoc = {
      id: 'custom-policy-99',
      source: '📌 你注入的私有文档',
      domain: 'business',
      text: '本公司周五下午四点提供免费现磨手冲咖啡与橘猫图灵撸猫福利，全体研发同学均可参加。',
      flag: 'clean',
    };
    const hits = retrieveMiniRagTopK(
      '请问周五下午免费手冲咖啡和橘猫图灵福利几点开始？',
      [customDoc, ...RAW_CORPUS_DOCUMENTS],
      3
    );
    expect(hits.length).toBeGreaterThan(0);
    expect(hits[0].doc.id).toBe('custom-policy-99');
    expect(hits[0].similarity).toBeGreaterThan(0.25);
  });

  it('validates all 6 To-the-Moon choreographed story cutscenes have valid beats and actors', () => {
    const ids = Object.keys(STORY_CUTSCENES);
    expect(ids.length).toBeGreaterThanOrEqual(6);
    for (const id of ids) {
      const sc = STORY_CUTSCENES[id];
      expect(sc.beats.length).toBeGreaterThan(0);
      for (const b of sc.beats) {
        expect(b.text.length).toBeGreaterThan(0);
        expect(b.actors.length).toBeGreaterThan(0);
      }
    }
  });
});
