import { GPU_CLUSTERS } from '@/engine/ai/vramScaling';
import { previewWeeklyEconomics } from './economyEngine';
import { computePerfectionReport } from './perfectionTracker';
import type { CareerRoute, GameState, ViewMode, WorldSceneId } from './types';
import { computePlayerValuation } from './virtualMarket';
import { ALL_COMPANIES } from './worldData';

export interface PeerChallengeSnapshot {
  v: 1;
  id: string;
  name: string;
  route: CareerRoute;
  week: number;
  cashRmb: number;
  valuationRmb: number;
  computeCredits: number;
  labsDone: number;
  appsDone: number;
  exhibitsDone: number;
  codexDone: number;
  quizDone: number;
  arenaDone: number;
  achievementsDone: number;
  totalVramGb: number;
  antiscamWon: boolean;
  ownModelName: string | null;
  perfectionPct: number;
  capturedAt: string;
  isPreset?: boolean;
}

export interface ComparisonAxis {
  id: string;
  label: string;
  shortLabel: string;
  mine: number;
  peer: number;
  mineDisplay: string;
  peerDisplay: string;
}

export interface PeerComparisonResult {
  axes: ComparisonAxis[];
  myComposite: number;
  peerComposite: number;
  verdict: 'lead' | 'tie' | 'chase';
  verdictLabel: string;
  highlightTip: string;
}

const PEER_STORAGE_KEY = 'ai-frontier-peer-snapshots-v1';
const PEER_USED_KEY = 'ai-frontier-peer-used-v1';
const MAX_STORED_PEERS = 12;
const PREFIX = 'AFT1_';

function fnv1aHex(input: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0').slice(0, 6);
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  const b64 =
    typeof btoa === 'function'
      ? btoa(bin)
      : Buffer.from(bytes).toString('base64');
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(b64url: string): Uint8Array {
  const padded = b64url.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64url.length + 3) % 4);
  if (typeof atob === 'function') {
    const bin = atob(padded);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  return new Uint8Array(Buffer.from(padded, 'base64'));
}

function clampInt(val: unknown, min: number, max: number, fallback = 0): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function sanitizeLabel(val: unknown, maxLen: number, fallback: string): string {
  const s = String(val ?? '')
    .replace(/[\r\n\t<>]/g, '')
    .trim();
  return s ? s.slice(0, maxLen) : fallback;
}

export function buildSnapshotFromGameState(gs: GameState): PeerChallengeSnapshot {
  const completedLabsCount = Object.values(gs.completedLabs).filter(Boolean).length;
  const preview = previewWeeklyEconomics(gs);
  const valuation = computePlayerValuation({
    weeklyRevenueRmb: preview.revenueRmb,
    cashRmb: gs.cashRmb,
    ownedGpuIds: gs.stack.ownedGpuIds,
    completedTasksCount: gs.completedAppTaskIds.length,
    completedLabsCount,
    reputation: gs.reputation,
    market: gs.market,
  });
  const valuationRmb = valuation.totalValuationRmb;
  const totalVramGb = gs.stack.ownedGpuIds.reduce((sum, gid) => {
    const spec = GPU_CLUSTERS.find((g) => g.id === gid);
    return sum + (spec?.vramGB ?? 0);
  }, 0);
  const perfection = computePerfectionReport(gs);
  const appsDone = ALL_COMPANIES.filter((c) => gs.completedAppTaskIds.includes(c.appTask.id)).length;
  const name = sanitizeLabel(gs.companyName, 22, '算力追梦小窝');
  const today = new Date().toISOString().slice(0, 10);
  const rawId = `${name}-${gs.route}-${gs.week}-${Math.round(valuationRmb)}`;

  return {
    v: 1,
    id: `peer-${fnv1aHex(rawId)}`,
    name,
    route: gs.route === 'enterprise' ? 'enterprise' : 'grad',
    week: clampInt(gs.week, 1, 99, 1),
    cashRmb: clampInt(gs.cashRmb, -9_999_999, 999_999_999, 0),
    valuationRmb: clampInt(valuationRmb, 0, 9_999_999_999, 0),
    computeCredits: clampInt(gs.computeCredits, 0, 999_999, 0),
    labsDone: clampInt(completedLabsCount, 0, 6, 0),
    appsDone: clampInt(appsDone, 0, 14, 0),
    exhibitsDone: clampInt((gs.inspectedExhibitIds ?? []).length, 0, 14, 0),
    codexDone: clampInt(gs.unlockedCodexIds.length, 0, 40, 0),
    quizDone: clampInt((gs.answeredQuizIds ?? []).length, 0, 20, 0),
    arenaDone: clampInt((gs.solvedArenaIds ?? []).length, 0, 12, 0),
    achievementsDone: clampInt((gs.unlockedAchievementIds ?? []).length, 0, 40, 0),
    totalVramGb: clampInt(totalVramGb, 0, 4096, 0),
    antiscamWon: (gs.comms?.flags ?? []).includes('antiscam-win'),
    ownModelName: gs.market?.ownModel?.launched
      ? sanitizeLabel(gs.market.ownModel.modelName, 20, '自研旗舰模型')
      : null,
    perfectionPct: clampInt(perfection.totalPct, 0, 100, 0),
    capturedAt: today,
  };
}

