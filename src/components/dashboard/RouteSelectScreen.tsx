import React from 'react';
import { Building2, Cpu, GraduationCap, Play, Rocket, Save, Sparkles, Terminal, Upload } from 'lucide-react';
import { ROUTE_PROFILES } from '@/engine/game/scenarios';
import { withBase } from '@/engine/world/assetUrl';
import { formatShortRmb, type PeerChallengeSnapshot } from '@/engine/game/snapshotShare';
import {readGameRecord} from '@/engine/game/communicationStorage';
import type { CareerRoute, CharacterSpriteId, GameState } from '@/engine/game/types';
import { PixelSpritePortrait } from '@/components/studio/PixelSpritePortrait';

interface RouteSelectScreenProps {
  onStart: (route: CareerRoute, companyName: string, classroomSandbox?: boolean) => void;
  onImportSave?: (raw: Partial<GameState>) => { ok: boolean; message: string };
  incomingChallenge?: PeerChallengeSnapshot | null;
}

const ALL_STAR_CAST: Array<{
  id: CharacterSpriteId;
  label: string;
  sub: string;
  cls: string;
  facing: 'left' | 'right';
}> = [
  { id: 'founder', label: '你（主角）', sub: 'AI 追梦人', cls: 'text-cyan-300', facing: 'right' },
  { id: 'agent_bot', label: '小像素 Bot', sub: 'AI 伴侣', cls: 'text-emerald-300', facing: 'right' },
  { id: 'npc_jensen', label: '皮衣老黄', sub: 'NVIDIA', cls: 'text-lime-400', facing: 'left' },
  { id: 'npc_sam', label: '山姆', sub: 'OpenAI', cls: 'text-slate-200', facing: 'left' },
  { id: 'npc_dario', label: '达里奥', sub: 'Anthropic', cls: 'text-orange-300', facing: 'left' },
  { id: 'npc_demis', label: '德米斯', sub: 'DeepMind', cls: 'text-sky-300', facing: 'left' },
  { id: 'npc_zuck', label: '扎克', sub: 'Meta', cls: 'text-blue-300', facing: 'left' },
  { id: 'npc_deepseek', label: '梁文锋', sub: 'DeepSeek', cls: 'text-blue-400', facing: 'left' },
  { id: 'npc_qwen', label: '通义架构师', sub: 'Qwen', cls: 'text-amber-300', facing: 'left' },
  { id: 'npc_kimi', label: '杨植麟', sub: 'Kimi', cls: 'text-violet-300', facing: 'left' },
  { id: 'npc_zhipu', label: '智谱教授', sub: 'Zhipu', cls: 'text-indigo-300', facing: 'left' },
  { id: 'npc_doubao', label: '张一鸣', sub: 'ByteDance', cls: 'text-cyan-200', facing: 'left' },
  { id: 'npc_elon', label: '马斯克', sub: 'xAI', cls: 'text-slate-100', facing: 'left' },
  { id: 'npc_mistral', label: 'Arthur', sub: 'Mistral', cls: 'text-orange-400', facing: 'left' },
  { id: 'npc_minimax', label: '闫俊杰', sub: 'MiniMax', cls: 'text-rose-300', facing: 'left' },
  { id: 'npc_stepfun', label: '姜大昕', sub: 'StepFun', cls: 'text-teal-300', facing: 'left' },
];

const SLOT_KEYS = ['ai-frontier-slot-1', 'ai-frontier-slot-2', 'ai-frontier-slot-3'] as const;

interface SavedSlotSummary {
  idx: number;
  savedAt: string;
  companyName: string;
  week: number;
  cashRmb: number;
  snapshot: Partial<GameState>;
}

function readLocalSlots(): SavedSlotSummary[] {
  const found: SavedSlotSummary[] = [];
  if (typeof window === 'undefined') return found;
  SLOT_KEYS.forEach((key, idx) => {
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Omit<SavedSlotSummary, 'idx'>;
      if (parsed && parsed.snapshot && parsed.companyName) {
        found.push({ idx, ...parsed });
      }
    } catch {
      // ignore corrupted slot
    }
  });
  return found;
}

