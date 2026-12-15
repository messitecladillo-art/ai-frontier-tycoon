import React from 'react';
import { Cpu, Gift, Heart, Lightbulb, Microscope, Sparkles, Target, X } from 'lucide-react';
import { pixelSfx } from '@/engine/audio/pixelSfx';
import { HEART5_BONDS } from '@/engine/game/bondsAndDecor';
import { GIANT_MODEL_PROFILES } from '@/engine/game/modelRadar';
import { GIFT_CATALOG, type GiftId } from '@/engine/game/stardewLife';
import { FOUNDER_STORIES, OFFICE_MEMENTOS } from '@/engine/game/storyData';
import { COMPANY_SCENES } from '@/engine/game/worldData';
import type { CompanyId, GameState, LabId } from '@/engine/game/types';
import { PixelSpritePortrait } from '@/components/studio/PixelSpritePortrait';

interface RpgDialogueBoxProps {
  companyId: CompanyId;
  gameState: GameState;
  onClose: () => void;
  onChatHeart: (companyId: CompanyId) => { heartsAfter: number; gainedHeart: boolean };
  onGiveGift: (
    companyId: CompanyId,
    giftId: GiftId
  ) => { ok: boolean; tier?: 'loved' | 'liked'; reactionLine: string; heartsAfter: number };
  onOpenMissionModal: () => void;
  onClaimPerk: (companyId: CompanyId) => void;
  onEnterLab: (lab: LabId) => void;
}