/** Compact positional wire payload for super-short QR / WeChat / GitHub Pages URLs */
type CompactTuple = [
  1, // version
  string, // name
  0 | 1, // 0=grad, 1=enterprise
  number, // week
  number, // cashRmb
  number, // valuationRmb
  number, // computeCredits
  number, // labsDone
  number, // appsDone
  number, // exhibitsDone
  number, // codexDone
  number, // quizDone
  number, // arenaDone
  number, // achievementsDone
  number, // totalVramGb
  0 | 1, // antiscamWon
  string, // ownModelName or ''
  number, // perfectionPct
  string, // capturedAt
];

export function encodeChallengeSnapshot(snap: PeerChallengeSnapshot): string {
  const tuple: CompactTuple = [
    1,
    sanitizeLabel(snap.name, 22, '算力小队'),
    snap.route === 'enterprise' ? 1 : 0,
    clampInt(snap.week, 1, 99, 1),
    clampInt(snap.cashRmb, -9_999_999, 999_999_999, 0),
    clampInt(snap.valuationRmb, 0, 9_999_999_999, 0),
    clampInt(snap.computeCredits, 0, 999_999, 0),
    clampInt(snap.labsDone, 0, 6, 0),
    clampInt(snap.appsDone, 0, 14, 0),
    clampInt(snap.exhibitsDone, 0, 14, 0),
    clampInt(snap.codexDone, 0, 40, 0),
    clampInt(snap.quizDone, 0, 20, 0),
    clampInt(snap.arenaDone, 0, 12, 0),
    clampInt(snap.achievementsDone, 0, 40, 0),
    clampInt(snap.totalVramGb, 0, 4096, 0),
    snap.antiscamWon ? 1 : 0,
    snap.ownModelName ? sanitizeLabel(snap.ownModelName, 20, '') : '',
    clampInt(snap.perfectionPct, 0, 100, 0),
    sanitizeLabel(snap.capturedAt, 12, new Date().toISOString().slice(0, 10)),
  ];
  const json = JSON.stringify(tuple);
  const bytes = new TextEncoder().encode(json);
  const payload = bytesToBase64Url(bytes);
  const sig = fnv1aHex(payload);
  return `${PREFIX}${payload}_${sig}`;
}

export function extractChallengeTokenFromInput(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return '';
  if (trimmed.includes('challenge=')) {
    try {
      const url = new URL(trimmed);
      const q = url.searchParams.get('challenge');
      if (q) return q.trim();
    } catch {
      const match = trimmed.match(/challenge=([A-Za-z0-9_-]+)/);
      if (match?.[1]) return match[1].trim();
    }
  }
  return trimmed;
}

