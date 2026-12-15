import React from 'react';
import {
  AudioWaveform,
  Award,
  BookOpen,
  Brain,
  Calculator,
  CheckCircle2,
  Clapperboard,
  Compass,
  Copy,
  Cpu,
  Download,
  History,
  Lock,
  Palette,
  Search,
  Sparkles,
  Target,
  TrendingUp,
  X,
  XCircle,
} from 'lucide-react';
import {
  createBpeTrainer,
  DEFAULT_BPE_CORPUS,
  encodeWithBpe,
  runBpeSteps,
} from '@/engine/ai/bpeEngine';
import { pixelSfx } from '@/engine/audio/pixelSfx';
import {
  exportBlueprintMarkdown,
  REAL_WORLD_BLUEPRINTS,
  type RealWorldPersonaId,
} from '@/engine/game/aiGrowthBlueprint';
import {
  AI_HISTORY_EXHIBITS,
  type AiHistoryExhibit,
} from '@/engine/game/aiHistoryMuseum';
import {
  AI_LITERACY_QUIZ,
  computeAiLiteracyRank,
  type QuizCategory,
} from '@/engine/game/aiLiteracyQuiz';
import {
  compareTwoAiVendors,
  rankModelsForUseCase,
  REAL_WORLD_USE_CASES,
  type RealWorldUseCaseId,
} from '@/engine/game/modelRadar';
import {
  REAL_LIFE_PROMPT_LIBRARY,
  type PromptTemplateCategory,
} from '@/engine/game/promptLibrary';
import { CODEX_ENTRIES } from '@/engine/game/scenarios';
import { ALL_COMPANIES, COMPANY_SCENES } from '@/engine/game/worldData';
import type { CompanyId, GameState, WorldSceneId } from '@/engine/game/types';
import { PixelSpritePortrait } from '@/components/studio/PixelSpritePortrait';

const DiffusionLabPanel = React.lazy(() =>
  import('./DiffusionLabPanel').then((m) => ({ default: m.DiffusionLabPanel }))
);
const EmbeddingSpacePanel = React.lazy(() =>
  import('./EmbeddingSpacePanel').then((m) => ({ default: m.EmbeddingSpacePanel }))
);
const AudioVoiceLabPanel = React.lazy(() =>
  import('./AudioVoiceLabPanel').then((m) => ({ default: m.AudioVoiceLabPanel }))
);
const PromptClinicPanel = React.lazy(() =>
  import('./PromptClinicPanel').then((m) => ({ default: m.PromptClinicPanel }))
);
const VideoWorldLabPanel = React.lazy(() =>
  import('./VideoWorldLabPanel').then((m) => ({ default: m.VideoWorldLabPanel }))
);
const AiTaskRouterPanel = React.lazy(() =>
  import('./AiTaskRouterPanel').then((m) => ({ default: m.AiTaskRouterPanel }))
);

interface CodexDrawerProps {
  open: boolean;
  unlockedIds: string[];
  gameState: GameState;
  onAnswerQuiz: (questionId: string, rewardCredits: number) => { firstTime: boolean };
  onUnlockCodex?: (ids: string[]) => void;
  onJumpScene?: (scene: WorldSceneId) => void;
  onClose: () => void;
}

type HubTab =
  | 'codex'
  | 'quiz'
  | 'selector'
  | 'router'
  | 'tokencalc'
  | 'prompts'
  | 'museum'
  | 'diffusion'
  | 'embedding'
  | 'voice'
  | 'video'
  | 'diploma';

const DEMO_BPE_MERGES = runBpeSteps(createBpeTrainer(DEFAULT_BPE_CORPUS), 24).merges;

const TOKEN_CALC_PRESETS: Array<{ label: string; text: string }> = [
  {
    label: '📄 中文客服工单',
    text: '您好，请问企业版人工智能客服系统年费是多少？支持私有化部署和七天无理由退款吗？我们公司有 30 名客服人员每天处理 2000 条咨询。',
  },
  {
    label: '💻 Python 代码段',
    text: 'def estimate_vram_gb(params_b: float, bits: int = 4) -> float:\n    weights_gb = params_b * (bits / 8)\n    return round(weights_gb * 1.25, 2)',
  },
  {
    label: '📑 长文档合同条款',
    text: '甲方委托乙方基于开源大语言模型与检索增强生成（RAG）技术构建企业内部合规问答系统，所有客户敏感数据均需脱敏处理并在本地显卡显存中完成推理。',
  },
];

const REAL_API_RATES_PER_1M_RMB: Array<{
  name: string;
  tag: string;
  rmbPer1M: number;
  color: string;
}> = [
  { name: '豆包高并发极速版', tag: '国民性价比', rmbPer1M: 2.0, color: '#22d3ee' },
  { name: 'DeepSeek-V3 / MoE', tag: '开源效率之王', rmbPer1M: 4.0, color: '#3b82f6' },
  { name: '阿里通义 Qwen-Plus', tag: '中文全尺寸', rmbPer1M: 6.0, color: '#f59e0b' },
  { name: 'Kimi 长文本引擎', tag: '长上下文专精', rmbPer1M: 12.0, color: '#a855f7' },
  { name: 'OpenAI GPT 旗舰', tag: '综合推理天花板', rmbPer1M: 36.0, color: '#e2e8f0' },
  { name: 'Claude 旗舰代码版', tag: '安全与代码标杆', rmbPer1M: 48.0, color: '#fb923c' },
];

const TOKEN_CHIP_COLORS = [
  'bg-cyan-950/90 border-cyan-500/50 text-cyan-200',
  'bg-amber-950/90 border-amber-500/50 text-amber-200',
  'bg-emerald-950/90 border-emerald-500/50 text-emerald-200',
  'bg-violet-950/90 border-violet-500/50 text-violet-200',
  'bg-rose-950/90 border-rose-500/50 text-rose-200',
];