export const RouteSelectScreen: React.FC<RouteSelectScreenProps> = ({
  onStart,
  onImportSave,
  incomingChallenge,
}) => {
  const [selectedRoute, setSelectedRoute] = React.useState<CareerRoute>('grad');
  const [customName, setCustomName] = React.useState('');
  const [importError, setImportError] = React.useState<string | null>(null);
  const [guideOpen, setGuideOpen] = React.useState(false);
  const [localSlots] = React.useState<SavedSlotSummary[]>(() => readLocalSlots());
  const fileRef = React.useRef<HTMLInputElement | null>(null);

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onImportSave) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<GameState>;
        const res = onImportSave(parsed);
        if (!res.ok) setImportError(res.message);
      } catch {
        setImportError('存档 JSON 格式解析失败');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const profile = ROUTE_PROFILES[selectedRoute];

  return (
    <div
      className="relative flex min-h-screen flex-col items-center justify-center px-4 py-6"
      style={{
        backgroundImage: `linear-gradient(180deg, rgba(10,14,28,0.82) 0%, rgba(12,16,32,0.92) 55%, rgba(8,11,22,0.96) 100%), url(${withBase('/scenes/plaza_festival.png')})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        imageRendering: 'pixelated',
      }}
    >
      <div className="w-full max-w-6xl">
        {/* Hero Title & Full 16-Cast Realistic Pixel Showcase */}
        <div className="pixel-panel mb-5 p-5 text-center">
          <div className="mb-2.5 inline-flex items-center gap-2 border border-cyan-500/40 bg-cyan-950/50 px-3 py-1 text-xs font-bold text-cyan-300">
            <Sparkles className="h-3.5 w-3.5" />
            <span>14 大全球 AI 巨头 × 写实像素全明星 × 全真虚拟交易所 × 10 大 AI 底层实验台 · 30 词条百科</span>
          </div>

          <h1 className="text-3xl font-black tracking-tight text-white sm:text-4xl">
            算力纪元：<span className="text-amber-400">AI 全球智算漫游记</span>
          </h1>
          <p className="font-pixel mt-1 text-[11px] text-cyan-400">
            TOKEN &amp; SILICON PIXEL RPG // COMPLETE EDITION · APPLICATION → MARKET → CS336 LABS → ARENA #1
          </p>

          {/* All 16 Realistic Animated Pixel Sprites */}
          <div className="mt-4 grid grid-cols-4 gap-2 border-y-2 border-[#252f52] bg-[#0e1326] px-3 py-3 sm:grid-cols-8">
            {ALL_STAR_CAST.map((actor) => (
              <div key={actor.id} className="flex flex-col items-center">
                <PixelSpritePortrait character={actor.id} size={48} animateWalk facing={actor.facing} />
                <span className={`mt-0.5 text-[11px] font-bold ${actor.cls}`}>{actor.label}</span>
                <span className="font-mono text-[9px] text-slate-500">{actor.sub}</span>
              </div>
            ))}
          </div>

          {/* 3-Stage Progression Strip */}
          <div className="mt-4 grid gap-2 text-left text-xs sm:grid-cols-3">
            <div className="pixel-panel-dark p-2.5">
              <div className="font-pixel text-[10px] text-cyan-300">STAGE 1 · 前期应用漫游</div>
              <div className="mt-0.5 text-[11px] text-slate-300">
                逛遍西区/东区/先锋区 14 家大厂，零数学门槛学 AI，赚现金与算力积分找老黄买卡。
              </div>
            </div>
            <div className="pixel-panel-dark p-2.5">
              <div className="font-pixel text-[10px] text-amber-300">STAGE 2 · 中期虚拟市场与谈判</div>
              <div className="mt-0.5 text-[11px] text-slate-300">
                多空交易、GPU 算力期货、多模型路由套利、跨区绿电迁移、直面 VC 与老黄谈判压价！
              </div>
            </div>
            <div className="pixel-panel-dark p-2.5">
              <div className="font-pixel text-[10px] text-emerald-300">STAGE 3 · 后期自研巨头冲榜</div>
              <div className="mt-0.5 text-[11px] text-slate-300">
                通关 6 大 CS336 真算实验台，发布你自己的旗舰大模型成为第 15 巨头，冲击 Arena #1 与敲钟 IPO！
              </div>
            </div>
          </div>
        </div>

        {/* Incoming Peer / Classroom Challenge Banner (?challenge=...) */}
        {incomingChallenge && (
          <div className="pixel-panel-emerald mb-4 flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs">
            <div>
              <div className="font-black text-emerald-200">
                ⚔️ 收到来自「{incomingChallenge.name}」的 AI 漫游战绩挑战单！（已自动载入你的 PK 榜）
              </div>
              <div className="mt-0.5 text-[11px] text-slate-200">
                对方记录：第 {incomingChallenge.week} 周 · CS336 实验台 {incomingChallenge.labsDone}/6 · 总部展品 {incomingChallenge.exhibitsDone}/14 · 商业估值 {formatShortRmb(incomingChallenge.valuationRmb)} · 完美度 {incomingChallenge.perfectionPct}%
              </div>
            </div>
            <span className="font-pixel bg-emerald-950/80 px-2.5 py-1 text-[10px] text-amber-300">
              开启漫游后点顶部「PK」即可六维对比
            </span>
          </div>
        )}

        {/* Route Choice Cards */}
        <div className="grid gap-4 md:grid-cols-2">
          {(['grad', 'enterprise'] as CareerRoute[]).map((routeId) => {
            const p = ROUTE_PROFILES[routeId];
            const active = selectedRoute === routeId;
            return (
              <button
                key={routeId}
                type="button"
                onClick={() => setSelectedRoute(routeId)}
                className={`cursor-pointer p-4 text-left transition-all ${
                  active
                    ? routeId === 'grad'
                      ? 'pixel-panel-cyan ring-2 ring-cyan-400'
                      : 'pixel-panel-amber ring-2 ring-amber-400'
                    : 'pixel-panel opacity-85 hover:opacity-100'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="font-pixel inline-block bg-slate-900 px-2 py-0.5 text-[10px] text-cyan-300">
                      {p.badge}
                    </span>
                    <h2 className="mt-1.5 flex items-center gap-2 text-lg font-black text-white">
                      {routeId === 'grad' ? (
                        <GraduationCap className="h-5 w-5 text-cyan-400" />
                      ) : (
                        <Building2 className="h-5 w-5 text-amber-400" />
                      )}
                      {p.title}
                    </h2>
                  </div>
                  <PixelSpritePortrait
                    character={routeId === 'grad' ? 'founder' : 'client_ceo'}
                    size={54}
                    animateWalk={active}
                  />
                </div>

                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{p.subtitle}</p>

                <div className="mt-3 grid grid-cols-3 gap-2 border-y border-slate-700/60 py-2.5 text-center">
                  <div className="bg-[#0c1020] p-1.5">
                    <div className="text-[10px] text-slate-400">起步现金 + 积分</div>
                    <div className="font-mono text-xs font-bold text-amber-400">
                      ¥{p.initialCashRmb.toLocaleString()} + {p.initialCredits}⚡
                    </div>
                  </div>
                  <div className="bg-[#0c1020] p-1.5">
                    <div className="text-[10px] text-slate-400">固定周开支</div>
                    <div className="font-mono text-xs font-bold text-rose-400">
                      -¥{p.fixedWeeklyOpsRmb.toLocaleString()}
                    </div>
                  </div>
                  <div className="bg-[#0c1020] p-1.5">
                    <div className="text-[10px] text-slate-400">通关现金目标</div>
                    <div className="font-mono text-xs font-bold text-emerald-400">
                      ¥{p.targetCashRmb.toLocaleString()}
                    </div>
                  </div>
                </div>

                <div className="mt-2.5 space-y-1">
                  {p.highlights.map((h) => (
                    <div key={h} className="flex items-start gap-1.5 text-xs text-emerald-200/90">
                      <span className="text-emerald-400">▸</span>
                      <span>{h}</span>
                    </div>
                  ))}
                </div>
              </button>
            );
          })}
        </div>

        {/* Start Bar */}
        <div className="pixel-panel mt-4 flex flex-col items-center justify-between gap-3 p-4 sm:flex-row">
          <div className="flex w-full flex-1 items-center gap-3">
            <Terminal className="h-5 w-5 shrink-0 text-cyan-400" />
            <input
              type="text"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder={`输入你的工作室 / 公司代号（默认：${profile.defaultCompanyName}）`}
              className="pixel-panel-dark w-full px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => onStart(selectedRoute, customName || profile.defaultCompanyName, false)}
            className="pixel-btn-amber flex w-full shrink-0 items-center justify-center gap-2 px-5 py-2.5 text-sm font-black sm:w-auto cursor-pointer"
          >
            <Rocket className="h-4 w-4" />
            <span>以「{profile.title}」开启漫游</span>
          </button>

          <button
            type="button"
            onClick={() => onStart(selectedRoute, customName || 'AI 科普游学探索号', true)}
            title="专为课堂教学与零基础大众打造：¥500,000 经费 + 2,500⚡ + 赠送 RTX 4090 + 零破产压力！"
            className="pixel-btn-emerald flex w-full shrink-0 items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-black sm:w-auto cursor-pointer"
          >
            <GraduationCap className="h-4 w-4" />
            <span>自由科普游学模式</span>
          </button>

          {onImportSave && (
            <>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="pixel-btn flex w-full shrink-0 items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-bold text-cyan-200 sm:w-auto cursor-pointer"
              >
                <Upload className="h-4 w-4" />
                <span>导入存档</span>
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                onChange={handleImportFile}
                className="hidden"
              />
            </>
          )}
        </div>
        {onImportSave && localSlots.length > 0 && (
          <div className="pixel-panel-dark mt-3 border-emerald-500/40 p-3">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-bold text-emerald-300">
                <Save className="h-3.5 w-3.5" />
                <span>一键读取本地槽位继续漫游</span>
              </span>
              <span className="font-mono text-[10px] text-slate-500">
                已发现 {localSlots.length} 个本地手动存档
              </span>
            </div>
            <div className="grid gap-2 sm:grid-cols-3">
              {localSlots.map((slot) => (
                <button
                  key={slot.idx}
                  type="button"
                  onClick={async () => {
                    try {
                      const rec = JSON.parse((await readGameRecord(SLOT_KEYS[slot.idx]))??'null');
                      const res = onImportSave(rec.snapshot);
                      if (!res.ok) setImportError(res.message);
                    } catch { setImportError('未能读取该槽位的通讯档案，请检查浏览器存储。'); }
                  }}
                  className="pixel-panel flex cursor-pointer items-center justify-between gap-2 p-2 text-left transition-colors hover:border-emerald-400"
                >
                  <div className="min-w-0">
                    <div className="truncate text-xs font-black text-white">
                      槽位 {slot.idx + 1} · {slot.companyName}
                    </div>
                    <div className="font-mono text-[10px] text-amber-300">
                      W{slot.week} · ¥{Math.round(slot.cashRmb).toLocaleString()}
                    </div>
                    <div className="truncate font-mono text-[9px] text-slate-500">{slot.savedAt}</div>
                  </div>
                  <span className="pixel-btn-emerald shrink-0 px-2 py-1 text-[10px] font-bold">
                    <Play className="h-3 w-3" />
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {importError && (
          <div className="mt-2 text-center text-xs font-bold text-rose-400">{importError}</div>
        )}

        <div className="mt-3 flex flex-wrap items-center justify-center gap-4 text-xs text-slate-400">
          <span className="flex items-center gap-1">
            <Cpu className="h-3.5 w-3.5 text-cyan-500" /> 14 座独立定制像素总部 · 星屿四端设备 (Q/F) · 6 轨混响音景 · 离线 PWA 支持 · 3 槽位存档
          </span>
          <button
            type="button"
            onClick={() => setGuideOpen((v) => !v)}
            className="text-amber-300 underline hover:text-amber-200 cursor-pointer"
          >
            {guideOpen ? '收起完整玩法与课堂直链速览 ▲' : '📖 完整玩法、快捷键与课堂直链速览 ▼'}
          </button>
        </div>

        {guideOpen && (
          <div className="pixel-panel-dark mt-2.5 grid gap-2.5 p-3.5 text-left text-[11px] text-slate-300 sm:grid-cols-3">
            <div>
              <div className="font-black text-cyan-300">🚶 像素开放世界</div>
              <p className="mt-1 leading-relaxed">
                WASD / 点击地面漫游 14 大厂、星光咖啡馆与四季喷泉广场；按 <code className="text-amber-300">1~9</code> 秒开底部星露谷快捷栏，按 <code className="text-amber-300">P</code> 拍拍立得明信片，按 <code className="text-amber-300">T</code> 问随身小像素 AI 导师！
              </p>
            </div>
            <div>
              <div className="font-black text-amber-300">📈 全真虚拟市场</div>
              <p className="mt-1 leading-relaxed">
                14 巨头多空股票 + 4 只 AI 主题 ETF 篮子 + 每周分红 + GPU 期货 + VC 融资敲钟 + 大厂门前快车道下单 + 后期发布你的第 15 巨头旗舰模型并现场试聊！
              </p>
            </div>
            <div>
              <div className="font-black text-emerald-300">🔬 零门槛科普到 CS336 &amp; 课堂直链</div>
              <p className="mt-1 leading-relaxed">
                内置 20 题防坑反诈、星屿手机 3 秒 AI 声音克隆实战来电、AI 百年简史馆、14 大模型 1v1 横评、现实电脑跑 Ollama 速查器、6 座浏览器真算 CS336 实验台；教师可直接使用 <code className="text-cyan-300">?mode=classroom&amp;jump=lab3</code> 带全班直达指定实验台！
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