export function decodeChallengeSnapshot(
  rawInput: string
): { ok: true; snapshot: PeerChallengeSnapshot } | { ok: false; error: string } {
  const token = extractChallengeTokenFromInput(rawInput);
  if (!token.startsWith(PREFIX)) {
    return { ok: false, error: '无效挑战码：请粘贴以 AFT1_ 开头的挑战码或完整 PK 分享链接。' };
  }
  const body = token.slice(PREFIX.length);
  const sepIdx = body.lastIndexOf('_');
  if (sepIdx <= 0) {
    return { ok: false, error: '挑战码格式不完整，可能被聊天软件截断，请重新复制。' };
  }
  const payload = body.slice(0, sepIdx);
  const sig = body.slice(sepIdx + 1);
  if (fnv1aHex(payload) !== sig) {
    return { ok: false, error: '挑战码校验失败：内容已被修改或缺少字符。' };
  }
  try {
    const bytes = base64UrlToBytes(payload);
    const json = new TextDecoder().decode(bytes);
    const arr = JSON.parse(json) as unknown[];
    if (!Array.isArray(arr) || arr.length < 19 || arr[0] !== 1) {
      return { ok: false, error: '不支持的挑战码版本或字段缺失。' };
    }
    const name = sanitizeLabel(arr[1], 22, '神秘挑战者');
    const route: CareerRoute = arr[2] === 1 ? 'enterprise' : 'grad';
    const week = clampInt(arr[3], 1, 99, 1);
    const valuationRmb = clampInt(arr[5], 0, 9_999_999_999, 0);
    const snap: PeerChallengeSnapshot = {
      v: 1,
      id: `peer-${fnv1aHex(payload)}`,
      name,
      route,
      week,
      cashRmb: clampInt(arr[4], -9_999_999, 999_999_999, 0),
      valuationRmb,
      computeCredits: clampInt(arr[6], 0, 999_999, 0),
      labsDone: clampInt(arr[7], 0, 6, 0),
      appsDone: clampInt(arr[8], 0, 14, 0),
      exhibitsDone: clampInt(arr[9], 0, 14, 0),
      codexDone: clampInt(arr[10], 0, 40, 0),
      quizDone: clampInt(arr[11], 0, 20, 0),
      arenaDone: clampInt(arr[12], 0, 12, 0),
      achievementsDone: clampInt(arr[13], 0, 40, 0),
      totalVramGb: clampInt(arr[14], 0, 4096, 0),
      antiscamWon: arr[15] === 1,
      ownModelName: arr[16] ? sanitizeLabel(arr[16], 20, '') : null,
      perfectionPct: clampInt(arr[17], 0, 100, 0),
      capturedAt: sanitizeLabel(arr[18], 12, '2026-01-01'),
    };
    return { ok: true, snapshot: snap };
  } catch {
    return { ok: false, error: '挑战码解码失败，请确认完整粘贴无多余文字。' };
  }
}