export const RpgDialogueBox: React.FC<RpgDialogueBoxProps> = ({
  companyId,
  gameState,
  onClose,
  onChatHeart,
  onGiveGift,
  onOpenMissionModal,
  onClaimPerk,
  onEnterLab,
}) => {
  const company = COMPANY_SCENES[companyId];
  const story = FOUNDER_STORIES[companyId];
  const memento = OFFICE_MEMENTOS[companyId];
  const hearts = gameState.friendship[companyId] ?? 0;
  const alreadyChatted = gameState.chattedThisWeekIds.includes(companyId);
  const alreadyGifted = (gameState.giftedThisWeekIds ?? []).includes(companyId);
  const ownedGifts = GIFT_CATALOG.filter((g) => (gameState.giftInventory?.[g.id] ?? 0) > 0);
  const [giftTrayOpen, setGiftTrayOpen] = React.useState(false);
  const taskDone = gameState.completedAppTaskIds.includes(company.appTask.id);
  const perkClaimed = company.perk ? gameState.claimedPerkIds.includes(company.perk.id) : true;
  const companyAsset = gameState.market.companies[companyId];

  const [currentText, setCurrentText] = React.useState(company.npcGreeting);
  const [visibleChars, setVisibleChars] = React.useState(0);

  React.useEffect(() => {
    setCurrentText(company.npcGreeting);
  }, [company.npcGreeting, companyId]);

  React.useEffect(() => {
    setVisibleChars(0);
    let i = 0;
    const t = window.setInterval(() => {
      i += 2;
      setVisibleChars(i);
      if (i % 6 === 0) pixelSfx.voiceBlip(story.voicePitchHz);
      if (i >= currentText.length) window.clearInterval(t);
    }, 24);
    return () => window.clearInterval(t);
  }, [currentText, story.voicePitchHz]);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleHeartChat = () => {
    const res = onChatHeart(companyId);
    const tierIdx = Math.min(2, Math.max(0, res.heartsAfter - 1));
    setCurrentText(story.heartDialogues[tierIdx]);
  };

  return (
    <div className="pointer-events-auto absolute inset-x-0 bottom-0 z-30 p-3 sm:p-5">
      <div className="pixel-panel mx-auto max-w-5xl border-cyan-400/70 bg-[#0d1224]/95 p-4 shadow-2xl backdrop-blur-xs">
        <div className="flex flex-col gap-4 sm:flex-row">
          {/* Animated Founder Portrait & Stardew 5-Heart Meter */}
          <div className="flex shrink-0 flex-row items-center gap-3 sm:flex-col sm:items-center">
            <div className="pixel-panel-dark flex h-24 w-24 items-center justify-center border-2">
              <PixelSpritePortrait character={company.npcSprite} size={82} animateWalk />
            </div>
            <div className="text-left sm:text-center">
              <div className="text-sm font-black text-white">{company.npcName}</div>
              <div className="text-[11px] font-bold" style={{ color: company.accentColor }}>
                {company.shortName} · {company.npcRole}
              </div>
              <div className="mt-1 flex items-center gap-0.5 sm:justify-center">
                {Array.from({ length: 5 }).map((_, idx) => (
                  <Heart
                    key={idx}
                    className={`h-3.5 w-3.5 ${
                      idx < hearts ? 'fill-rose-400 text-rose-400' : 'text-slate-600'
                    }`}
                  />
                ))}
              </div>
              {companyAsset && (
                <div className="mt-1 font-mono text-[10px] text-slate-400">
                  {companyAsset.ticker} ¥{companyAsset.sharePriceRmb} ({companyAsset.weeklyChangePct >= 0 ? '+' : ''}
                  {companyAsset.weeklyChangePct}%)
                </div>
              )}
            </div>
          </div>

          {/* Right Typewriter Dialogue & RPG Branching Choices */}
          <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span
                    className="font-pixel px-1.5 py-0.5 text-[10px] font-black text-slate-950"
                    style={{ backgroundColor: company.accentColor }}
                  >
                    {company.tributeLabel}
                  </span>
                  <span className="text-slate-400">擅长：{story.favoriteTopic}</span>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="pixel-btn p-1 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div
                onClick={() => setVisibleChars(currentText.length)}
                className="pixel-panel-dark min-h-[76px] cursor-pointer p-3 text-sm leading-relaxed text-slate-100"
              >
                「{currentText.slice(0, visibleChars)}」
              </div>
            </div>

            {/* Optional Inline Gift Tray */}
            {giftTrayOpen && (
              <div className="pixel-panel-dark flex flex-wrap items-center gap-2 p-2.5 text-xs">
                {alreadyGifted ? (
                  <span className="text-slate-400">
                    这周已经送过「{company.npcName}」礼物啦，下周再来吧！
                  </span>
                ) : ownedGifts.length === 0 ? (
                  <span className="text-amber-200">
                    背包暂无礼物 —— 去「☕ 星光 AI 咖啡馆」吧台挑选小礼物，送出最爱可立涨 ♥+2！
                  </span>
                ) : (
                  ownedGifts.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => {
                        const res = onGiveGift(companyId, g.id);
                        setCurrentText(res.reactionLine);
                        setGiftTrayOpen(false);
                      }}
                      className="pixel-btn-amber flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold cursor-pointer"
                    >
                      <span>{g.emoji}</span>
                      <span>
                        {g.name} (×{gameState.giftInventory[g.id]})
                      </span>
                    </button>
                  ))
                )}
              </div>
            )}

            {/* RPG Dialogue Choices */}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleHeartChat}
                className="pixel-btn flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-rose-200 cursor-pointer"
              >
                <Heart className="h-3.5 w-3.5 text-rose-400" />
                <span>
                  {alreadyChatted ? '听听他的幕后心声' : '深入聊聊 AI 故事 (好感 ♥+1)'}
                </span>
              </button>

              {GIANT_MODEL_PROFILES[companyId] && (
                <button
                  type="button"
                  onClick={() => {
                    pixelSfx.letterOpen();
                    const p = GIANT_MODEL_PROFILES[companyId];
                    setCurrentText(
                      `【现实怎么用 ${company.shortName}？代表：${p.flagshipExample}】最适合：${p.bestForPlainCn} ｜ ⚠️ 避坑提醒：${p.watchOutPlainCn}`
                    );
                  }}
                  className="pixel-btn flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-cyan-200 cursor-pointer"
                >
                  <Lightbulb className="h-3.5 w-3.5 text-cyan-300" />
                  <span>现实怎么用你们家？</span>
                </button>
              )}

              {hearts >= 5 && HEART5_BONDS[companyId] && (
                <button
                  type="button"
                  onClick={() => {
                    pixelSfx.giftLoved();
                    const b = HEART5_BONDS[companyId];
                    setCurrentText(`【5♥ 终极羁绊 · ${b.memoryTitle}】${b.memoryQuote}（永久祝福生效：${b.perkLabel}）`);
                  }}
                  className="pixel-btn-amber flex items-center gap-1.5 px-3 py-1.5 text-xs font-black cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>5♥ 终极回忆</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setGiftTrayOpen((v) => !v)}
                className="pixel-btn flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-amber-200 cursor-pointer"
              >
                <Gift className="h-3.5 w-3.5 text-amber-400" />
                <span>
                  送礼物{ownedGifts.length > 0 ? ` (${ownedGifts.reduce((s, g) => s + (gameState.giftInventory[g.id] ?? 0), 0)})` : ''}
                </span>
              </button>

              <button
                type="button"
                onClick={onOpenMissionModal}
                className="pixel-btn-amber flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-black cursor-pointer"
              >
                {company.hasGpuShop ? (
                  <Cpu className="h-3.5 w-3.5" />
                ) : (
                  <Target className="h-3.5 w-3.5" />
                )}
                <span>
                  {company.hasGpuShop
                    ? taskDone
                      ? '🧥 逛老黄显卡直营柜台'
                      : '🎯 硬件委托 & 逛老黄显卡柜台'
                    : taskDone
                    ? `✓ 已获赠「${memento.shortTag}」· 复盘任务`
                    : `🎯 接下实战委托 (+¥${company.appTask.rewardCashRmb.toLocaleString()} · 赠纪念品)`}
                </span>
              </button>

              {company.perk && !perkClaimed && (
                <button
                  type="button"
                  onClick={() => {
                    onClaimPerk(companyId);
                    setCurrentText(`见面礼「${company.perk!.label}」已经放到你账户里啦，路上好好用！`);
                  }}
                  className="pixel-btn-cyan flex items-center gap-1.5 px-3 py-1.5 text-xs font-black cursor-pointer"
                >
                  <Gift className="h-3.5 w-3.5" />
                  <span>领取见面礼</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEnterLab(company.linkedLabId);
                }}
                className="pixel-btn flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-violet-300 cursor-pointer"
              >
                <Microscope className="h-3.5 w-3.5" />
                <span>推开后门 · {company.linkedLabId.toUpperCase()} 原理实验台</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="pixel-btn ml-auto flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-slate-300 cursor-pointer"
              >
                <Sparkles className="h-3 w-3 text-slate-400" />
                <span>继续逛逛</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