export const CodexDrawer: React.FC<CodexDrawerProps> = ({
  open,
  unlockedIds,
  gameState,
  onAnswerQuiz,
  onUnlockCodex,
  onJumpScene,
  onClose,
}) => {
  const [hubTab, setHubTab] = React.useState<HubTab>('codex');
  const [filterTier, setFilterTier] = React.useState<'ALL' | '应用层必懂' | '原理层深潜'>('ALL');
  const [codexQuery, setCodexQuery] = React.useState('');
  const [quizCat, setQuizCat] = React.useState<'ALL' | QuizCategory>('ALL');
  const [useCaseId, setUseCaseId] = React.useState<RealWorldUseCaseId>('everyday_family');
  const [vsA, setVsA] = React.useState<CompanyId>('deepseek');
  const [vsB, setVsB] = React.useState<CompanyId>('anthropic');
  const [tokenSampleText, setTokenSampleText] = React.useState(TOKEN_CALC_PRESETS[0].text);
  const [callVolume, setCallVolume] = React.useState(10000);
  const [promptCat, setPromptCat] = React.useState<'ALL' | PromptTemplateCategory>('ALL');
  const [museumEra, setMuseumEra] = React.useState<'ALL' | AiHistoryExhibit['era']>('ALL');
  const [copiedPromptId, setCopiedPromptId] = React.useState<string | null>(null);
  const [pickedByQ, setPickedByQ] = React.useState<Record<string, number>>({});
  const [personaId, setPersonaId] = React.useState<RealWorldPersonaId>('student');
  const [flashcardMode, setFlashcardMode] = React.useState(false);
  const [flashIdx, setFlashIdx] = React.useState(0);
  const [flashFlipped, setFlashFlipped] = React.useState(false);
  const [masteredFlashIds, setMasteredFlashIds] = React.useState<string[]>([]);
  const [copiedBlueprint, setCopiedBlueprint] = React.useState(false);
  const [copied, setCopied] = React.useState(false);
  const diplomaCanvasRef = React.useRef<HTMLCanvasElement | null>(null);

  const rank = computeAiLiteracyRank(gameState);
  const answeredIds = gameState.answeredQuizIds ?? [];
  const completedLabsCount = Object.values(gameState.completedLabs).filter(Boolean).length;

  // Wave 27: Close CodexDrawer cleanly on Escape key (unless typing inside search/input)
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  // Wave 26: Auto-unlock matching modern AI pillar Codex entries whenever exploring interactive tabs!
  React.useEffect(() => {
    if (!open || !onUnlockCodex) return;
    const tabUnlockMap: Partial<Record<HubTab, string[]>> = {
      selector: ['deepseek_moe', 'multimodal'],
      tokencalc: ['token', 'unit_economics'],
      prompts: ['prompt_engineering'],
      diffusion: ['diffusion_cfg'],
      embedding: ['embedding_cosine', 'rag'],
      voice: ['voice_cloning'],
      video: ['dit_world_model'],
    };
    const toUnlock = tabUnlockMap[hubTab];
    if (toUnlock && toUnlock.some((id) => !unlockedIds.includes(id))) {
      onUnlockCodex(toUnlock);
    }
  }, [open, hubTab, onUnlockCodex, unlockedIds]);

  // Render crisp handcrafted Pixel AI Literacy Diploma onto Canvas whenever diploma tab is active
  React.useEffect(() => {
    if (!open || hubTab !== 'diploma') return;
    const canvas = diplomaCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 960;
    const H = 540;
    ctx.imageSmoothingEnabled = false;

    // Deep starry parchment-midnight background
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, '#0b1024');
    grad.addColorStop(0.55, '#131b38');
    grad.addColorStop(1, '#0c1328');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Subtle pixel stars
    ctx.fillStyle = 'rgba(254, 240, 138, 0.45)';
    for (let i = 0; i < 42; i++) {
      const sx = (i * 113 + 31) % W;
      const sy = (i * 67 + 19) % H;
      ctx.fillRect(sx, sy, i % 3 === 0 ? 3 : 2, i % 3 === 0 ? 3 : 2);
    }

    // Ornate double pixel border
    ctx.strokeStyle = rank.accentColor;
    ctx.lineWidth = 6;
    ctx.strokeRect(18, 18, W - 36, H - 36);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(30, 30, W - 60, H - 60);

    // Corner pixel diamonds
    [
      [30, 30],
      [W - 30, 30],
      [30, H - 30],
      [W - 30, H - 30],
    ].forEach(([cx, cy]) => {
      ctx.fillStyle = rank.accentColor;
      ctx.fillRect(cx - 6, cy - 6, 12, 12);
    });

    // Header badge
    ctx.textAlign = 'center';
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 16px "FusionPixelZH", monospace';
    ctx.fillText('TOKEN & SILICON PIXEL RPG // AI LITERACY CERTIFICATE', W / 2, 74);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px "FusionPixelZH", "Noto Sans SC", sans-serif';
    ctx.fillText('《算力纪元》AI 全栈认知通关荣誉证书', W / 2, 122);

    // Recipient
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 16px "FusionPixelZH", "Noto Sans SC", sans-serif';
    ctx.fillText('兹授予工作室 / 探索者', W / 2, 168);

    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 30px "FusionPixelZH", "Noto Sans SC", sans-serif';
    ctx.fillText(`「 ${gameState.companyName} 」`, W / 2, 210);

    // Rank Ribbon
    ctx.fillStyle = `${rank.accentColor}26`;
    ctx.fillRect(W / 2 - 260, 232, 520, 48);
    ctx.strokeStyle = rank.accentColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(W / 2 - 260, 232, 520, 48);
    ctx.fillStyle = rank.accentColor;
    ctx.font = 'bold 20px "FusionPixelZH", "Noto Sans SC", sans-serif';
    ctx.fillText(`★ ${rank.badge} · ${rank.title} (${rank.score}/100) ★`, W / 2, 263);

    // 4 Stat Pillars
    const stats = [
      { label: '点亮 AI 词条', val: `${unlockedIds.length} / ${CODEX_ENTRIES.length}`, color: '#38bdf8' },
      { label: '防坑测验答对', val: `${answeredIds.length} / ${AI_LITERACY_QUIZ.length}`, color: '#34d399' },
      { label: 'CS336 原理台', val: `${completedLabsCount} / 6`, color: '#c084fc' },
      { label: '大厂信物收集', val: `${gameState.unlockedMementos.length} / 14`, color: '#fbbf24' },
    ];
    stats.forEach((st, i) => {
      const boxW = 196;
      const gap = 18;
      const startX = (W - (boxW * 4 + gap * 3)) / 2;
      const bx = startX + i * (boxW + gap);
      const by = 308;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.fillRect(bx, by, boxW, 82);
      ctx.strokeStyle = `${st.color}88`;
      ctx.lineWidth = 2;
      ctx.strokeRect(bx, by, boxW, 82);
      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 13px "FusionPixelZH", "Noto Sans SC", sans-serif';
      ctx.fillText(st.label, bx + boxW / 2, by + 28);
      ctx.fillStyle = st.color;
      ctx.font = 'bold 24px "FusionPixelZH", monospace';
      ctx.fillText(st.val, bx + boxW / 2, by + 62);
    });

    // Footer quote & metadata
    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 15px "FusionPixelZH", "Noto Sans SC", sans-serif';
    ctx.fillText(
      '“AI 本不该是少数精英的魔法黑盒——它只是数学、算力与人类智慧搭出的温暖积木。”',
      W / 2,
      442
    );

    ctx.fillStyle = '#64748b';
    ctx.font = '13px "FusionPixelZH", monospace';
    const arenaStr = gameState.market.ownModel.launched
      ? `第 15 大厂商已发布 (${gameState.market.ownModel.modelName} · Arena #${gameState.market.ownModel.arenaRank})`
      : `探索进度：第 ${gameState.week} 周 · 账面现金 ¥${gameState.cashRmb.toLocaleString()}`;
    ctx.fillText(`${arenaStr}  |  签发日期：${new Date().toISOString().slice(0, 10)}`, W / 2, 482);
  }, [open, hubTab, gameState, rank, unlockedIds.length, answeredIds.length, completedLabsCount]);

  if (!open) return null;

  const entries = CODEX_ENTRIES.filter((e) => {
    if (filterTier !== 'ALL' && e.tier !== filterTier) return false;
    const q = codexQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      e.term.toLowerCase().includes(q) ||
      e.enTerm.toLowerCase().includes(q) ||
      e.plainSummary.toLowerCase().includes(q) ||
      e.deepPrinciple.toLowerCase().includes(q) ||
      e.cs336Tag.toLowerCase().includes(q)
    );
  });
  const quizList = AI_LITERACY_QUIZ.filter((q) => quizCat === 'ALL' || q.category === quizCat);

  const buildMarkdownNotes = () => {
    const unlocked = CODEX_ENTRIES.filter((e) => unlockedIds.includes(e.id));
    const lines = [
      '# 《算力纪元：AI 全球智算漫游记》个人 AI 学习笔记',
      `> 当前 AI 认知段位：${rank.badge} · ${rank.title} (${rank.score}/100)`,
      `> 已解锁 ${unlocked.length} / ${CODEX_ENTRIES.length} 个核心 AI 词条 · 答对 ${answeredIds.length} / ${AI_LITERACY_QUIZ.length} 道防坑实战题`,
      '',
      ...unlocked.flatMap((e) => [
        `## ${e.term} (${e.enTerm}) · [${e.tier} | ${e.cs336Tag}]`,
        `- **30秒人话**：${e.plainSummary}`,
        `- **底层原理**：${e.deepPrinciple}`,
        `- **赚钱与实战价值**：${e.businessImpact}`,
        '',
      ]),
    ];
    return lines.join('\n');
  };

  const handleCopyNotes = () => {
    navigator.clipboard?.writeText(buildMarkdownNotes());
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadNotes = () => {
    const blob = new Blob([buildMarkdownNotes()], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'my-ai-study-notes.md';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadDiploma = () => {
    const canvas = diplomaCanvasRef.current;
    if (!canvas) return;
    pixelSfx.cameraShutter();
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `ai-frontier-diploma-lv${rank.level}.png`;
    a.click();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-xs">
      <div className="pixel-panel flex h-full w-full max-w-2xl flex-col border-y-0 border-r-0">
        {/* Header + AI Literacy Rank Meter */}
        <div className="border-b-2 border-[#2a355c] bg-[#101426] p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <BookOpen className="h-5 w-5 text-amber-400" />
              <div>
                <h2 className="text-base font-black text-white">
                  AI 认知普及中心 · 百科 × 防坑闯关 × 像素证书
                </h2>
                <p className="text-xs text-slate-400">
                  当前段位：<span style={{ color: rank.accentColor }} className="font-black">{rank.badge} · {rank.title}</span> ({rank.score}/100)
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="pixel-btn p-1.5 text-slate-300 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* 3-Tab Switcher */}
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setHubTab('codex')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-black cursor-pointer ${
                hubTab === 'codex' ? 'pixel-btn-cyan' : 'pixel-btn text-slate-300'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>AI 图鉴 ({unlockedIds.length}/{CODEX_ENTRIES.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setHubTab('quiz')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-black cursor-pointer ${
                hubTab === 'quiz' ? 'pixel-btn-emerald' : 'pixel-btn text-slate-300'
              }`}
            >
              <Brain className="h-3.5 w-3.5" />
              <span>防坑闯关 ({answeredIds.length}/{AI_LITERACY_QUIZ.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setHubTab('selector')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-black cursor-pointer ${
                hubTab === 'selector' ? 'pixel-btn-cyan' : 'pixel-btn text-slate-300'
              }`}
            >
              <Compass className="h-3.5 w-3.5" />
              <span>14 大模型选型</span>
            </button>
            <button
              type="button"
              onClick={() => setHubTab('router')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-black cursor-pointer ${
                hubTab === 'router' ? 'pixel-btn-amber' : 'pixel-btn text-slate-300'
              }`}
            >
              <Target className="h-3.5 w-3.5" />
              <span>🎯 场景实战派单</span>
            </button>
            <button
              type="button"
              onClick={() => setHubTab('tokencalc')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-black cursor-pointer ${
                hubTab === 'tokencalc' ? 'pixel-btn-emerald' : 'pixel-btn text-slate-300'
              }`}
            >
              <Calculator className="h-3.5 w-3.5" />
              <span>Token 账单透视</span>
            </button>
            <button
              type="button"
              onClick={() => setHubTab('prompts')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-black cursor-pointer ${
                hubTab === 'prompts' ? 'pixel-btn-cyan' : 'pixel-btn text-slate-300'
              }`}
            >
              <Copy className="h-3.5 w-3.5" />
              <span>提示词急诊室 & 12 模板</span>
            </button>
            <button
              type="button"
              onClick={() => setHubTab('museum')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-black cursor-pointer ${
                hubTab === 'museum' ? 'pixel-btn-amber' : 'pixel-btn text-slate-300'
              }`}
            >
              <History className="h-3.5 w-3.5" />
              <span>AI 简史馆 (1950→2026)</span>
            </button>
            <button
              type="button"
              onClick={() => setHubTab('diffusion')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-black cursor-pointer ${
                hubTab === 'diffusion' ? 'pixel-btn-cyan' : 'pixel-btn text-slate-300'
              }`}
            >
              <Palette className="h-3.5 w-3.5" />
              <span>AI 画图原理 (Diffusion)</span>
            </button>
            <button
              type="button"
              onClick={() => setHubTab('embedding')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-black cursor-pointer ${
                hubTab === 'embedding' ? 'pixel-btn-emerald' : 'pixel-btn text-slate-300'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>词向量空间 (Embedding)</span>
            </button>
            <button
              type="button"
              onClick={() => setHubTab('voice')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-black cursor-pointer ${
                hubTab === 'voice' ? 'pixel-btn-cyan' : 'pixel-btn text-slate-300'
              }`}
            >
              <AudioWaveform className="h-3.5 w-3.5" />
              <span>语音与防诈骗 (Audio)</span>
            </button>
            <button
              type="button"
              onClick={() => setHubTab('video')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-black cursor-pointer ${
                hubTab === 'video' ? 'pixel-btn-emerald' : 'pixel-btn text-slate-300'
              }`}
            >
              <Clapperboard className="h-3.5 w-3.5" />
              <span>视频世界模型 (DiT)</span>
            </button>
            <button
              type="button"
              onClick={() => setHubTab('diploma')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-black cursor-pointer ${
                hubTab === 'diploma' ? 'pixel-btn-amber' : 'pixel-btn text-slate-300'
              }`}
            >
              <Award className="h-3.5 w-3.5" />
              <span>生成像素证书 PNG</span>
            </button>
          </div>
        </div>

        {hubTab === 'router' && (
          <React.Suspense
            fallback={<div className="p-8 text-center text-xs text-amber-300">正在载入场景实战派单模拟器...</div>}
          >
            <AiTaskRouterPanel
              onScenarioSolved={(scenarioId) => {
                const codexMap: Record<string, string[]> = {
                  'rt-medical-parents': ['temperature', 'rag'],
                  'rt-secret-contracts': ['local_ollama', 'rag'],
                  'rt-long-podcast': ['context_window'],
                  'rt-8gb-laptop-coder': ['quantization', 'vram_kvcache', 'local_ollama'],
                  'rt-hard-algorithm': ['grpo_ttc'],
                  'rt-short-video-shop': ['multimodal', 'dit_world_model'],
                  'rt-ecommerce-agent': ['deepseek_moe', 'prompt_injection', 'mcp_protocol'],
                  'rt-thesis-literature': ['rag', 'hallucination'],
                };
                const ids = codexMap[scenarioId];
                if (ids && onUnlockCodex) onUnlockCodex(ids);
              }}
            />
          </React.Suspense>
        )}

        {/* ================= TAB 1: CODEX ENCYCLOPEDIA ================= */}
        {hubTab === 'codex' && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-[#12172b] px-4 py-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {(['ALL', '应用层必懂', '原理层深潜'] as const).map((tier) => (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => setFilterTier(tier)}
                    className={`px-2.5 py-1 text-xs font-bold cursor-pointer ${
                      filterTier === tier
                        ? tier === '原理层深潜'
                          ? 'bg-violet-600 text-white'
                          : 'bg-cyan-600 text-white'
                        : 'bg-slate-800/80 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {tier === 'ALL' ? '全部词条' : tier}
                  </button>
                ))}
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-2 h-3 w-3 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={codexQuery}
                    onChange={(e) => setCodexQuery(e.target.value)}
                    placeholder="搜 Token / RAG / 幻觉..."
                    className="pixel-panel-dark w-36 py-1 pr-2 pl-6 text-[11px] text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none sm:w-44"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setFlashcardMode((v) => !v);
                    setFlashFlipped(false);
                  }}
                  className={`px-2.5 py-1 text-[11px] font-black cursor-pointer ${
                    flashcardMode ? 'pixel-btn-amber' : 'pixel-btn-emerald'
                  }`}
                >
                  {flashcardMode ? '📖 返回词典列表' : '🃏 30秒闪卡自测'}
                </button>
                <button
                  type="button"
                  onClick={handleCopyNotes}
                  className="pixel-btn flex items-center gap-1 px-2 py-1 text-[11px] font-bold text-cyan-200 cursor-pointer"
                >
                  <Copy className="h-3 w-3" />
                  <span>{copied ? '已复制' : '复制笔记'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadNotes}
                  className="pixel-btn flex items-center gap-1 px-2 py-1 text-[11px] font-bold text-amber-200 cursor-pointer"
                >
                  <Download className="h-3 w-3" />
                  <span>导出 .md</span>
                </button>
              </div>
            </div>

            {flashcardMode ? (() => {
              const pool = entries.filter((e) => unlockedIds.includes(e.id));
              const activePool = pool.length > 0 ? pool : entries.slice(0, 4);
              const card = activePool[flashIdx % activePool.length];
              const isMastered = masteredFlashIds.includes(card.id);
              return (
                <div className="flex flex-1 flex-col justify-center space-y-4 overflow-y-auto p-6">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>
                      🃏 闪卡进度：第 {(flashIdx % activePool.length) + 1} / {activePool.length} 张
                    </span>
                    <span className="font-mono font-bold text-emerald-300">
                      本次已牢记：{masteredFlashIds.length} / {activePool.length}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      pixelSfx.door();
                      setFlashFlipped((f) => !f);
                    }}
                    className={`min-h-[250px] w-full p-6 text-left transition-all cursor-pointer ${
                      flashFlipped ? 'pixel-panel-emerald' : 'pixel-panel-cyan'
                    }`}
                  >
                    <div className="mb-2 flex items-center justify-between">
                      <span className="font-pixel bg-black/40 px-2 py-0.5 text-[10px] text-amber-300">
                        {flashFlipped ? '背面 · 答案揭晓' : '正面 · 点击卡片翻转自测'}
                      </span>
                      <span className="text-[11px] text-slate-300">{card.cs336Tag}</span>
                    </div>

                    {!flashFlipped ? (
                      <div className="flex flex-col items-center justify-center py-8 text-center">
                        <div className="text-2xl font-black text-white">{card.term}</div>
                        <div className="mt-1 font-mono text-sm text-cyan-300">{card.enTerm}</div>
                        <p className="mt-5 text-xs text-slate-400">
                          考考自己：能用一句大白话向朋友解释「{card.term}」吗？点此翻转核对！
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-2.5 text-xs leading-relaxed">
                        <div className="text-base font-black text-white">
                          {card.term} <span className="font-mono text-xs text-cyan-300">({card.enTerm})</span>
                        </div>
                        <div className="border-l-2 border-cyan-400 pl-2.5 text-slate-100">
                          <strong className="text-cyan-300">30秒人话：</strong>
                          {card.plainSummary}
                        </div>
                        <div className="border-l-2 border-violet-400 pl-2.5 text-slate-200">
                          <strong className="text-violet-300">底层原理：</strong>
                          {card.deepPrinciple}
                        </div>
                        <div className="border-l-2 border-amber-400 pl-2.5 text-amber-100">
                          <strong className="text-amber-300">实战价值：</strong>
                          {card.businessImpact}
                        </div>
                      </div>
                    )}
                  </button>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setFlashFlipped(false);
                        setFlashIdx((i) => i + 1);
                      }}
                      className="pixel-btn px-4 py-2 text-xs font-bold text-slate-200 cursor-pointer"
                    >
                      先跳过 · 下一张 →
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        pixelSfx.coin();
                        if (!isMastered) {
                          setMasteredFlashIds((prev) => [...prev, card.id]);
                        }
                        setFlashFlipped(false);
                        setFlashIdx((i) => i + 1);
                      }}
                      className="pixel-btn-emerald px-5 py-2 text-xs font-black cursor-pointer"
                    >
                      {isMastered ? '✓ 已牢记 · 下一张 →' : '✅ 记住了！标记掌握并换下一张'}
                    </button>
                  </div>
                </div>
              );
            })() : (
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {entries.map((entry) => {
                const unlocked = unlockedIds.includes(entry.id);
                return (
                  <div
                    key={entry.id}
                    className={`p-3.5 ${
                      unlocked
                        ? 'pixel-panel-dark'
                        : 'border-2 border-dashed border-slate-800 bg-[#0c1020]/60 opacity-65'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {unlocked ? (
                          <Sparkles className="h-4 w-4 text-amber-400" />
                        ) : (
                          <Lock className="h-3.5 w-3.5 text-slate-500" />
                        )}
                        <h3 className="text-sm font-black text-white">{entry.term}</h3>
                        <span className="font-mono text-[11px] text-cyan-400">{entry.enTerm}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`px-1.5 py-0.5 text-[10px] font-bold ${
                            entry.tier === '应用层必懂'
                              ? 'bg-cyan-950 text-cyan-300'
                              : 'bg-violet-950 text-violet-300'
                          }`}
                        >
                          {entry.tier}
                        </span>
                        <span className="bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold text-slate-300">
                          {entry.cs336Tag}
                        </span>
                      </div>
                    </div>

                    {unlocked ? (
                      <div className="mt-2.5 space-y-2 text-xs leading-relaxed">
                        <div className="border-l-2 border-cyan-400 pl-2.5 text-slate-200">
                          <span className="font-bold text-cyan-300">30秒人话：</span>
                          {entry.plainSummary}
                        </div>
                        <div className="border-l-2 border-violet-400 pl-2.5 text-slate-300">
                          <span className="inline-flex items-center gap-1 font-bold text-violet-300">
                            <Cpu className="h-3 w-3" /> 底层机制：
                          </span>
                          {entry.deepPrinciple}
                        </div>
                        <div className="border-l-2 border-amber-400 pl-2.5 text-amber-100/90">
                          <span className="inline-flex items-center gap-1 font-bold text-amber-300">
                            <TrendingUp className="h-3 w-3" /> 赚钱与实战价值：
                          </span>
                          {entry.businessImpact}
                        </div>
                      </div>
                    ) : (
                      <p className="mt-2 text-xs text-slate-500">
                        尚未解锁 —— 去对应大厂完成应用任务或深潜「{entry.cs336Tag}」实验台即可点亮。
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
            )}
          </>
        )}

        {/* ================= TAB 2: INTERACTIVE AI LITERACY QUIZ ================= */}
        {hubTab === 'quiz' && (
          <>
            <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-800 bg-[#12172b] px-4 py-2.5">
              {(['ALL', '应用与提示词', '防幻觉与反诈', '算力与商业', 'CS336 原理直觉'] as const).map(
                (cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setQuizCat(cat)}
                    className={`px-2.5 py-1 text-xs font-bold cursor-pointer ${
                      quizCat === cat
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-800/80 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {cat === 'ALL' ? '全部 16 题' : cat}
                  </button>
                )
              )}
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {quizList.map((q, idx) => {
                const solved = answeredIds.includes(q.id);
                const picked = pickedByQ[q.id];
                const isWrong = picked !== undefined && picked !== q.correctIndex;
                const showExplain = solved || picked !== undefined;

                return (
                  <div
                    key={q.id}
                    className={`p-3.5 ${solved ? 'pixel-panel-emerald' : 'pixel-panel-dark'}`}
                  >
                    <div className="mb-2 flex items-center justify-between gap-2 text-[10px]">
                      <span className="bg-slate-800 px-1.5 py-0.5 font-bold text-cyan-300">
                        #{idx + 1} · {q.category}
                      </span>
                      <span className={solved ? 'font-black text-emerald-300' : 'text-amber-300'}>
                        {solved ? '✓ 已答对 (+35⚡已入账)' : `答对奖励 +${q.rewardCredits}⚡`}
                      </span>
                    </div>

                    <div className="text-xs font-black leading-relaxed text-white">{q.question}</div>

                    <div className="mt-2.5 space-y-1.5">
                      {q.options.map((opt, optIdx) => {
                        const isCorrectOpt = optIdx === q.correctIndex;
                        const isPicked = picked === optIdx;
                        let cls = 'border-slate-700 bg-slate-900/70 text-slate-200 hover:border-cyan-400';
                        if (solved && isCorrectOpt) {
                          cls = 'border-emerald-400 bg-emerald-950/60 text-emerald-100 font-bold';
                        } else if (isPicked && !isCorrectOpt) {
                          cls = 'border-rose-400 bg-rose-950/60 text-rose-200';
                        }
                        return (
                          <button
                            key={optIdx}
                            type="button"
                            onClick={() => {
                              setPickedByQ((prev) => ({ ...prev, [q.id]: optIdx }));
                              if (optIdx === q.correctIndex) {
                                onAnswerQuiz(q.id, q.rewardCredits);
                              } else {
                                pixelSfx.error();
                              }
                            }}
                            className={`flex w-full items-center gap-2 border px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer ${cls}`}
                          >
                            <span className="font-mono text-[10px] text-slate-400">
                              {String.fromCharCode(65 + optIdx)}.
                            </span>
                            <span className="flex-1">{opt}</span>
                            {solved && isCorrectOpt && (
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                            )}
                            {isPicked && !isCorrectOpt && (
                              <XCircle className="h-3.5 w-3.5 shrink-0 text-rose-400" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {showExplain && (
                      <div
                        className={`mt-2.5 border-l-2 pl-2.5 text-[11px] leading-relaxed ${
                          isWrong
                            ? 'border-rose-400 text-rose-100/90'
                            : 'border-emerald-400 text-emerald-100/90'
                        }`}
                      >
                        <span className="font-black">
                          {isWrong ? '再想想哦 · 人话解析：' : '💡 30 秒人话解析：'}
                        </span>
                        {q.plainExplanation}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* ================= TAB 3: 14-GIANT REAL-WORLD AI MODEL SELECTOR ================= */}
        {hubTab === 'selector' && (() => {
          const activeCase =
            REAL_WORLD_USE_CASES.find((u) => u.id === useCaseId) ?? REAL_WORLD_USE_CASES[0];
          const ranked = rankModelsForUseCase(useCaseId);
          return (
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              <div className="pixel-panel-dark p-3 text-xs">
                <div className="font-black text-cyan-300">
                  现实生活到底该选哪家 AI？点选你的真实需求，立刻匹配 Top 推荐：
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {REAL_WORLD_USE_CASES.map((uc) => (
                    <button
                      key={uc.id}
                      type="button"
                      onClick={() => setUseCaseId(uc.id)}
                      className={`px-2.5 py-1.5 text-[11px] font-bold cursor-pointer ${
                        useCaseId === uc.id
                          ? 'pixel-btn-amber'
                          : 'pixel-btn text-slate-300 hover:text-white'
                      }`}
                    >
                      {uc.emoji} {uc.label}
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-[11px] text-slate-300">
                  当前匹配维度：{activeCase.desc}
                </p>
              </div>

              <div className="space-y-2.5">
                {ranked.map((row, idx) => {
                  const comp = COMPANY_SCENES[row.companyId];
                  const isTop3 = idx < 3;
                  return (
                    <div
                      key={row.companyId}
                      className={`flex flex-col gap-2.5 p-3 sm:flex-row sm:items-center ${
                        isTop3 ? 'pixel-panel-emerald' : 'pixel-panel-dark'
                      }`}
                    >
                      <div className="flex shrink-0 items-center gap-2.5">
                        <span
                          className={`font-pixel flex h-7 w-7 items-center justify-center text-xs font-black ${
                            idx === 0
                              ? 'bg-amber-400 text-slate-950'
                              : idx < 3
                              ? 'bg-emerald-500 text-slate-950'
                              : 'bg-slate-800 text-slate-300'
                          }`}
                        >
                          #{idx + 1}
                        </span>
                        <PixelSpritePortrait character={comp.npcSprite} size={46} animateWalk={isTop3} />
                      </div>

                      <div className="min-w-0 flex-1 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-black text-white">{comp.shortName}</span>
                            <span className="text-[10px] text-cyan-300">
                              {row.profile.flagshipExample}
                            </span>
                            {row.profile.openWeight && (
                              <span className="bg-emerald-950 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300">
                                开源可自部署
                              </span>
                            )}
                          </div>
                          <span className="font-mono text-xs font-black text-amber-300">
                            匹配度 {row.matchScore}%
                          </span>
                        </div>

                        <p className="mt-1 text-[11px] text-slate-200">
                          <strong className="text-emerald-300">最适合：</strong>
                          {row.profile.bestForPlainCn}
                        </p>
                        <p className="mt-0.5 text-[10px] text-slate-400">
                          <strong className="text-amber-300">避坑提醒：</strong>
                          {row.profile.watchOutPlainCn}
                        </p>

                        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-slate-300">
                          <span>
                            推理 {row.profile.scores.reasoning} · 长文 {row.profile.scores.longContext} · 代码{' '}
                            {row.profile.scores.coding} · 多模态 {row.profile.scores.multimodal} · 性价比{' '}
                            {row.profile.scores.valueForMoney}
                          </span>
                          {onJumpScene && (
                            <button
                              type="button"
                              onClick={() => {
                                onJumpScene(row.companyId);
                                onClose();
                              }}
                              className="pixel-btn-cyan px-2 py-0.5 text-[10px] font-black cursor-pointer"
                            >
                              去拜访 {comp.npcName} →
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* 14-Vendor 1v1 Head-to-Head 5-Axis Comparator */}
              {(() => {
                const cmp = compareTwoAiVendors(vsA, vsB);
                const compA = COMPANY_SCENES[vsA];
                const compB = COMPANY_SCENES[vsB];
                return (
                  <div className="pixel-panel-dark space-y-3 border-cyan-500/45 p-3.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-black text-cyan-300">
                        ⚔️ 14 大 AI 巨头 · 任意 1v1 五维现实横评对决
                      </span>
                      <span className="font-mono text-[10px] text-slate-400">二选一秒出裁判结论</span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={vsA}
                        onChange={(e) => setVsA(e.target.value as CompanyId)}
                        className="pixel-panel-dark px-2 py-1.5 text-xs font-bold text-cyan-200 focus:border-cyan-400 focus:outline-none"
                      >
                        {ALL_COMPANIES.map((c) => (
                          <option key={c.id} value={c.id} className="bg-slate-900">
                            蓝方：{c.shortName} ({c.npcName})
                          </option>
                        ))}
                      </select>
                      <select
                        value={vsB}
                        onChange={(e) => setVsB(e.target.value as CompanyId)}
                        className="pixel-panel-dark px-2 py-1.5 text-xs font-bold text-amber-200 focus:border-amber-400 focus:outline-none"
                      >
                        {ALL_COMPANIES.map((c) => (
                          <option key={c.id} value={c.id} className="bg-slate-900">
                            金方：{c.shortName} ({c.npcName})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-2">
                      {cmp.axes.map((ax) => (
                        <div key={ax.axisKey} className="space-y-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-mono font-black text-cyan-300">
                              {compA.shortName} {ax.scoreA}
                            </span>
                            <span className="font-bold text-slate-300">{ax.label}</span>
                            <span className="font-mono font-black text-amber-300">
                              {ax.scoreB} {compB.shortName}
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                            <div className="flex h-2 justify-end bg-slate-900">
                              <div
                                className={`h-full ${
                                  ax.winner === 'A' ? 'bg-cyan-400' : 'bg-cyan-800/70'
                                }`}
                                style={{ width: `${ax.scoreA}%` }}
                              />
                            </div>
                            <div className="flex h-2 justify-start bg-slate-900">
                              <div
                                className={`h-full ${
                                  ax.winner === 'B' ? 'bg-amber-400' : 'bg-amber-800/70'
                                }`}
                                style={{ width: `${ax.scoreB}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="rounded border border-emerald-500/40 bg-emerald-950/25 p-2.5 text-[11px] leading-relaxed text-emerald-100">
                      <strong className="text-emerald-300">⚖️ 一句话选型裁判：</strong>
                      {cmp.verdict}
                    </div>
                  </div>
                );
              })()}
            </div>
          );
        })()}

        {/* ================= TAB 4: LIVE REAL-TEXT BPE TOKEN & BILL CALCULATOR ================= */}
        {hubTab === 'tokencalc' && (() => {
          const encoded = encodeWithBpe(tokenSampleText, DEMO_BPE_MERGES);
          const charCount = [...tokenSampleText].length;
          const tokenCount = Math.max(1, encoded.length);
          const ratio = (charCount / tokenCount).toFixed(2);
          // Assume total roundtrip tokens = input + ~1.5x output
          const roundtripTokens = Math.round(tokenCount * 2.5);
          const totalMillionTokens = (roundtripTokens * callVolume) / 1_000_000;
          const local4090Sec = Math.max(0.1, (tokenCount * 1.5) / 68).toFixed(2);

          return (
            <div className="flex-1 space-y-3.5 overflow-y-auto p-4 text-xs">
              <div className="pixel-panel-dark space-y-2 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-black text-cyan-300">
                    ⚡ 粘贴任意真实文本，用真 BPE 分词引擎看懂 Token 与全网账单！
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {TOKEN_CALC_PRESETS.map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => setTokenSampleText(p.text)}
                        className="border border-slate-700 bg-slate-900 px-2 py-0.5 text-[10px] font-bold text-amber-200 hover:border-amber-400 cursor-pointer"
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                <textarea
                  rows={3}
                  value={tokenSampleText}
                  onChange={(e) => setTokenSampleText(e.target.value)}
                  className="pixel-panel-dark w-full p-2.5 text-xs text-white focus:border-cyan-400 focus:outline-none"
                  placeholder="粘贴你想测算的任何中英文段落..."
                />

                <div className="grid grid-cols-3 gap-2 text-center font-mono">
                  <div className="bg-slate-900/80 p-2">
                    <div className="text-[10px] text-slate-400">原文字数</div>
                    <div className="text-base font-black text-white">{charCount}</div>
                  </div>
                  <div className="bg-slate-900/80 p-2">
                    <div className="text-[10px] text-slate-400">真实 BPE 词元数</div>
                    <div className="text-base font-black text-cyan-300">{encoded.length} Tok</div>
                  </div>
                  <div className="bg-slate-900/80 p-2">
                    <div className="text-[10px] text-slate-400">平均压缩率</div>
                    <div className="text-base font-black text-emerald-300">{ratio} 字/Tok</div>
                  </div>
                </div>
              </div>

              {/* Color-Coded Live BPE Token Chips */}
              <div className="pixel-panel-dark p-3.5">
                <div className="mb-2 text-[11px] font-black text-amber-300">
                  🎨 实时 BPE 分词切片透视（每个彩色方块 = 1 个计费 Token）：
                </div>
                <div className="flex max-h-28 flex-wrap gap-1 overflow-y-auto">
                  {encoded.slice(0, 120).map((tok, idx) => (
                    <span
                      key={idx}
                      className={`border px-1.5 py-0.5 font-mono text-[11px] ${
                        TOKEN_CHIP_COLORS[idx % TOKEN_CHIP_COLORS.length]
                      }`}
                    >
                      {tok === ' ' ? '␣' : tok === '\n' ? '↵' : tok}
                    </span>
                  ))}
                  {encoded.length > 120 && (
                    <span className="text-[10px] text-slate-400">...（共 {encoded.length} 词元）</span>
                  )}
                </div>
              </div>

              {/* Real-World Multi-Model Bill Comparison */}
              <div className="pixel-panel-dark space-y-2.5 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-black text-emerald-300">
                    💰 若业务每月处理 {callVolume.toLocaleString()} 次（含约 1.5x 回复，共{' '}
                    {totalMillionTokens.toFixed(2)}M Tokens）：
                  </span>
                  <div className="flex gap-1">
                    {[1000, 10000, 100000].map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setCallVolume(v)}
                        className={`px-2 py-0.5 font-mono text-[10px] font-bold cursor-pointer ${
                          callVolume === v
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {v >= 10000 ? `${v / 10000}万次` : `${v}次`}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5 font-mono text-xs">
                  {REAL_API_RATES_PER_1M_RMB.map((prov) => {
                    const cost = totalMillionTokens * prov.rmbPer1M;
                    const barPct = Math.min(100, Math.max(4, (prov.rmbPer1M / 48) * 100));
                    return (
                      <div key={prov.name} className="space-y-0.5">
                        <div className="flex items-center justify-between">
                          <span className="font-sans font-bold text-slate-200">
                            {prov.name}{' '}
                            <span className="text-[10px] text-slate-500">({prov.tag})</span>
                          </span>
                          <span style={{ color: prov.color }} className="font-black">
                            ¥{cost < 1 ? cost.toFixed(2) : Math.round(cost).toLocaleString()}
                          </span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-900">
                          <div
                            className="h-full"
                            style={{ width: `${barPct}%`, backgroundColor: prov.color }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="border-t border-slate-800 pt-2 text-[11px] text-cyan-200">
                  🖥️ 若改用自家 <strong>RTX 4090 (INT4 本地部署 7B 模型)</strong>：单次回复耗时约{' '}
                  <strong>{local4090Sec} 秒</strong>，边际 API 费 <strong>¥0</strong>（仅付显卡电费）！
                </div>
              </div>
            </div>
          );
        })()}

        {/* ================= TAB 5: 12 COPY-READY REAL-LIFE PROMPT TEMPLATES ================= */}
        {hubTab === 'prompts' && (() => {
          const list = REAL_LIFE_PROMPT_LIBRARY.filter(
            (p) => promptCat === 'ALL' || p.category === promptCat
          );
          return (
            <>
              <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-800 bg-[#12172b] px-4 py-2.5">
                {(['ALL', '家庭与生活', '职场效率', '学习与考试', '小微创业'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setPromptCat(cat)}
                    className={`px-2.5 py-1 text-xs font-bold cursor-pointer ${
                      promptCat === cat
                        ? 'bg-cyan-600 text-white'
                        : 'bg-slate-800/80 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {cat === 'ALL' ? '全部 12 套万能模板' : cat}
                  </button>
                ))}
              </div>
              <div className="flex-1 space-y-3 overflow-y-auto p-4 text-xs">
                <React.Suspense
                  fallback={<div className="p-4 text-center text-xs text-cyan-300">正在打开提示词急诊室...</div>}
                >
                  <PromptClinicPanel />
                </React.Suspense>
                {list.map((tpl) => {
                  const isCopied = copiedPromptId === tpl.id;
                  return (
                    <div key={tpl.id} className="pixel-panel-dark space-y-2 p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-lg">{tpl.emoji}</span>
                          <div>
                            <div className="text-xs font-black text-white">{tpl.title}</div>
                            <div className="text-[10px] text-cyan-300">
                              推荐模型：{tpl.recommendedModels}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(tpl.promptText);
                            pixelSfx.coin();
                            setCopiedPromptId(tpl.id);
                            window.setTimeout(() => setCopiedPromptId(null), 1800);
                          }}
                          className={`flex items-center gap-1 px-2.5 py-1 text-[11px] font-black cursor-pointer ${
                            isCopied ? 'pixel-btn-emerald' : 'pixel-btn-amber'
                          }`}
                        >
                          <Copy className="h-3 w-3" />
                          <span>{isCopied ? '已复制！去粘贴给 AI' : '一键复制模板'}</span>
                        </button>
                      </div>

                      <pre className="rounded border border-slate-700/80 bg-[#080d1a] p-2.5 font-sans text-[11px] leading-relaxed whitespace-pre-wrap text-slate-200">
                        {tpl.promptText}
                      </pre>
                      <div className="text-[10px] text-emerald-300">
                        💡 为什么好用：{tpl.whyItWorks}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          );
        })()}

        {/* ================= TAB 6: AI HISTORY TIMELINE MUSEUM ================= */}
        {hubTab === 'museum' && (
          <>
            <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-800 bg-[#0d1122] px-4 py-2.5 text-xs">
              {(
                [
                  'ALL',
                  '启蒙奠基',
                  '深度学习爆发',
                  '大模型奇点',
                  '推理与智能体时代',
                ] as const
              ).map((era) => (
                <button
                  key={era}
                  type="button"
                  onClick={() => setMuseumEra(era)}
                  className={`px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                    museumEra === era ? 'pixel-btn-amber' : 'pixel-btn text-slate-300'
                  }`}
                >
                  {era === 'ALL' ? '全部 12 展柜' : era}
                </button>
              ))}
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              <div className="pixel-panel-dark p-3 text-xs text-slate-300">
                🏛️ <strong className="text-amber-300">3 分钟看懂 AI 76 年来龙去脉</strong>：从 1950 年图灵的一句提问，到 2012 年两张游戏显卡，再到今天的 DeepSeek-R1 慢思考与 MCP 智能体——每座展柜都连接着小镇里的真实掌门人与 CS336 实验台！
              </div>

              <div className="relative space-y-3 border-l-2 border-cyan-500/40 pl-4">
                {AI_HISTORY_EXHIBITS.filter(
                  (ex) => museumEra === 'ALL' || ex.era === museumEra
                ).map((ex) => {
                  const linkedCo = ex.linkedCompanyId
                    ? COMPANY_SCENES[ex.linkedCompanyId]
                    : null;
                  return (
                    <div
                      key={ex.id}
                      className="pixel-panel-dark relative space-y-2 p-3.5"
                      style={{ borderLeftColor: ex.accent, borderLeftWidth: 3 }}
                    >
                      <span
                        className="absolute -left-[22px] top-4 h-3 w-3 rounded-full border-2 border-[#0d1122]"
                        style={{ backgroundColor: ex.accent }}
                      />
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className="font-pixel px-2 py-0.5 text-[10px] font-black text-slate-950"
                              style={{ backgroundColor: ex.accent }}
                            >
                              {ex.year}
                            </span>
                            <span className="text-[10px] font-bold text-slate-400">{ex.era}</span>
                          </div>
                          <h3 className="mt-1 text-sm font-black text-white">{ex.title}</h3>
                          <div className="font-mono text-[10px] text-slate-400">{ex.subtitle}</div>
                        </div>

                        {ex.linkedScene && onJumpScene && (
                          <button
                            type="button"
                            onClick={() => {
                              onJumpScene(ex.linkedScene!);
                              onClose();
                            }}
                            className="pixel-btn-cyan shrink-0 px-2.5 py-1 text-[10px] font-black cursor-pointer"
                          >
                            🚪 去拜访 {linkedCo ? linkedCo.shortName : '关联现场'}
                          </button>
                        )}
                      </div>

                      <div className="bg-[#080d1a] p-2 text-xs leading-relaxed text-amber-100">
                        <strong className="text-amber-300">💬 一句话看懂：</strong>
                        {ex.plainSummary}
                      </div>

                      <div className="grid gap-1.5 text-[11px] sm:grid-cols-2">
                        <div className="bg-slate-900/70 p-2 text-slate-300">
                          <span className="font-bold text-cyan-300">⚙️ 关键突破：</span>
                          {ex.techBreakthrough}
                        </div>
                        <div className="bg-slate-900/70 p-2 text-slate-300">
                          <span className="font-bold text-emerald-300">🌍 现实影响：</span>
                          {ex.everydayImpact}
                        </div>
                      </div>

                      <div className="text-[10px] font-bold text-violet-300">
                        🔬 游戏联动：{ex.linkedLabHint}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {/* ================= TAB 7: LIVE DDPM DIFFUSION MICROSCOPE ================= */}
        {hubTab === 'diffusion' && (
          <React.Suspense
            fallback={<div className="p-8 text-center text-xs text-cyan-300">正在加载扩散去噪显微镜...</div>}
          >
            <DiffusionLabPanel />
          </React.Suspense>
        )}

        {/* ================= TAB 8: LIVE EMBEDDING VECTOR SPACE EXPLORER ================= */}
        {hubTab === 'embedding' && (
          <React.Suspense
            fallback={<div className="p-8 text-center text-xs text-cyan-300">正在加载词向量空间实验室...</div>}
          >
            <EmbeddingSpacePanel />
          </React.Suspense>
        )}

        {/* ================= TAB 8B: MULTIMODAL AUDIO & ANTI-VOICE-CLONING LAB ================= */}
        {hubTab === 'voice' && (
          <div className="flex-1 overflow-y-auto p-4">
            <React.Suspense
              fallback={<div className="p-8 text-center text-xs text-cyan-300">正在加载多模态 AI 语音实验室...</div>}
            >
              <AudioVoiceLabPanel />
            </React.Suspense>
          </div>
        )}

        {/* ================= TAB 8C: DIT VIDEO & WORLD MODEL LAB ================= */}
        {hubTab === 'video' && (
          <div className="flex-1 overflow-y-auto p-4">
            <React.Suspense
              fallback={<div className="p-8 text-center text-xs text-violet-300">正在加载 AI 视频时空切片实验室...</div>}
            >
              <VideoWorldLabPanel />
            </React.Suspense>
          </div>
        )}

        {/* ================= TAB 9: PIXEL AI LITERACY DIPLOMA POSTER ================= */}
        {hubTab === 'diploma' && (
          <div className="flex-1 space-y-4 overflow-y-auto p-4">
            <div className="pixel-panel-dark p-3.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-black text-white">当前 AI 认知段位进度</span>
                <span className="font-mono font-black" style={{ color: rank.accentColor }}>
                  {rank.score} / {rank.maxScore}
                </span>
              </div>
              <div className="mt-1.5 h-2.5 w-full border border-slate-700 bg-slate-950">
                <div
                  className="h-full transition-all"
                  style={{ width: `${rank.score}%`, backgroundColor: rank.accentColor }}
                />
              </div>
              <p className="mt-2 text-[11px] text-slate-300">{rank.nextHint}</p>
            </div>

            {/* 10 Modern AI Pillars Mastery Checklist */}
            <div className="pixel-panel-dark p-3.5 text-xs">
              <div className="mb-2 flex items-center justify-between">
                <span className="font-black text-cyan-300">
                  🧭 现代 AI 10 大核心技术支柱全景掌握清单
                </span>
                <span className="font-mono text-[10px] text-amber-300">
                  点击未点亮支柱可一键直达探索
                </span>
              </div>
              <div className="grid gap-1.5 sm:grid-cols-2">
                {(
                  [
                    { label: '① 采样温度与防幻觉 (Lab 0)', done: gameState.completedLabs.lab0 || unlockedIds.includes('hallucination'), tab: 'codex' as HubTab },
                    { label: '② BPE 分词与 Transformer (Lab 1)', done: gameState.completedLabs.lab1 || unlockedIds.includes('bpe'), tab: 'tokencalc' as HubTab },
                    { label: '③ 语料清洗与 RAG 检索 (Lab 2)', done: gameState.completedLabs.lab2 || unlockedIds.includes('rag'), tab: 'codex' as HubTab },
                    { label: '④ 显存量化 INT4 与本地 Ollama (Lab 3)', done: gameState.completedLabs.lab3 || unlockedIds.includes('local_ollama'), tab: 'codex' as HubTab },
                    { label: '⑤ RLHF 对齐与 GRPO 慢思考 (Lab 4)', done: gameState.completedLabs.lab4 || unlockedIds.includes('grpo_ttc'), tab: 'codex' as HubTab },
                    { label: '⑥ ReAct 智能体 / MCP / 防注入 (Lab 5)', done: gameState.completedLabs.lab5 || unlockedIds.includes('mcp_protocol'), tab: 'codex' as HubTab },
                    { label: '⑦ Diffusion 扩散去噪画图原理', done: unlockedIds.includes('diffusion_cfg'), tab: 'diffusion' as HubTab },
                    { label: '⑧ Embedding 词向量语义空间', done: unlockedIds.includes('embedding_cosine'), tab: 'embedding' as HubTab },
                    { label: '⑨ 3 秒声纹克隆与梅尔频谱反诈', done: unlockedIds.includes('voice_cloning'), tab: 'voice' as HubTab },
                    { label: '⑩ DiT 视频时空切片与假视频鉴伪', done: unlockedIds.includes('dit_world_model'), tab: 'video' as HubTab },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => setHubTab(item.tab)}
                    className={`flex items-center justify-between border px-2.5 py-1.5 text-left text-[11px] font-bold transition cursor-pointer ${
                      item.done
                        ? 'border-emerald-500/50 bg-emerald-950/30 text-emerald-200'
                        : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-cyan-400'
                    }`}
                  >
                    <span className="truncate">{item.label}</span>
                    <span className="shrink-0 font-mono text-[10px]">
                      {item.done ? '✓ 已掌握' : '去探索 →'}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="pixel-panel-amber p-2">
              <canvas
                ref={diplomaCanvasRef}
                width={960}
                height={540}
                className="pixelated block w-full rounded"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-slate-400">
                证书随你的图鉴、闯关答题、CS336 实验台与 14 信物实时升级！
              </span>
              <button
                type="button"
                onClick={handleDownloadDiploma}
                className="pixel-btn-amber flex items-center gap-1.5 px-4 py-2 text-xs font-black cursor-pointer"
              >
                <Download className="h-4 w-4" />
                <span>📸 下载高清像素证书 (960×540 PNG)</span>
              </button>
            </div>

            {/* 30-Day Real-World AI Growth Blueprint Generator */}
            {(() => {
              const bp = REAL_WORLD_BLUEPRINTS[personaId];
              return (
                <div className="pixel-panel-dark space-y-3 border-cyan-500/40 p-4 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-black text-cyan-300">
                        🗺️ 现实落地：生成你的「30 天个人 AI 实战成长路线图」
                      </h3>
                      <p className="text-[11px] text-slate-400">
                        选一个最贴近你的现实身份，直接带走免费工具清单、4 周动手任务与防割韭菜三铁律！
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(exportBlueprintMarkdown(personaId, gameState));
                        setCopiedBlueprint(true);
                        setTimeout(() => setCopiedBlueprint(false), 1800);
                      }}
                      className="pixel-btn-emerald flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-black cursor-pointer"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      <span>{copiedBlueprint ? '✓ 已复制 Markdown!' : '一键复制路线图'}</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {(Object.keys(REAL_WORLD_BLUEPRINTS) as RealWorldPersonaId[]).map((pid) => {
                      const item = REAL_WORLD_BLUEPRINTS[pid];
                      return (
                        <button
                          key={pid}
                          type="button"
                          onClick={() => setPersonaId(pid)}
                          className={`px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                            personaId === pid ? 'pixel-btn-cyan' : 'pixel-btn text-slate-300'
                          }`}
                        >
                          {item.emoji} {item.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="bg-[#080d1a] p-2.5 text-[11px] text-amber-100">
                    <strong className="text-amber-300">🎯 主线方向：</strong>
                    {bp.tagline}
                  </div>

                  <div className="grid gap-2 sm:grid-cols-2">
                    {bp.weeks.map((w) => (
                      <div key={w.weekLabel} className="border border-slate-700/80 bg-slate-900/70 p-2.5">
                        <div className="font-black text-emerald-300">{w.weekLabel}</div>
                        <div className="mt-0.5 text-[11px] font-bold text-white">{w.goal}</div>
                        <div className="mt-1 text-[10px] text-slate-300">▸ {w.action}</div>
                      </div>
                    ))}
                  </div>

                  <div className="grid gap-2 sm:grid-cols-2">
                    <div className="bg-cyan-950/25 p-2.5">
                      <div className="mb-1 font-black text-cyan-300">🧰 免费主力工具栈</div>
                      {bp.freeToolStack.map((t, i) => (
                        <div key={i} className="text-[10px] text-slate-200">
                          • {t}
                        </div>
                      ))}
                    </div>
                    <div className="bg-rose-950/25 p-2.5">
                      <div className="mb-1 font-black text-rose-300">🛡️ 防割韭菜三铁律</div>
                      {bp.antiScamRules.map((r, i) => (
                        <div key={i} className="text-[10px] text-rose-100/90">
                          {i + 1}. {r}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        )}
      </div>
    </div>
  );
};