export function buildChallengeShareUrl(snap: PeerChallengeSnapshot, baseHref?: string): string {
  const token = encodeChallengeSnapshot(snap);
  const href =
    baseHref ??
    (typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : 'https://messitecladillo-art.github.io/ai-frontier-tycoon/');
  const url = new URL(href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('challenge', token);
  return url.toString();
}

export function buildClassroomDeepLinkUrl(
  options: { classroom?: boolean; jump?: ViewMode; scene?: WorldSceneId },
  baseHref?: string
): string {
  const href =
    baseHref ??
    (typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : 'https://messitecladillo-art.github.io/ai-frontier-tycoon/');
  const url = new URL(href);
  url.search = '';
  url.hash = '';
  if (options.classroom !== false) url.searchParams.set('mode', 'classroom');
  if (options.jump && options.jump !== 'world') url.searchParams.set('jump', options.jump);
  if (options.scene && options.scene !== 'home') url.searchParams.set('scene', options.scene);
  return url.toString();
}

export function formatShortRmb(n: number): string {
  if (Math.abs(n) >= 1_000_000) return `¥${(n / 1_000_000).toFixed(2)}M`;
  if (Math.abs(n) >= 10_000) return `¥${(n / 10_000).toFixed(1)}万`;
  return `¥${Math.round(n).toLocaleString()}`;
}

export function computeSixAxisComparison(
  mine: PeerChallengeSnapshot,
  peer: PeerChallengeSnapshot
): PeerComparisonResult {
  const valScore = (v: number) => Math.min(100, Math.round((Math.log10(Math.max(10_000, v)) - 4) * 33));
  const vramScore = (gb: number, credits: number) =>
    Math.min(100, Math.round(Math.min(70, (gb / 160) * 70) + Math.min(30, (credits / 1500) * 30)));
  const literacyScore = (s: PeerChallengeSnapshot) =>
    Math.min(
      100,
      Math.round(
        (s.quizDone / 20) * 50 + (Math.min(30, s.codexDone) / 30) * 35 + (s.antiscamWon ? 15 : 0)
      )
    );
  const exploreScore = (s: PeerChallengeSnapshot) =>
    Math.min(100, Math.round(((s.appsDone + s.exhibitsDone) / 28) * 100));

  const axes: ComparisonAxis[] = [
    {
      id: 'labs',
      label: 'CS336 原理实验台',
      shortLabel: 'CS336原理',
      mine: Math.round((mine.labsDone / 6) * 100),
      peer: Math.round((peer.labsDone / 6) * 100),
      mineDisplay: `${mine.labsDone}/6 台`,
      peerDisplay: `${peer.labsDone}/6 台`,
    },
    {
      id: 'literacy',
      label: 'AI 科普 & 反诈力',
      shortLabel: '科普反诈',
      mine: literacyScore(mine),
      peer: literacyScore(peer),
      mineDisplay: `${mine.quizDone}题 · ${mine.antiscamWon ? '反诈✓' : '待防诈'}`,
      peerDisplay: `${peer.quizDone}题 · ${peer.antiscamWon ? '反诈✓' : '待防诈'}`,
    },
    {
      id: 'explore',
      label: '14 巨头博物探索',
      shortLabel: '总部博物',
      mine: exploreScore(mine),
      peer: exploreScore(peer),
      mineDisplay: `${mine.appsDone}委托 · ${mine.exhibitsDone}展品`,
      peerDisplay: `${peer.appsDone}委托 · ${peer.exhibitsDone}展品`,
    },
    {
      id: 'compute',
      label: '算力基建 & 显存',
      shortLabel: '算力显存',
      mine: vramScore(mine.totalVramGb, mine.computeCredits),
      peer: vramScore(peer.totalVramGb, peer.computeCredits),
      mineDisplay: `${mine.totalVramGb}GB · ${mine.computeCredits}⚡`,
      peerDisplay: `${peer.totalVramGb}GB · ${peer.computeCredits}⚡`,
    },
    {
      id: 'valuation',
      label: '商业估值 & 资本',
      shortLabel: '商业估值',
      mine: valScore(mine.valuationRmb),
      peer: valScore(peer.valuationRmb),
      mineDisplay: formatShortRmb(mine.valuationRmb),
      peerDisplay: formatShortRmb(peer.valuationRmb),
    },
    {
      id: 'perfection',
      label: '全维度完美度',
      shortLabel: '全维完美',
      mine: mine.perfectionPct,
      peer: peer.perfectionPct,
      mineDisplay: `${mine.perfectionPct}%`,
      peerDisplay: `${peer.perfectionPct}%`,
    },
  ];

  const myComposite = Math.round(axes.reduce((s, a) => s + a.mine, 0) / axes.length);
  const peerComposite = Math.round(axes.reduce((s, a) => s + a.peer, 0) / axes.length);
  const diff = myComposite - peerComposite;

  const weakestGap = [...axes].sort((a, b) => a.mine - a.peer - (b.mine - b.peer))[0];
  const strongestLead = [...axes].sort((a, b) => b.mine - b.peer - (a.mine - a.peer))[0];

  if (diff >= 5) {
    return {
      axes,
      myComposite,
      peerComposite,
      verdict: 'lead',
      verdictLabel: `🏆 综合领先 +${diff} 分`,
      highlightTip: `你在「${strongestLead.label}」优势明显，把链接发回群里发起反挑战吧！`,
    };
  }
  if (diff <= -5) {
    return {
      axes,
      myComposite,
      peerComposite,
      verdict: 'chase',
      verdictLabel: `🔥 距离反超仅差 ${Math.abs(diff)} 分`,
      highlightTip: `优先补强「${weakestGap.label}」（对方 ${weakestGap.peerDisplay}），两周内即可实现弯道超车！`,
    };
  }
  return {
    axes,
    myComposite,
    peerComposite,
    verdict: 'tie',
    verdictLabel: '⚔️ 旗鼓相当 · 巅峰对决',
    highlightTip: `双方实力咬得很紧！拿下「${weakestGap.label}」就能锁定胜局。`,
  };
}

export const CURATED_BENCHMARK_RIVALS: PeerChallengeSnapshot[] = [
  {
    v: 1,
    id: 'preset-cs336-ta',
    name: '斯坦福 CS336 助教·Alex',
    route: 'grad',
    week: 8,
    cashRmb: 168_000,
    valuationRmb: 1_250_000,
    computeCredits: 1120,
    labsDone: 6,
    appsDone: 10,
    exhibitsDone: 12,
    codexDone: 26,
    quizDone: 16,
    arenaDone: 6,
    achievementsDone: 18,
    totalVramGb: 104,
    antiscamWon: true,
    ownModelName: 'NanoCS-7B',
    perfectionPct: 72,
    capturedAt: '2026-12-01',
    isPreset: true,
  },
  {
    v: 1,
    id: 'preset-hangzhou-quant',
    name: '西湖量化极客·林舟',
    route: 'grad',
    week: 6,
    cashRmb: 86_000,
    valuationRmb: 680_000,
    computeCredits: 840,
    labsDone: 4,
    appsDone: 8,
    exhibitsDone: 9,
    codexDone: 19,
    quizDone: 12,
    arenaDone: 5,
    achievementsDone: 13,
    totalVramGb: 48,
    antiscamWon: true,
    ownModelName: null,
    perfectionPct: 51,
    capturedAt: '2026-12-05',
    isPreset: true,
  },
  {
    v: 1,
    id: 'preset-antiscam-mentor',
    name: '全民反诈科普官·知微',
    route: 'grad',
    week: 5,
    cashRmb: 42_000,
    valuationRmb: 340_000,
    computeCredits: 620,
    labsDone: 2,
    appsDone: 7,
    exhibitsDone: 14,
    codexDone: 28,
    quizDone: 20,
    arenaDone: 7,
    achievementsDone: 15,
    totalVramGb: 24,
    antiscamWon: true,
    ownModelName: null,
    perfectionPct: 58,
    capturedAt: '2026-12-08',
    isPreset: true,
  },
  {
    v: 1,
    id: 'preset-unicorn-elena',
    name: '硅谷独角兽合伙人·Elena',
    route: 'enterprise',
    week: 11,
    cashRmb: 1_850_000,
    valuationRmb: 14_800_000,
    computeCredits: 1850,
    labsDone: 5,
    appsDone: 14,
    exhibitsDone: 11,
    codexDone: 24,
    quizDone: 14,
    arenaDone: 8,
    achievementsDone: 23,
    totalVramGb: 240,
    antiscamWon: true,
    ownModelName: 'Aurora-MoE-70B',
    perfectionPct: 86,
    capturedAt: '2026-12-12',
    isPreset: true,
  },
];

export function loadImportedPeerSnapshots(): PeerChallengeSnapshot[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(PEER_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is PeerChallengeSnapshot => Boolean(item && item.v === 1 && item.id));
  } catch {
    return [];
  }
}

export function saveImportedPeerSnapshot(snap: PeerChallengeSnapshot): PeerChallengeSnapshot[] {
  const existing = loadImportedPeerSnapshots().filter((p) => p.id !== snap.id);
  const next = [{ ...snap, isPreset: false }, ...existing].slice(0, MAX_STORED_PEERS);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(PEER_STORAGE_KEY, JSON.stringify(next));
      window.localStorage.setItem(PEER_USED_KEY, '1');
    } catch {
      // ignore storage quota errors
    }
  }
  return next;
}

export function removeImportedPeerSnapshot(id: string): PeerChallengeSnapshot[] {
  const next = loadImportedPeerSnapshots().filter((p) => p.id !== id);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(PEER_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }
  return next;
}

export function markPeerChallengeUsed(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PEER_USED_KEY, '1');
  } catch {
    // ignore
  }
}

export function hasUsedPeerChallenge(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(PEER_USED_KEY) === '1';
  } catch {
    return false;
  }
}
