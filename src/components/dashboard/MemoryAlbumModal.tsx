import React from 'react';
import { CloudRain, Disc3, Film, Heart, History, Image as ImageIcon, MapPin, Pause, Play, RotateCcw, Sparkles, Timer, X } from 'lucide-react';
import {
  ensureAudioUnlocked,
  getCurrentBgmTrack,
  getJukeboxOverride,
  getRainOverride,
  isRainAmbienceActive,
  pixelSfx,
  setJukeboxOverride,
  setRainOverride,
  type BgmTrackId,
} from '@/engine/audio/pixelSfx';
import { computeAiLiteracyRank } from '@/engine/game/aiLiteracyQuiz';
import { HEART5_BONDS } from '@/engine/game/bondsAndDecor';
import { CAFE_CROSSOVERS } from '@/engine/game/npcSchedule';
import { FOUNDER_STORIES, OFFICE_MEMENTOS, STORY_CUTSCENES } from '@/engine/game/storyData';
import { ALL_COMPANIES } from '@/engine/game/worldData';
import type { CompanyId, GameState, WorldSceneId } from '@/engine/game/types';
import { withBase } from '@/engine/world/assetUrl';
import { HQ_EXHIBITS } from '@/engine/world/companyInteriorData';
import { HQ_ATMOSPHERE_PROFILES } from '@/engine/world/hqAtmosphereRenderer';
import { PixelSpritePortrait } from '@/components/studio/PixelSpritePortrait';

interface MemoryAlbumModalProps {
  musicFirst?: boolean;
  open: boolean;
  gameState: GameState;
  onClose: () => void;
  onJumpScene: (scene: WorldSceneId) => void;
  onReplayCutscene: (cutsceneId: string) => void;
}

const JUKEBOX_TRACKS: Array<{
  id: BgmTrackId;
  emoji: string;
  title: string;
  mood: string;
}> = [
  { id: 'piano', emoji: '🎹', title: '雨夜微光（去月球风钢琴曲）', mood: '温柔怀旧 · 适合深夜独处与阅读' },
  { id: 'town', emoji: '🌻', title: '算力小镇微风（星露谷风木琴）', mood: '晴朗轻快 · 适合逛街与日常打卡' },
  { id: 'cafe', emoji: '☕', title: '星光咖啡馆夜航（Lo-Fi 爵士七和弦）', mood: '慵懒治愈 · 极佳写代码/学习伴侣' },
  { id: 'festival', emoji: '🎉', title: '喷泉广场狂欢（季度盛典进行曲）', mood: '欢快振奋 · 庆祝里程碑与突破' },
  { id: 'lab', emoji: '🔬', title: 'CS336 脉冲核心（低保真合成器）', mood: '专注沉浸 · 实验与交易思考专用' },
  { id: 'stargaze', emoji: '🌌', title: '算力奇点·星河八音盒（隐藏彩蛋曲）', mood: '晶莹空灵 · 深夜自习与放空疗愈神器' },
];

