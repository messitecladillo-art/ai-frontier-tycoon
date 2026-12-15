import React from 'react';
import { Coffee, Gift, Mail, MailOpen, Sparkles, Tv, X } from 'lucide-react';
import { getActiveTownFestival } from '@/engine/game/npcSchedule';
import {
  CAFE_ESPRESSO_PRICE_RMB,
  CAFE_ESPRESSO_STAMINA,
  GIFT_BY_ID,
  GIFT_CATALOG,
  getUnlockedMailboxLetters,
  type GiftId,
} from '@/engine/game/stardewLife';
import { getNextWeekForecast } from '@/engine/game/virtualMarket';
import { getGameSeason } from '@/engine/world/rpgSceneRenderer';
import { COMPANY_SCENES } from '@/engine/game/worldData';
import type { GameState } from '@/engine/game/types';

interface MailboxModalProps {
  open: boolean;
  gameState: GameState;
  onClose: () => void;
  onClaimLetter: (letterId: string) => void;
  onReadLetter: (letterId: string) => void;
}

export const MailboxModal: React.FC<MailboxModalProps> = ({
  open,
  gameState,
  onClose,
  onClaimLetter,
  onReadLetter,
}) => {
  const letters = React.useMemo(() => getUnlockedMailboxLetters(gameState), [gameState]);
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const latestLettersRef = React.useRef({ letters, readLetters: gameState.comms.readLetters });
  latestLettersRef.current = { letters, readLetters: gameState.comms.readLetters };

  React.useEffect(() => {
    if (!open) return;
    const { letters: currLetters, readLetters } = latestLettersRef.current;
    const firstUnread = currLetters.find((m) => !readLetters.includes(m.id));
    setSelectedId(firstUnread?.id ?? currLetters[currLetters.length - 1]?.id ?? null);
  }, [open, letters.length]);
  React.useEffect(() => {
    if (open && selectedId && !gameState.comms.readLetters.includes(selectedId)) onReadLetter(selectedId);
  }, [open,selectedId,gameState.comms.readLetters,onReadLetter]);

  if (!open) return null;

  const activeLetter = letters.find((m) => m.id === selectedId) ?? letters[letters.length - 1];
  const isClaimed = activeLetter ? gameState.claimedMailIds.includes(activeLetter.id) : false;
  const tvForecast = getNextWeekForecast(gameState.week);
  const tvSeason = getGameSeason(gameState.week);
  const tvFest = getActiveTownFestival(gameState.week);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs">
      <div className="pixel-panel flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden">
        <div className="flex items-center justify-between border-b-2 border-slate-800 bg-[#101528] p-4">
          <div className="flex items-center gap-2.5">
            <Mail className="h-5 w-5 text-amber-400" />
            <div>
              <h2 className="text-base font-black text-white">📬 门口温馨信箱 &amp; 📺 晨间算力电视台</h2>
              <p className="text-xs text-slate-400">
                已寄达 {letters.length} 封信 · 未领取心意{' '}
                {letters.filter((m) => !gameState.claimedMailIds.includes(m.id)).length} 封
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

        {/* Stardew Morning CRT TV Broadcast Strip */}
        <div className="border-b border-cyan-500/30 bg-[#081224] px-4 py-2.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 font-black text-cyan-300">
              <Tv className="h-4 w-4 text-amber-400" />
              📺 智算晨间预报台 · 第 {gameState.week} 周 {tvSeason.emoji} {tvSeason.label}
              {tvFest ? ` · 🎉 本周盛典：${tvFest.title}` : ''}
            </span>
            <span className="font-mono text-[10px] text-emerald-300">
              密探可信度 {tvForecast.confidencePct}% · 看好：{tvForecast.expectedWinners}
            </span>
          </div>
          <p className="mt-1 text-[11px] leading-snug text-amber-100">
            📡 下周风向：{tvForecast.headline} <span className="text-cyan-300">（建议：{tvForecast.suggestedPlay}）</span>
          </p>
        </div>

        <div className="grid min-h-0 flex-1 overflow-hidden md:grid-cols-12">
          {/* Left Letter List */}
          <div className="space-y-1.5 overflow-y-auto border-b border-slate-800 bg-[#0b1020] p-3 md:col-span-5 md:border-r md:border-b-0">
            {[...letters].reverse().map((mail) => {
              const claimed = gameState.comms.readLetters.includes(mail.id);
              const selected = activeLetter?.id === mail.id;
              return (
                <button
                  key={mail.id}
                  type="button"
                  onClick={() => setSelectedId(mail.id)}
                  className={`flex w-full items-start gap-2.5 p-2.5 text-left transition-all cursor-pointer ${
                    selected
                      ? 'pixel-panel-amber'
                      : claimed
                      ? 'pixel-panel-dark opacity-75 hover:opacity-100'
                      : 'pixel-panel-cyan'
                  }`}
                >
                  <span className="text-lg">{mail.senderEmoji}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="truncate text-xs font-black text-white">{mail.senderName}</span>
                      {!claimed ? (
                        <span className="font-pixel bg-amber-400 px-1 py-0.5 text-[8px] font-black text-slate-950">
                          NEW
                        </span>
                      ) : (
                        <MailOpen className="h-3 w-3 text-slate-500" />
                      )}
                    </div>
                    <div className="truncate text-[11px] text-slate-300">{mail.subject}</div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Warm Parchment Letter Reader */}
          <div className="flex flex-col justify-between overflow-y-auto bg-[#12172b] p-5 md:col-span-7">
            {activeLetter ? (
              <>
                <div>
                  <div className="mb-3 flex items-center gap-2 border-b border-slate-700/70 pb-3">
                    <span className="text-2xl">{activeLetter.senderEmoji}</span>
                    <div>
                      <h3 className="text-base font-black text-amber-200">{activeLetter.subject}</h3>
                      <div className="text-xs text-slate-400">
                        寄件人：{activeLetter.senderName} · {activeLetter.senderRole}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3 rounded border border-amber-500/25 bg-[#191522] p-4 text-sm leading-relaxed text-amber-50">
                    <p className="text-xs text-amber-300/80">亲爱的 {gameState.companyName} 主理人：</p>
                    {activeLetter.body.map((para, i) => (
                      <p key={i}>{para}</p>
                    ))}
                    <p className="pt-2 text-right text-xs font-bold text-amber-300">
                      —— {activeLetter.senderName}
                    </p>
                  </div>
                </div>

                {/* Attached Gift / Money / Credits */}
                {(activeLetter.rewardCashRmb ||
                  activeLetter.rewardCredits ||
                  activeLetter.rewardGiftId) && (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-3">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                      <span className="text-slate-400">信封附件：</span>
                      {activeLetter.rewardCashRmb && (
                        <span className="bg-amber-950/80 px-2 py-0.5 font-bold text-amber-300">
                          +¥{activeLetter.rewardCashRmb.toLocaleString()}
                        </span>
                      )}
                      {activeLetter.rewardCredits && (
                        <span className="bg-cyan-950/80 px-2 py-0.5 font-bold text-cyan-300">
                          +{activeLetter.rewardCredits}⚡
                        </span>
                      )}
                      {activeLetter.rewardGiftId && (
                        <span className="bg-emerald-950/80 px-2 py-0.5 font-bold text-emerald-300">
                          {GIFT_BY_ID[activeLetter.rewardGiftId].emoji}{' '}
                          {GIFT_BY_ID[activeLetter.rewardGiftId].name} ×1
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={isClaimed}
                      onClick={() => onClaimLetter(activeLetter.id)}
                      className={`px-4 py-1.5 text-xs font-black cursor-pointer ${
                        isClaimed ? 'pixel-btn text-emerald-300 opacity-75' : 'pixel-btn-emerald'
                      }`}
                    >
                      {isClaimed ? '✓ 心意已查收' : '✨ 收下信封附件'}
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="py-12 text-center text-xs text-slate-400">暂无来信</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

interface CafeBaristaShopModalProps {
  open: boolean;
  gameState: GameState;
  onClose: () => void;
  onBuyGift: (giftId: GiftId) => void;
  onDrinkEspresso: () => void;
}

export const CafeBaristaShopModal: React.FC<CafeBaristaShopModalProps> = ({
  open,
  gameState,
  onClose,
  onBuyGift,
  onDrinkEspresso,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs">
      <div className="pixel-panel flex max-h-[88vh] w-full max-w-5xl flex-col overflow-hidden">
        <div className="flex items-center justify-between border-b-2 border-slate-800 bg-[#14121f] p-4">
          <div className="flex items-center gap-2.5">
            <Coffee className="h-5 w-5 text-amber-400" />
            <div>
              <h2 className="text-base font-black text-white">
                ☕ 星光咖啡馆吧台 · 提神特调 &amp; 掌门人赠礼专柜
              </h2>
              <p className="text-xs text-slate-400">
                当前现金 ¥{gameState.cashRmb.toLocaleString()} · 精力 {gameState.stamina}/100 ·
                送出掌门人最爱礼物可立涨 ♥+2 并解锁隐藏回赠！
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
          {/* House Espresso Bar */}
          <div className="pixel-panel-amber flex flex-wrap items-center justify-between gap-3 p-3.5">
            <div className="flex items-center gap-3">
              <span className="text-2xl">☕</span>
              <div>
                <div className="text-sm font-black text-white">星光夜航手冲美式（店长特调）</div>
                <div className="text-xs text-amber-200/90">
                  瞬间恢复 +{CAFE_ESPRESSO_STAMINA} 专注精力，适合连续逛遍东西先锋三区大厂！
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onDrinkEspresso}
              disabled={gameState.cashRmb < CAFE_ESPRESSO_PRICE_RMB || gameState.stamina >= 100}
              className="pixel-btn-emerald px-4 py-2 text-xs font-black disabled:opacity-50 cursor-pointer"
            >
              {gameState.stamina >= 100
                ? '精力已满'
                : `点一杯提神 (¥${CAFE_ESPRESSO_PRICE_RMB})`}
            </button>
          </div>

          {/* 8 Curated Pixel Gifts */}
          <div>
            <div className="mb-2 flex items-center gap-1.5 text-xs font-black text-cyan-300">
              <Gift className="h-4 w-4" />
              <span>AI 圈限定手伴礼物（买完在任意掌门人对话中点击「🎁 送礼物」赠送）</span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {GIFT_CATALOG.map((gift) => {
                const owned = gameState.giftInventory[gift.id] ?? 0;
                const lovedNames = gift.lovedBy.map((cid) => COMPANY_SCENES[cid].npcName).join('、');
                return (
                  <div key={gift.id} className="pixel-panel-dark flex flex-col justify-between p-3">
                    <div>
                      <div className="flex items-start justify-between gap-1">
                        <span className="text-2xl">{gift.emoji}</span>
                        <span className="font-mono text-xs font-black text-amber-300">
                          ¥{gift.priceRmb}
                        </span>
                      </div>
                      <div className="mt-1.5 text-xs font-black text-white">{gift.name}</div>
                      <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
                        {gift.description}
                      </p>
                      <div className="mt-2 flex items-center gap-1 text-[10px] text-rose-300">
                        <Sparkles className="h-3 w-3 shrink-0" />
                        <span className="truncate">最爱：{lovedNames}</span>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-800 pt-2">
                      <span className="font-mono text-[10px] text-emerald-300">背包 ×{owned}</span>
                      <button
                        type="button"
                        disabled={gameState.cashRmb < gift.priceRmb}
                        onClick={() => onBuyGift(gift.id)}
                        className="pixel-btn-amber px-2.5 py-1 text-[11px] font-black disabled:opacity-45 cursor-pointer"
                      >
                        购入
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
