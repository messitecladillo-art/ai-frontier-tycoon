import { describe, expect, it } from 'vitest';
import {
  computeSprintAnswerScore,
  drawLightningSprintQuestions,
} from '@/engine/game/arenaBattle';

describe('Wave 21 (v23.0) Features: 60-Second AI Lightning Quiz Sprint Engine', () => {
  it('draws 5 unique quiz questions deterministically with a seed and scales combo scores properly', () => {
    const q1 = drawLightningSprintQuestions(5, 12345);
    const q2 = drawLightningSprintQuestions(5, 12345);
    expect(q1.length).toBe(5);
    expect(new Set(q1.map((q) => q.id)).size).toBe(5);
    expect(q1.map((q) => q.id)).toEqual(q2.map((q) => q.id));

    const s1 = computeSprintAnswerScore(1, 50);
    const s2 = computeSprintAnswerScore(2, 50);
    const s3 = computeSprintAnswerScore(3, 50);
    const s5 = computeSprintAnswerScore(5, 50); // capped at 3x multiplier
    expect(s1).toBe(200);
    expect(s2).toBe(300);
    expect(s3).toBe(400);
    expect(s5).toBe(400);
  });
});
