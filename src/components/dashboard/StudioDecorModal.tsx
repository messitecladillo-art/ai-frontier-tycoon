import React from 'react';
import { Bot, CheckCircle2, Heart, Home, Lock, Shirt, Sparkles, X } from 'lucide-react';
import { pixelSfx } from '@/engine/audio/pixelSfx';
import {
  BOT_EVOLUTION_TIERS,
  computeLifeAndBondBonuses,
  HEART5_BONDS,
  STUDIO_DECOR_CATALOG,
  type StudioDecorItem,
} from '@/engine/game/bondsAndDecor';
import {
  getActiveOutfitId,
  setActiveOutfitId,
  WARDROBE_OUTFITS,
  type WardrobeOutfitId,
} from '@/engine/game/playerWardrobe';
import { COMPANY_SCENES } from '@/engine/game/worldData';
import type { GameState } from '@/engine/game/types';
import { PixelSpritePortrait } from '@/components/studio/PixelSpritePortrait';

interface StudioDecorModalProps {
  open: boolean;
  gameState: GameState;
  onClose: () => void;
  onBuyDecor: (id: StudioDecorItem['id']) => void;
  onEvolveBot: () => void;
  onRenameBot: (name: string) => void;
}

export const StudioDecorModal: React.FC<StudioDecorModalProps> = ({
  open,
  gameState,
  onClose,
  onBuyDecor,
  onEvolveBot,
  onRenameBot,
}) => {
  const [nameInput, setNameInput] = React.useState(gameState.botCustomName || '小像素 Bot');
  const [activeOutfit, setActiveOutfit] = React.useState<WardrobeOutfitId>(() => getActiveOutfitId());

  React.useEffect(() => {
    if (open) {
      setNameInput(gameState.botCustomName || '小像素 Bot');
      setActiveOutfit(getActiveOutfitId());
    }
  }, [open, gameState.botCustomName]);

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const ownedDecor = gameState.ownedDecorIds ?? [];
  const botTier = gameState.botEvolutionTier ?? 1;
  const currBot = BOT_EVOLUTION_TIERS[botTier];
  const nextBot = botTier < 3 ? BOT_EVOLUTION_TIERS[(botTier + 1) as 2 | 3] : null;
  const bonuses = computeLifeAndBondBonuses(gameState);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-xs">
      <div className="pixel-panel flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden">
        <div className="flex items-center justify-between border-b-2 border-slate-800 bg-[#12162a] p-4">
          <div className="flex items-center gap-2.5">
            <Home className="h-5 w-5 text-amber-400" />
            <div>
              <h2 className="text-base font-black text-white">
                🏡 温馨小窝装潢 · AI 伴侣进化 · 5♥ 掌门人羁绊祝福
              </h2>
              <p className="text-xs text-slate-400">
                当前现金 ¥{gameState.cashRmb.toLocaleString()} · 已购装潢 {ownedDecor.length}/
                {STUDIO_DECOR_CATALOG.length} · 已激活 5♥ 祝福 {bonuses.activeBondIds.length}/14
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

        <div className="space-y-4 overflow-y-auto p-4">
          {/* Section 1: Companion Bot Evolution & Custom Name */}
          <div className="pixel-panel-cyan p-4">
            <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3">
                <div className="pixel-panel-dark relative flex h-18 w-18 shrink-0 items-center justify-center">
                  <PixelSpritePortrait character="agent_bot" size={62} animateWalk />
                  <span className="font-pixel absolute -bottom-1 rounded bg-cyan-500 px-1 text-[8px] font-black text-slate-950">
                    LV.{botTier}
                  </span>
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Bot className="h-4 w-4 text-cyan-300" />
                    <span className="text-sm font-black text-white">
                      {gameState.botCustomName || '小像素 Bot'} · {currBot.name}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-cyan-100/90">{currBot.auraDesc}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <input
                      type="text"
                      maxLength={12}
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      className="pixel-panel-dark px-2 py-1 text-xs text-white focus:border-cyan-400 focus:outline-none"
                      placeholder="给伴侣起个名字"
                    />
                    <button
                      type="button"
                      onClick={() => onRenameBot(nameInput)}
                      className="pixel-btn px-2.5 py-1 text-[11px] font-bold text-cyan-200 cursor-pointer"
                    >
                      改名
                    </button>
                  </div>
                </div>
              </div>

              {nextBot ? (
                <button
                  type="button"
                  disabled={gameState.cashRmb < nextBot.upgradeCostRmb}
                  onClick={onEvolveBot}
                  className="pixel-btn-amber shrink-0 px-4 py-2.5 text-xs font-black disabled:opacity-45 cursor-pointer"
                >
                  ✨ 进化至 {nextBot.name} (¥{nextBot.upgradeCostRmb.toLocaleString()})
                </button>
              ) : (
                <span className="pixel-panel-emerald px-3 py-1.5 text-xs font-black text-emerald-200">
                  ★ 已达终极星辰奇点形态！
                </span>
              )}
            </div>
          </div>

          {/* Section 1b: Player Pixel Wardrobe & Founder Collab Skins */}
          <div className="pixel-panel-dark space-y-2.5 p-3.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="flex items-center gap-1.5 font-black text-cyan-300">
                <Shirt className="h-4 w-4 text-cyan-400" />
                👔 主角像素衣橱 · 专属光环与大佬联名换装（实时在世界漫游中生效！）
              </span>
              <span className="font-mono text-[10px] text-slate-400">
                已解锁 {WARDROBE_OUTFITS.filter((o) => o.isUnlocked(gameState)).length}/
                {WARDROBE_OUTFITS.length}
              </span>
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {WARDROBE_OUTFITS.map((outfit) => {
                const unlocked = outfit.isUnlocked(gameState);
                const equipped = activeOutfit === outfit.id;
                return (
                  <button
                    key={outfit.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => {
                      setActiveOutfitId(outfit.id);
                      setActiveOutfit(outfit.id);
                      pixelSfx.coin();
                    }}
                    className={`flex items-center gap-2.5 p-2.5 text-left transition-all cursor-pointer disabled:cursor-not-allowed ${
                      equipped
                        ? 'pixel-panel-amber'
                        : unlocked
                        ? 'pixel-panel hover:border-cyan-400'
                        : 'border border-slate-800 bg-slate-950/60 opacity-55'
                    }`}
                  >
                    <div className="pixel-panel-dark flex h-14 w-14 shrink-0 items-center justify-center">
                      <PixelSpritePortrait character={outfit.spriteId} size={48} animateWalk={equipped} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate text-xs font-black text-white">{outfit.name}</span>
                        {!unlocked ? (
                          <Lock className="h-3 w-3 shrink-0 text-slate-500" />
                        ) : equipped ? (
                          <span className="font-pixel text-[9px] text-amber-300">穿戴中</span>
                        ) : null}
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-[10px] text-slate-400">
                        {unlocked ? outfit.tagline : outfit.unlockHint}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section 2: 6 Stardew Studio Cozy Upgrades */}
          <div>
            <div className="mb-2 flex items-center gap-1.5 text-xs font-black text-amber-300">
              <Sparkles className="h-4 w-4" />
              <span>小窝实景装潢商店（购买后直接在家里画面中显现并永久生效！）</span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {STUDIO_DECOR_CATALOG.map((item) => {
                const owned = ownedDecor.includes(item.id);
                return (
                  <div
                    key={item.id}
                    className={`flex flex-col justify-between p-3 ${
                      owned ? 'pixel-panel-emerald' : 'pixel-panel-dark'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-2xl">{item.emoji}</span>
                        <span className="font-mono text-xs font-black text-amber-300">
                          ¥{item.priceRmb.toLocaleString()}
                        </span>
                      </div>
                      <div className="mt-1 text-xs font-black text-white">{item.name}</div>
                      <p className="mt-1 text-[11px] text-slate-300">{item.description}</p>
                      <div className="mt-1.5 text-[10px] font-bold text-emerald-300">
                        {item.effectText}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={owned || gameState.cashRmb < item.priceRmb}
                      onClick={() => onBuyDecor(item.id)}
                      className={`mt-3 flex w-full items-center justify-center gap-1 py-1.5 text-xs font-black cursor-pointer ${
                        owned
                          ? 'pixel-btn text-emerald-300 opacity-75'
                          : 'pixel-btn-amber disabled:opacity-45'
                      }`}
                    >
                      {owned ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" /> 已添置到小窝
                        </>
                      ) : (
                        <span>添置到我的基地</span>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section 3: Active 5-Heart Founder Bond Blessings */}
          <div className="pixel-panel-dark p-3.5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-black text-rose-300">
                <Heart className="h-4 w-4 fill-rose-400 text-rose-400" />
                已激活的 5♥ 掌门人终极羁绊祝福 ({bonuses.activeBondIds.length}/14)
              </span>
              <span className="font-mono text-[11px] text-cyan-300">
                总计：API -{bonuses.apiDiscountPct}% · 电费 -{bonuses.gpuPowerDiscountPct}% · 幻觉 -
                {bonuses.hallucinationReducePct}% · 每周 +¥{bonuses.weeklyCashBonusRmb} / +
                {bonuses.weeklyCreditsBonus}⚡
              </span>
            </div>

            {bonuses.activeBondIds.length === 0 ? (
              <p className="text-xs text-slate-400">
                在星光咖啡馆买掌门人最爱礼物送礼 + 聊天 + 做委托，任意掌门人好感满 5♥ 即可解锁独家回忆与永久被动祝福！
              </p>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {bonuses.activeBondIds.map((cid) => {
                  const bond = HEART5_BONDS[cid];
                  const comp = COMPANY_SCENES[cid];
                  return (
                    <div key={cid} className="border border-rose-500/35 bg-rose-950/20 p-2.5 text-xs">
                      <div className="font-black text-white">
                        {comp.npcName} · {bond.title}
                      </div>
                      <div className="mt-0.5 text-[11px] text-emerald-300">{bond.perkLabel}</div>
                      <p className="mt-1 text-[10px] italic text-rose-100/90">{bond.memoryQuote}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