export const MemoryAlbumModal: React.FC<MemoryAlbumModalProps> = ({
  musicFirst,
  open,
  gameState,
  onClose,
  onJumpScene,
  onReplayCutscene,
}) => {
  const [tab, setTab] = React.useState<'mementos' | 'gallery' | 'jukebox' | 'timeline'>(
    musicFirst ? 'jukebox' : 'mementos'
  );
  const [selectedGalleryId, setSelectedGalleryId] = React.useState<CompanyId>('nvidia');
  const [lockedTrack, setLockedTrack] = React.useState<BgmTrackId | null>(() => getJukeboxOverride());
  const [rainLock, setRainLock] = React.useState<boolean | null>(() => getRainOverride());
  const [pomoPresetMin, setPomoPresetMin] = React.useState<25 | 15 | 5>(25);
  const [pomoSecondsLeft, setPomoSecondsLeft] = React.useState(25 * 60);
  const [pomoRunning, setPomoRunning] = React.useState(false);
  const [pomoSessionsDone, setPomoSessionsDone] = React.useState(0);
  const [voicedCompanyId, setVoicedCompanyId] = React.useState<CompanyId | null>(null);

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  React.useEffect(() => {
    if (!pomoRunning) return;
    const t = window.setInterval(() => {
      setPomoSecondsLeft((prev) => {
        if (prev <= 1) {
          setPomoRunning(false);
          setPomoSessionsDone((n) => n + 1);
          pixelSfx.focusBell();
          return pomoPresetMin * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [pomoRunning, pomoPresetMin]);

  if (!open) return null;

  const totalHearts = Object.values(gameState.friendship).reduce((s, v) => s + (v ?? 0), 0);
  const rank = computeAiLiteracyRank(gameState);
  const completedLabs = Object.values(gameState.completedLabs).filter(Boolean).length;

  // Build Player's Personalized Emotional Journey Timeline
  const timelineEntries: Array<{ badge: string; title: string; detail: string; done: boolean }> = [
    {
      badge: '序幕',
      title: `雨夜启程：「${gameState.companyName}」诞生`,
      detail: `带着打破 AI 信息差的初心，与伴侣「${gameState.botCustomName || '小像素 Bot'}」推开了城中村小房间的门。`,
      done: true,
    },
    {
      badge: '应用层',
      title: `拜访全球大厂 · 收集 ${gameState.unlockedMementos.length}/14 件记忆信物`,
      detail:
        gameState.unlockedMementos.length > 0
          ? `已完成 ${gameState.completedAppTaskIds.length} 份实战委托，收获掌门人总计 ${totalHearts} 颗羁绊之心。`
          : '快去东西先锋三大街区结识 14 位 AI 掌门人吧！',
      done: gameState.unlockedMementos.length > 0,
    },
    {
      badge: '算力独立',
      title:
        gameState.stack.ownedGpuIds.length > 0
          ? `点亮属于自己的 ${gameState.stack.ownedGpuIds.length} 套 GPU 算力集群`
          : '待解锁：找皮衣老黄抱回人生第一张显卡',
      detail:
        gameState.stack.ownedGpuIds.length > 0
          ? '深夜散热风扇响起的那一刻，大模型真正呼吸在你的桌边。'
          : '攒够现金与算力积分去西区绿厂抵扣购卡！',
      done: gameState.stack.ownedGpuIds.length > 0,
    },
    {
      badge: '小镇温情',
      title: `咖啡馆夜谈 ${gameState.seenCafeCrossoverIds.length}/${CAFE_CROSSOVERS.length} · 广场盛典 ${gameState.claimedFestivalWeeks.length} 次`,
      detail: `${(gameState.ownedDecorIds ?? []).includes('orange_cat_turing') ? '已收养像素橘猫「图灵」趴在地毯打呼噜！' : '去基地装潢可以收养橘猫「图灵」哦！'} 伴侣已进化至 V${gameState.botEvolutionTier ?? 1}。`,
      done: gameState.seenCafeCrossoverIds.length > 0 || gameState.claimedFestivalWeeks.length > 0,
    },
    {
      badge: '原理深潜',
      title: `Stanford CS336 真算实验台通关 ${completedLabs}/6`,
      detail: `当前 AI 认知段位：${rank.badge} · ${rank.title} (${rank.score}/100)，盲测竞技场胜场 ${(gameState.solvedArenaIds ?? []).length}/8。`,
      done: completedLabs > 0,
    },
    {
      badge: '终章星辰',
      title: gameState.market.ownModel.launched
        ? `全球第 15 巨头「${gameState.market.ownModel.modelName}」跻身 Arena #${gameState.market.ownModel.arenaRank}`
        : '待解锁：发布你自己的旗舰大模型成为全球第 15 大厂商',
      detail: gameState.market.ownModel.launched
        ? `当前账面现金 ¥${gameState.cashRmb.toLocaleString()}，无尽智算沙盒之路永无止境！`
        : '满足中后期门槛后前往「全球智算交易所 → 自研巨头」发布你的旗舰模型！',
      done: gameState.market.ownModel.launched,
    },
  ];

  const activeTrackNow = lockedTrack ?? getCurrentBgmTrack();
  const rainNow = rainLock !== null ? rainLock : isRainAmbienceActive();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs">
      <div className="pixel-panel flex max-h-[88vh] w-full max-w-5xl flex-col overflow-hidden">
        {/* Header */}
        <div className="border-b-2 border-slate-800 bg-[#101528] p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Sparkles className="h-5 w-5 text-amber-400" />
              <div>
                <h2 className="text-base font-black text-white">
                  记忆信物相册 · 像素音乐盒 · 智算成长编年史
                </h2>
                <p className="text-xs text-slate-400">
                  已收集信物 {gameState.unlockedMementos.length}/14 · 总羁绊 {totalHearts} ♥ · 已解锁故事{' '}
                  {Math.max(1, gameState.seenCutsceneIds.length)}/6 幕
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="pixel-btn p-1.5 text-slate-300 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setTab('mementos')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-black cursor-pointer ${
                tab === 'mementos' ? 'pixel-btn-amber' : 'pixel-btn text-slate-300'
              }`}
            >
              <Heart className="h-3.5 w-3.5" />
              <span>信物与 6 幕剧情回放</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('gallery')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-black cursor-pointer ${
                tab === 'gallery' ? 'pixel-btn-emerald' : 'pixel-btn text-slate-300'
              }`}
            >
              <ImageIcon className="h-3.5 w-3.5" />
              <span>🏛️ 14 巨头艺术画廊 ({(gameState.inspectedExhibitIds ?? []).length}/14)</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('jukebox')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-black cursor-pointer ${
                tab === 'jukebox' ? 'pixel-btn-cyan' : 'pixel-btn text-slate-300'
              }`}
            >
              <Disc3 className="h-3.5 w-3.5" />
              <span>🎵 Lo-Fi 音乐盒点唱机</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('timeline')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-black cursor-pointer ${
                tab === 'timeline' ? 'pixel-btn-emerald' : 'pixel-btn text-slate-300'
              }`}
            >
              <History className="h-3.5 w-3.5" />
              <span>📜 我的智算编年史</span>
            </button>
          </div>
        </div>

        {/* TAB 1: MEMENTOS & CUTSCENES */}
        {tab === 'mementos' && (
          <div className="space-y-4 overflow-y-auto p-4">
            <div className="pixel-panel-dark p-3.5">
              <div className="mb-2 flex items-center gap-2 text-xs font-black text-amber-300">
                <Film className="h-4 w-4" />
                <span>已解锁故事章节（随时重温《去月球》式实景编排过场）</span>
              </div>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {Object.values(STORY_CUTSCENES).map((cs) => {
                  const seen = gameState.seenCutsceneIds.includes(cs.id) || cs.id === 'prologue';
                  return (
                    <button
                      key={cs.id}
                      type="button"
                      disabled={!seen}
                      onClick={() => {
                        onClose();
                        onReplayCutscene(cs.id);
                      }}
                      className={`p-2.5 text-left text-xs cursor-pointer ${
                        seen
                          ? 'pixel-panel-cyan hover:border-amber-300'
                          : 'border border-slate-800 bg-slate-950 opacity-50'
                      }`}
                    >
                      <div className="font-pixel text-[9px] text-amber-300">{cs.chapterTag}</div>
                      <div className="mt-0.5 font-black text-white">
                        {seen ? cs.title : '？？？待触发剧情'}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              {ALL_COMPANIES.map((c) => {
                const unlocked = gameState.unlockedMementos.includes(c.id);
                const hearts = gameState.friendship[c.id] ?? 0;
                const memento = OFFICE_MEMENTOS[c.id];
                const bond5 = HEART5_BONDS[c.id];
                return (
                  <div
                    key={c.id}
                    className={`flex items-start gap-3 p-3 ${
                      unlocked ? 'pixel-panel-emerald' : 'pixel-panel-dark'
                    }`}
                  >
                    <div className="pixel-panel-dark flex h-16 w-16 shrink-0 items-center justify-center">
                      <PixelSpritePortrait character={c.npcSprite} size={58} animateWalk={unlocked} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <div>
                          <span className="text-xs font-black text-white">{c.npcName}</span>
                          <span className="ml-1.5 text-[10px]" style={{ color: c.accentColor }}>
                            {c.shortName}
                          </span>
                        </div>
                        <div className="flex items-center gap-0.5">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Heart
                              key={i}
                              className={`h-3 w-3 ${
                                i < hearts ? 'fill-rose-400 text-rose-400' : 'text-slate-700'
                              }`}
                            />
                          ))}
                        </div>
                      </div>

                      {unlocked ? (
                        <>
                          <div className="mt-1 flex items-center gap-1.5">
                            <span
                              className="inline-block h-2.5 w-2.5"
                              style={{ backgroundColor: memento.color }}
                            />
                            <span className="text-xs font-black text-amber-300">{memento.name}</span>
                          </div>
                          <p className="mt-1 text-[11px] italic leading-relaxed text-emerald-100/90">
                            {memento.memoryQuote}
                          </p>
                          {hearts >= 5 && bond5 && (
                            <div className="mt-1 rounded bg-rose-950/50 px-2 py-1 text-[10px] font-bold text-rose-200">
                              💖 5♥ 永久祝福已激活：{bond5.perkLabel}
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-slate-400">
                          <span>完成「{c.shortName}」委托解锁专属陈列信物</span>
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onJumpScene(c.id);
                            }}
                            className="pixel-btn-cyan shrink-0 px-2 py-0.5 text-[10px] font-black cursor-pointer"
                          >
                            去拜访
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 2: COZY LO-FI STUDY JUKEBOX */}
        {tab === 'jukebox' && (
          <div className="space-y-4 overflow-y-auto p-4 text-xs">
            <div className="pixel-panel-cyan flex flex-wrap items-center justify-between gap-3 p-3.5">
              <div>
                <div className="text-sm font-black text-white">
                  🎵 6 轨混响合成点唱机 · 治愈系 AI 伴学桌搭
                </div>
                <p className="mt-0.5 text-[11px] text-cyan-100/90">
                  点选任意曲目锁定循环播放，搭配柔和雨声白噪音，让游戏变成你写代码或学习 AI 时的桌面治愈伴侣！
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    ensureAudioUnlocked();
                    const next = !rainNow;
                    setRainOverride(next);
                    setRainLock(next);
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-black cursor-pointer ${
                    rainNow ? 'pixel-btn-emerald' : 'pixel-btn text-slate-300'
                  }`}
                >
                  <CloudRain className="h-3.5 w-3.5" />
                  <span>{rainNow ? '🌧️ 柔和雨声：开启' : '🌧️ 开启雨夜白噪音'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setJukeboxOverride(null);
                    setRainOverride(null);
                    setLockedTrack(null);
                    setRainLock(null);
                  }}
                  className="pixel-btn px-3 py-1.5 text-xs font-bold text-amber-200 cursor-pointer"
                >
                  恢复自动随场景切歌
                </button>
              </div>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              {JUKEBOX_TRACKS.map((tr) => {
                const isPlaying = activeTrackNow === tr.id;
                const isLocked = lockedTrack === tr.id;
                return (
                  <button
                    key={tr.id}
                    type="button"
                    onClick={() => {
                      ensureAudioUnlocked();
                      setJukeboxOverride(tr.id);
                      setLockedTrack(tr.id);
                    }}
                    className={`flex items-center justify-between gap-3 p-3.5 text-left transition-all cursor-pointer ${
                      isPlaying ? 'pixel-panel-amber' : 'pixel-panel-dark hover:border-cyan-400'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{tr.emoji}</span>
                      <div>
                        <div className="font-black text-white">{tr.title}</div>
                        <div className="mt-0.5 text-[10px] text-slate-300">{tr.mood}</div>
                      </div>
                    </div>
                    <span className="font-pixel text-[9px] font-black text-amber-300">
                      {isLocked ? '🔒 播放中' : isPlaying ? '▶ 播放中' : '点播'}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Spirit-City-Style Lo-Fi Pixel Pomodoro Study Companion */}
            <div className="pixel-panel-dark space-y-3 border-amber-500/40 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Timer className="h-4 w-4 text-amber-400" />
                  <span className="text-sm font-black text-amber-200">
                    🍅 Lo-Fi 像素伴学番茄钟（把游戏放副屏陪你学习 / 写代码！）
                  </span>
                </div>
                <span className="font-mono text-xs font-bold text-emerald-300">
                  本次已完成专注：{pomoSessionsDone} 轮
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 bg-[#070b17] p-3">
                <div className="font-mono text-3xl font-black tracking-widest text-cyan-300">
                  {String(Math.floor(pomoSecondsLeft / 60)).padStart(2, '0')}:
                  {String(pomoSecondsLeft % 60).padStart(2, '0')}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {([25, 15, 5] as const).map((min) => (
                    <button
                      key={min}
                      type="button"
                      onClick={() => {
                        setPomoRunning(false);
                        setPomoPresetMin(min);
                        setPomoSecondsLeft(min * 60);
                      }}
                      className={`px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                        pomoPresetMin === min ? 'pixel-btn-cyan' : 'pixel-btn text-slate-300'
                      }`}
                    >
                      {min === 5 ? '☕ 5分小憩' : `🍅 ${min}分专注`}
                    </button>
                  ))}
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      ensureAudioUnlocked();
                      setPomoRunning((r) => !r);
                    }}
                    className={`flex items-center gap-1 px-4 py-1.5 text-xs font-black cursor-pointer ${
                      pomoRunning ? 'pixel-btn-amber' : 'pixel-btn-emerald'
                    }`}
                  >
                    {pomoRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    <span>{pomoRunning ? '暂停专注' : '开始专注'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPomoRunning(false);
                      setPomoSecondsLeft(pomoPresetMin * 60);
                    }}
                    className="pixel-btn p-1.5 text-slate-300 cursor-pointer"
                    title="重置计时器"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <p className="text-[11px] text-slate-400">
                💡 推荐搭配：「🌌 算力奇点·星河八音盒」或「☕ 星光咖啡馆夜航」+ 开启柔和雨夜白噪音，倒计时结束会响起温柔风铃提示！
              </p>
            </div>
          </div>
        )}

        {/* TAB 3: PERSONAL AI JOURNEY CHRONICLE TIMELINE */}
        {tab === 'gallery' && (() => {
          const activeComp =
            ALL_COMPANIES.find((c) => c.id === selectedGalleryId) ?? ALL_COMPANIES[0];
          const activeEx = HQ_EXHIBITS[activeComp.id];
          const activeAtmo = HQ_ATMOSPHERE_PROFILES[activeComp.id];
          const activeCollected = (gameState.inspectedExhibitIds ?? []).includes(activeEx.id);
          return (
            <div className="flex-1 space-y-4 overflow-y-auto p-4 text-xs">
              {/* Highlighted HQ Pixel Art Showcase Lightbox */}
              <div className="pixel-panel-dark grid gap-4 border-amber-500/40 p-3.5 lg:grid-cols-[1.25fr_1fr]">
                <div className="relative overflow-hidden border-2 border-slate-700 bg-[#080c1a]">
                  <img
                    src={withBase(`/scenes/hq_${activeComp.id}.webp`)}
                    onError={(e) => {
                      e.currentTarget.src = withBase(`/scenes/hq_${activeComp.id}.png`);
                    }}
                    alt={`${activeComp.name} 专属像素总部内景`}
                    className="pixelated block aspect-video w-full object-cover"
                  />
                  <span
                    className="font-pixel absolute top-2 left-2 bg-black/80 px-2 py-0.5 text-[10px] font-bold text-white"
                    style={{ borderLeft: `3px solid ${activeComp.accentColor}` }}
                  >
                    {activeEx.hallTitle}
                  </span>
                </div>
                <div className="flex flex-col justify-between space-y-2.5">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-pixel text-[10px] text-cyan-300">
                        {activeComp.name} · {activeEx.cityTag}
                      </span>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-black ${
                          activeCollected
                            ? 'bg-emerald-900/70 text-emerald-200'
                            : 'bg-amber-900/60 text-amber-200'
                        }`}
                      >
                        {activeCollected ? '✓ 已打卡馆藏' : '✨ 待进馆打卡 (+35⚡)'}
                      </span>
                    </div>
                    <h3 className="text-sm font-black text-white">{activeEx.title}</h3>
                    <p className="text-[11px] text-amber-200/90">{activeEx.subtitle}</p>
                    <p className="leading-relaxed text-slate-300">{activeEx.trivia}</p>
                    <div className="border-l-2 border-emerald-400 bg-emerald-950/25 px-2.5 py-1.5 text-[11px] text-emerald-100">
                      ✨ 动态氛围：{activeAtmo.themeLabel} · 💡 {activeEx.realWorldTakeaway}
                    </div>
                  </div>
                  <div className="flex items-center justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        onJumpScene(activeComp.id);
                        onClose();
                      }}
                      className="pixel-btn-amber flex items-center gap-1.5 px-4 py-1.5 text-xs font-black cursor-pointer"
                    >
                      <MapPin className="h-3.5 w-3.5" />
                      <span>一键瞬移进入「{activeComp.shortName}」大厅</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* 14-HQ Thumbnail Grid */}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
                {ALL_COMPANIES.map((c) => {
                  const ex = HQ_EXHIBITS[c.id];
                  const collected = (gameState.inspectedExhibitIds ?? []).includes(ex.id);
                  const selected = c.id === activeComp.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setSelectedGalleryId(c.id)}
                      className={`group overflow-hidden border text-left transition-all cursor-pointer ${
                        selected
                          ? 'border-amber-400 bg-amber-950/40 ring-1 ring-amber-400'
                          : collected
                          ? 'border-emerald-500/50 bg-emerald-950/20 hover:border-emerald-400'
                          : 'border-slate-800 bg-[#090d1c] hover:border-cyan-400/70'
                      }`}
                    >
                      <img
                        src={withBase(`/scenes/hq_${c.id}.webp`)}
                        onError={(e) => {
                          e.currentTarget.src = withBase(`/scenes/hq_${c.id}.png`);
                        }}
                        alt={c.shortName}
                        loading="lazy"
                        className="pixelated block aspect-video w-full object-cover"
                      />
                      <div className="p-1.5">
                        <div className="truncate text-[10px] font-black text-white">
                          {c.shortName}
                        </div>
                        <div className="flex items-center justify-between text-[9px] text-slate-400">
                          <span className="truncate">{c.npcName}</span>
                          <span className={collected ? 'text-emerald-300' : 'text-amber-300'}>
                            {collected ? '✓' : '✨'}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {tab === 'timeline' && (
          <div className="space-y-3 overflow-y-auto p-4 text-xs">
            <div className="pixel-panel-amber p-3.5">
              <div className="text-sm font-black text-white">
                📜 「{gameState.companyName}」的智算纪元编年史（第 {gameState.week} 周）
              </div>
              <p className="mt-1 text-[11px] text-amber-100/90">
                每一张显卡、每一次拒绝割韭菜诱惑、每一封妈妈的回信，都是属于你的独家回忆。
              </p>
            </div>

            <div className="space-y-2.5 border-l-2 border-cyan-500/40 pl-4">
              {timelineEntries.map((item) => (
                <div
                  key={item.badge}
                  className={`relative p-3 ${item.done ? 'pixel-panel-emerald' : 'pixel-panel-dark opacity-70'}`}
                >
                  <span
                    className={`absolute -left-[22px] top-4 h-3 w-3 rounded-full border-2 border-[#0e1326] ${
                      item.done ? 'bg-emerald-400' : 'bg-slate-600'
                    }`}
                  />
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-pixel bg-black/35 px-1.5 py-0.5 text-[9px] text-amber-300">
                      {item.badge}
                    </span>
                    <span className="text-[10px] font-bold text-emerald-300">
                      {item.done ? '★ 已达成' : '探索中...'}
                    </span>
                  </div>
                  <div className="mt-1 text-xs font-black text-white">{item.title}</div>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-slate-200">{item.detail}</p>
                </div>
              ))}
            </div>
            {/* Wave 28 (v30.0): Interactive 14-Founder Pixel Voice Box Wall */}
            <div className="pixel-panel-dark space-y-2.5 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-black text-cyan-300">
                  🎙️ 14 位全球 AI 掌门人 · 像素原声留声墙（点击听专属声调与寄语）
                </span>
                <span className="font-mono text-[10px] text-slate-400">
                  总羁绊 {totalHearts}/70 ♥
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 md:grid-cols-7">
                {ALL_COMPANIES.map((c) => {
                  const h = gameState.friendship[c.id] ?? 0;
                  const active = voicedCompanyId === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        const story = FOUNDER_STORIES[c.id];
                        pixelSfx.voiceBlip(story?.voicePitchHz ?? 460);
                        setVoicedCompanyId(c.id);
                      }}
                      className={`flex flex-col items-center border p-1.5 text-center transition cursor-pointer ${
                        active
                          ? 'border-amber-300 bg-amber-950/35'
                          : 'border-slate-800 bg-slate-950/75 hover:border-cyan-400/60'
                      }`}
                    >
                      <PixelSpritePortrait character={c.npcSprite} size={36} animateWalk={active} />
                      <span className="mt-0.5 truncate text-[10px] font-black text-white">
                        {c.npcName}
                      </span>
                      <span className="font-mono text-[9px] text-rose-400">
                        {h > 0 ? '♥'.repeat(h) : '初识'}
                      </span>
                    </button>
                  );
                })}
              </div>
              {voicedCompanyId && (() => {
                const c = ALL_COMPANIES.find((item) => item.id === voicedCompanyId);
                const story = FOUNDER_STORIES[voicedCompanyId];
                if (!c || !story) return null;
                const h = gameState.friendship[voicedCompanyId] ?? 0;
                const quote =
                  h >= 5 && HEART5_BONDS[voicedCompanyId]
                    ? HEART5_BONDS[voicedCompanyId].memoryQuote
                    : story.heartDialogues[Math.min(2, Math.max(0, h - 1))] ?? c.npcGreeting;
                return (
                  <div className="border-l-2 border-amber-400 bg-[#070b18] px-3 py-2 text-[11px] leading-relaxed text-amber-100">
                    <strong style={{ color: c.accentColor }}>
                      {c.npcName}（{c.shortName} · {story.voicePitchHz}Hz）：
                    </strong>
                    「{quote}」
                  </div>
                );
              })()}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
