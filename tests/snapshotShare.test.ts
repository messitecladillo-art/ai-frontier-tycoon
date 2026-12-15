import { describe, expect, it } from 'vitest';
import { createInitialGameState } from '@/engine/game/economyEngine';
import {
  buildChallengeShareUrl,
  buildClassroomDeepLinkUrl,
  buildSnapshotFromGameState,
  computeSixAxisComparison,
  CURATED_BENCHMARK_RIVALS,
  decodeChallengeSnapshot,
  encodeChallengeSnapshot,
} from '@/engine/game/snapshotShare';

describe('v39.5 Classroom & Peer Snapshot PK Sharing System', () => {
  it('round-trips a player game snapshot via compact Base64URL token and full GitHub Pages share URL', () => {
    const gs = createInitialGameState('grad', true);
    gs.companyName = '西湖星火智算社';
    gs.week = 7;
    gs.cashRmb = 128_500;
    gs.computeCredits = 920;
    gs.completedLabs.lab0 = true;
    gs.completedLabs.lab1 = true;
    gs.completedLabs.lab3 = true;
    gs.stack.ownedGpuIds = ['gpu-4090-1', 'gpu-a100-1'];
    gs.inspectedExhibitIds = ['exhibit-nvidia-gb200', 'exhibit-deepseek-moe', 'exhibit-mistral-flame'];
    gs.comms.flags.push('antiscam-win');

    const snap = buildSnapshotFromGameState(gs);
    expect(snap.name).toBe('西湖星火智算社');
    expect(snap.labsDone).toBe(3);
    expect(snap.exhibitsDone).toBe(3);
    expect(snap.totalVramGb).toBe(104);
    expect(snap.antiscamWon).toBe(true);

    const token = encodeChallengeSnapshot(snap);
    expect(token.startsWith('AFT1_')).toBe(true);
    expect(token.length).toBeLessThan(260);

    const shareUrl = buildChallengeShareUrl(
      snap,
      'https://messitecladillo-art.github.io/ai-frontier-tycoon/'
    );
    expect(shareUrl).toContain('https://messitecladillo-art.github.io/ai-frontier-tycoon/?challenge=AFT1_');

    const fromToken = decodeChallengeSnapshot(token);
    expect(fromToken.ok).toBe(true);
    if (fromToken.ok) {
      expect(fromToken.snapshot.name).toBe('西湖星火智算社');
      expect(fromToken.snapshot.totalVramGb).toBe(104);
      expect(fromToken.snapshot.antiscamWon).toBe(true);
    }

    const fromUrl = decodeChallengeSnapshot(shareUrl);
    expect(fromUrl.ok).toBe(true);
    if (fromUrl.ok) {
      expect(fromUrl.snapshot.labsDone).toBe(3);
      expect(fromUrl.snapshot.exhibitsDone).toBe(3);
    }
  });

  it('rejects tampered, truncated, or random invalid challenge codes gracefully', () => {
    const valid = encodeChallengeSnapshot(CURATED_BENCHMARK_RIVALS[0]);
    const tampered = valid.slice(0, -1) + (valid.endsWith('0') ? '1' : '0');

    expect(decodeChallengeSnapshot(tampered).ok).toBe(false);
    expect(decodeChallengeSnapshot('AFT1_broken').ok).toBe(false);
    expect(decodeChallengeSnapshot('hello world').ok).toBe(false);
    expect(decodeChallengeSnapshot('').ok).toBe(false);
  });

  it('computes 6-axis comparison verdicts against curated benchmark rivals and builds teacher deep-links', () => {
    expect(CURATED_BENCHMARK_RIVALS.length).toBe(4);
    const fresh = buildSnapshotFromGameState(createInitialGameState('grad', true));
    const vsTa = computeSixAxisComparison(fresh, CURATED_BENCHMARK_RIVALS[0]);
    expect(vsTa.axes.length).toBe(6);
    expect(vsTa.verdict).toBe('chase');
    expect(vsTa.peerComposite).toBeGreaterThan(vsTa.myComposite);

    const vsSelf = computeSixAxisComparison(CURATED_BENCHMARK_RIVALS[0], CURATED_BENCHMARK_RIVALS[0]);
    expect(vsSelf.verdict).toBe('tie');

    const link = buildClassroomDeepLinkUrl(
      { classroom: true, jump: 'lab3', scene: 'deepseek' },
      'https://messitecladillo-art.github.io/ai-frontier-tycoon/'
    );
    expect(link).toBe(
      'https://messitecladillo-art.github.io/ai-frontier-tycoon/?mode=classroom&jump=lab3&scene=deepseek'
    );
  });
});
