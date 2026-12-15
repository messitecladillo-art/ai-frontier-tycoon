import { communicationPatch } from '@/engine/game/communicationEvents';
import { pixelSfx, setBgmMuted, setSfxMuted } from '@/engine/audio/pixelSfx';
import { findNewlyUnlockedAchievements } from '@/engine/game/achievements';
import { AI_TERM_PUZZLES, scoreTermChallengeReward } from '@/engine/game/aiTermChallenge';
import { ARENA_BATTLE_CASES } from '@/engine/game/arenaBattle';
import { BOT_EVOLUTION_TIERS, STUDIO_DECOR_CATALOG } from '@/engine/game/bondsAndDecor';
import { BULLETIN_COMMISSIONS } from '@/engine/game/bulletinEngine';
import { MORAL_DILEMMA_EVENTS } from '@/engine/game/dilemmaEvents';
import { CAFE_CROSSOVERS, getActiveTownFestival } from '@/engine/game/npcSchedule';
import {
  CAFE_ESPRESSO_PRICE_RMB,
  CAFE_ESPRESSO_STAMINA,
  evaluateGiftReaction,
  GIFT_BY_ID,
  MAILBOX_LETTERS,
} from '@/engine/game/stardewLife';
import { createInitialGameState } from '@/engine/game/economyEngine';
import { sanitizeRestoredGameState, validateSavePayload } from '@/engine/game/saveSanitizer';
import { HQ_EXHIBITS } from '@/engine/world/companyInteriorData';
import { COMPANY_SCENES } from '@/engine/game/worldData';
import { mergeUnique, type GameActions, type SliceContext } from './types';

type LifeAndMetaActions = Pick<
  GameActions,
  | 'communicate'
  | 'startRoute'
  | 'resetGame'
  | 'continueEndlessMode'
  | 'dismissWeeklyReport'
  | 'toggleSfxMute'
  | 'toggleBgmMute'
  | 'tickClock'
  | 'waterStudioPlant'
  | 'petCompanionBot'
  | 'chatWithFounder'
  | 'triggerCutscene'
  | 'finishCutscene'
  | 'sleepInBedToAdvanceWeek'
  | 'claimTownFestivalReward'
  | 'watchCafeCrossover'
  | 'claimMailboxLetter'
  | 'buyGiftAtCafe'
  | 'drinkCafeEspresso'
  | 'giveGiftToFounder'
  | 'recordQuizAnswer'
  | 'completeBulletinCommission'
  | 'claimTermPuzzleReward'
  | 'claimGpuCoolingReward'
  | 'buyStudioDecor'
  | 'evolveCompanionBot'
  | 'renameCompanionBot'
  | 'petStudioCat'
  | 'syncAchievements'
  | 'resolveMoralDilemma'
  | 'solveArenaBattle'
  | 'inspectHqExhibit'
  | 'importSaveState'
  | 'setActiveView'
  | 'enterScene'
  | 'dismissCrisisModal'
>;

export function createLifeAndMetaSlice({ set, write, get }: SliceContext): LifeAndMetaActions {
  return {
      communicate: (action) => {
        const patch = communicationPatch(get(), action);
        if (Object.keys(patch).length) write(patch);
      },

      startRoute: (route, customName, classroomSandbox = false) => {
        const next = createInitialGameState(route, true);
        if (customName && customName.trim()) {
          next.companyName = customName.trim();
        } else if (classroomSandbox) {
          next.companyName = 'AI 科普游学探索号';
        }
        if (classroomSandbox) {
          next.cashRmb = 500000;
          next.computeCredits = 2500;
          next.fixedWeeklyOpsRmb = 0;
          next.endlessMode = true;
          next.maxWeeks = 24;
          next.stack = {
            ...next.stack,
            ownedGpuIds: ['rtx-4090'],
            activeGpuId: 'rtx-4090',
          };
          next.activeCutsceneId = null;
          next.latestToast = {
            id: Date.now(),
            text: '🎓 已进入「自由科普游学模式」：¥50万游学经费 + 2500⚡ + 免费 RTX 4090 + 零破产压力，自由逛遍 14 大厂与 6 大 CS336 实验台！',
            tone: 'emerald',
          };
        } else {
          next.activeCutsceneId = 'prologue';
        }
        next.activeCrisisModalId = null;
        next.sfxMuted = get().sfxMuted;
        next.bgmMuted = get().bgmMuted;
        setSfxMuted(next.sfxMuted);
        setBgmMuted(next.bgmMuted);
        pixelSfx.levelUp();
        set(next);
      },

      resetGame: () => {
        const muted = get().sfxMuted;
        const bMuted = get().bgmMuted;
        set({ ...createInitialGameState('grad', false), sfxMuted: muted, bgmMuted: bMuted });
      },

      continueEndlessMode: () => {
        const state = get();
        pixelSfx.levelUp();
        set({
          endlessMode: true,
          gameOutcome: 'playing',
          pendingWeeklyReportWeek: null,
          maxWeeks: Math.max(state.maxWeeks, state.week + 12),
          latestToast: {
            id: Date.now(),
            text: '♾️ 已进入无尽智算沙盒模式！尽情冲刺 IPO、收购算力集群与 Chatbot Arena #1！',
            tone: 'amber',
          },
        });
      },

      dismissWeeklyReport: () => set({ pendingWeeklyReportWeek: null }),

      toggleSfxMute: () => {
        const nextMuted = !get().sfxMuted;
        setSfxMuted(nextMuted);
        if (!nextMuted) pixelSfx.coin();
        set({ sfxMuted: nextMuted });
      },

      toggleBgmMute: () => {
        const nextMuted = !get().bgmMuted;
        setBgmMuted(nextMuted);
        set({ bgmMuted: nextMuted });
      },

      tickClock: (deltaMinutes) => {
        const state = get();
        if (!state.started || state.activeCutsceneId || state.pendingWeeklyReportWeek !== null) {
          return;
        }
        const nextMin = Math.min(1410, state.timeOfDayMinutes + deltaMinutes);
        if (nextMin !== state.timeOfDayMinutes) {
          set({ timeOfDayMinutes: nextMin });
        }
      },

      waterStudioPlant: () => {
        const state = get();
        if (state.wateredPlantToday) {
          set({
            latestToast: {
              id: Date.now(),
              text: '🌿 窗台绿植今天已经浇过水啦，叶片油亮有精神！',
              tone: 'emerald',
            },
          });
          return;
        }
        pixelSfx.waterPlant();
        const hasHydro = (state.ownedDecorIds ?? []).includes('hydro_greenhouse');
        const staminaGain = hasHydro ? 25 : 12;
        const creditGain = hasHydro ? 30 : 0;
        set({
          wateredPlantToday: true,
          stamina: Math.min(100, state.stamina + staminaGain),
          computeCredits: state.computeCredits + creditGain,
          reputation: Math.min(100, state.reputation + 1),
          timeOfDayMinutes: Math.min(1410, state.timeOfDayMinutes + 15),
          latestToast: {
            id: Date.now(),
            text: hasHydro
              ? `🪴 给水培温室绿植浇了晨露！专注精力 +${staminaGain} · 生态灵感 +${creditGain}⚡`
              : '🌿 给龟背竹浇了晨露！专注精力 +12 · 心情愉悦（声誉 +1）',
            tone: 'emerald',
          },
        });
      },

      petCompanionBot: () => {
        const state = get();
        const botName = state.botCustomName || '小像素 Bot';
        const botTier = state.botEvolutionTier ?? 1;
        const petCredits = BOT_EVOLUTION_TIERS[botTier].dailyPetCredits;
        pixelSfx.heartUp();
        if (state.pettedBotToday) {
          set({
            latestToast: {
              id: Date.now(),
              text: `♥ ${botName} 开心得转了个圈：“主人，今天也要元气满满哦！”`,
              tone: 'cyan',
            },
          });
          return;
        }
        set({
          pettedBotToday: true,
          stamina: Math.min(100, state.stamina + 10),
          computeCredits: state.computeCredits + petCredits,
          latestToast: {
            id: Date.now(),
            text: `♥ 摸了摸 ${botName} (${BOT_EVOLUTION_TIERS[botTier].name})！精力 +10 · 整理出 +${petCredits}⚡ 算力积分！`,
            tone: 'cyan',
          },
        });
      },

      chatWithFounder: (companyId) => {
        const state = get();
        const prevHearts = state.friendship[companyId] ?? 0;
        const alreadyChatted = state.chattedThisWeekIds.includes(companyId);
        if (alreadyChatted || prevHearts >= 5) {
          return { heartsAfter: prevHearts, gainedHeart: false };
        }
        const nextHearts = Math.min(5, prevHearts + 1);
        pixelSfx.heartUp();
        set({
          friendship: { ...state.friendship, [companyId]: nextHearts },
          chattedThisWeekIds: [...state.chattedThisWeekIds, companyId],
          stamina: Math.max(0, state.stamina - 6),
          timeOfDayMinutes: Math.min(1410, state.timeOfDayMinutes + 35),
          reputation: Math.min(100, state.reputation + 1),
          latestToast: {
            id: Date.now(),
            text: `♥ 与「${COMPANY_SCENES[companyId].npcName}」深聊一番，好感度升至 ${nextHearts}/5 颗心！`,
            tone: 'amber',
          },
        });
        return { heartsAfter: nextHearts, gainedHeart: true };
      },

      triggerCutscene: (cutsceneId) => {
        set({ activeCutsceneId: cutsceneId });
      },

      finishCutscene: () => {
        const state = get();
        const cid = state.activeCutsceneId;
        if (!cid) return;
        set({
          activeCutsceneId: null,
          seenCutsceneIds: mergeUnique(state.seenCutsceneIds, [cid]),
        });
      },

      sleepInBedToAdvanceWeek: () => {
        pixelSfx.sleepLullaby();
        get().advanceWeek();
      },

      claimTownFestivalReward: () => {
        const state = get();
        const fest = getActiveTownFestival(state.week);
        if (!fest) return { ok: false, message: '本周非庆典周' };
        if (state.claimedFestivalWeeks.includes(state.week)) {
          return { ok: false, message: '本周庆典津贴已领取' };
        }
        pixelSfx.festivalFanfare();
        const nextFriendship = { ...state.friendship };
        for (const hid of fest.hostIds) {
          nextFriendship[hid] = Math.min(5, (nextFriendship[hid] ?? 0) + 1);
        }
        set({
          cashRmb: state.cashRmb + fest.rewardCashRmb,
          computeCredits: state.computeCredits + fest.rewardCredits,
          reputation: Math.min(100, state.reputation + fest.rewardReputation),
          friendship: nextFriendship,
          claimedFestivalWeeks: [...state.claimedFestivalWeeks, state.week],
          latestToast: {
            id: Date.now(),
            text: `🎉 参加「${fest.title}」！现金 +¥${fest.rewardCashRmb.toLocaleString()} · 积分 +${fest.rewardCredits}⚡ · 嘉宾好感全体 ♥+1！`,
            tone: 'amber',
          },
        });
        return { ok: true, message: '领取成功' };
      },

      watchCafeCrossover: (crossoverId) => {
        const state = get();
        const scene = CAFE_CROSSOVERS.find((c) => c.id === crossoverId);
        if (!scene) return { ok: false, firstTime: false };
        const firstTime = !state.seenCafeCrossoverIds.includes(crossoverId);
        if (!firstTime) return { ok: true, firstTime: false };
        pixelSfx.heartUp();
        const [p1, p2] = scene.participants;
        set({
          computeCredits: state.computeCredits + scene.rewardCredits,
          friendship: {
            ...state.friendship,
            [p1]: Math.min(5, (state.friendship[p1] ?? 0) + 1),
            [p2]: Math.min(5, (state.friendship[p2] ?? 0) + 1),
          },
          seenCafeCrossoverIds: [...state.seenCafeCrossoverIds, crossoverId],
          timeOfDayMinutes: Math.min(1410, state.timeOfDayMinutes + 30),
          latestToast: {
            id: Date.now(),
            text: `☕ 旁听咖啡馆夜谈获益匪浅！算力积分 +${scene.rewardCredits}⚡ · 两位掌门人好感 ♥+1！`,
            tone: 'cyan',
          },
        });
        return { ok: true, firstTime: true };
      },

      claimMailboxLetter: (letterId) => {
        const state = get();
        const mail = MAILBOX_LETTERS.find((m) => m.id === letterId);
        if (!mail || !mail.condition(state)) {
          return { ok: false, message: '该信件尚未寄达' };
        }
        if (state.claimedMailIds.includes(letterId)) {
          return { ok: false, message: '信件附件已查收' };
        }
        pixelSfx.letterOpen();
        const nextInv = { ...state.giftInventory };
        if (mail.rewardGiftId) {
          nextInv[mail.rewardGiftId] = (nextInv[mail.rewardGiftId] ?? 0) + 1;
        }
        const rewardParts: string[] = [];
        if (mail.rewardCashRmb) rewardParts.push(`+¥${mail.rewardCashRmb.toLocaleString()}`);
        if (mail.rewardCredits) rewardParts.push(`+${mail.rewardCredits}⚡`);
        if (mail.rewardGiftId) {
          const g = GIFT_BY_ID[mail.rewardGiftId];
          rewardParts.push(`${g.emoji}${g.name} ×1`);
        }
        set({
          cashRmb: state.cashRmb + (mail.rewardCashRmb ?? 0),
          computeCredits: state.computeCredits + (mail.rewardCredits ?? 0),
          giftInventory: nextInv,
          claimedMailIds: [...state.claimedMailIds, letterId],
          comms: {...state.comms, readLetters: [...new Set([...state.comms.readLetters, letterId])]},
          latestToast: {
            id: Date.now(),
            text: `📬 已收下「${mail.senderName}」的来信心意：${rewardParts.join(' · ')}`,
            tone: 'amber',
          },
        });
        return { ok: true, message: '已查收' };
      },

      buyGiftAtCafe: (giftId) => {
        const state = get();
        const gift = GIFT_BY_ID[giftId];
        if (!gift) return { ok: false, message: '未找到礼物' };
        if (state.cashRmb < gift.priceRmb) {
          pixelSfx.error();
          return { ok: false, message: `现金不足（需要 ¥${gift.priceRmb}）` };
        }
        pixelSfx.coin();
        set({
          cashRmb: state.cashRmb - gift.priceRmb,
          giftInventory: {
            ...state.giftInventory,
            [giftId]: (state.giftInventory[giftId] ?? 0) + 1,
          },
          latestToast: {
            id: Date.now(),
            text: `🎁 购入「${gift.emoji} ${gift.name}」！去拜访大厂掌门人送礼可快速拉满好感！`,
            tone: 'amber',
          },
        });
        return { ok: true, message: '购买成功' };
      },

      drinkCafeEspresso: () => {
        const state = get();
        if (state.cashRmb < CAFE_ESPRESSO_PRICE_RMB) {
          pixelSfx.error();
          return { ok: false, message: `现金不足（需要 ¥${CAFE_ESPRESSO_PRICE_RMB}）` };
        }
        pixelSfx.waterPlant();
        const nextStamina = Math.min(100, state.stamina + CAFE_ESPRESSO_STAMINA);
        set({
          cashRmb: state.cashRmb - CAFE_ESPRESSO_PRICE_RMB,
          stamina: nextStamina,
          timeOfDayMinutes: Math.min(1410, state.timeOfDayMinutes + 15),
          latestToast: {
            id: Date.now(),
            text: `☕ 喝下一杯星光手冲美式！精力恢复至 ${nextStamina}/100！`,
            tone: 'emerald',
          },
        });
        return { ok: true, message: '提神成功' };
      },

      giveGiftToFounder: (companyId, giftId) => {
        const state = get();
        const ownedQty = state.giftInventory[giftId] ?? 0;
        const prevHearts = state.friendship[companyId] ?? 0;
        if (ownedQty <= 0) {
          return { ok: false, reactionLine: '背包里没有这件礼物，去星光咖啡馆吧台买一件吧！', heartsAfter: prevHearts };
        }
        if (state.giftedThisWeekIds.includes(companyId)) {
          return {
            ok: false,
            reactionLine: '这周已经送过他礼物啦，下周再来续缘吧！',
            heartsAfter: prevHearts,
          };
        }
        const reaction = evaluateGiftReaction(companyId, giftId);
        const nextHearts = Math.min(5, prevHearts + reaction.heartsDelta);
        const nextInv = { ...state.giftInventory, [giftId]: ownedQty - 1 };
        if ((nextInv[giftId] ?? 0) <= 0) delete nextInv[giftId];

        if (reaction.tier === 'loved') pixelSfx.giftLoved();
        else pixelSfx.heartUp();

        set({
          giftInventory: nextInv,
          friendship: { ...state.friendship, [companyId]: nextHearts },
          giftedThisWeekIds: [...state.giftedThisWeekIds, companyId],
          computeCredits: state.computeCredits + reaction.creditsBonus,
          reputation: Math.min(100, state.reputation + (reaction.tier === 'loved' ? 3 : 1)),
          latestToast: {
            id: Date.now(),
            text:
              reaction.tier === 'loved'
                ? `💖 命中「${COMPANY_SCENES[companyId].npcName}」最爱礼物！好感 +${reaction.heartsDelta}♥ (${nextHearts}/5) · 回赠 +${reaction.creditsBonus}⚡！`
                : `🎁 赠礼成功！好感 +1♥ (${nextHearts}/5) · 回赠 +${reaction.creditsBonus}⚡`,
            tone: reaction.tier === 'loved' ? 'amber' : 'emerald',
          },
        });
        return {
          ok: true,
          tier: reaction.tier,
          reactionLine: reaction.reactionLine,
          heartsAfter: nextHearts,
        };
      },

      recordQuizAnswer: (questionId, rewardCredits) => {
        const state = get();
        if (state.answeredQuizIds.includes(questionId)) {
          return { firstTime: false };
        }
        pixelSfx.coin();
        set({
          answeredQuizIds: [...state.answeredQuizIds, questionId],
          computeCredits: state.computeCredits + rewardCredits,
          reputation: Math.min(100, state.reputation + 1),
          latestToast: {
            id: Date.now(),
            text: `🧠 认知辟谣闯关答对！算力积分 +${rewardCredits}⚡`,
            tone: 'emerald',
          },
        });
        return { firstTime: true };
      },

      completeBulletinCommission: (commissionId) => {
        const state = get();
        const item = BULLETIN_COMMISSIONS.find((b) => b.id === commissionId);
        if (!item) return { ok: false, message: '未找到悬赏委托' };
        const key = `${state.week}:${commissionId}`;
        if ((state.completedBulletinIds ?? []).includes(key)) {
          return { ok: false, message: '本周已完成该公告栏委托' };
        }
        pixelSfx.levelUp();
        set({
          cashRmb: state.cashRmb + item.rewardCashRmb,
          computeCredits: state.computeCredits + item.rewardCredits,
          reputation: Math.min(100, state.reputation + item.rewardReputation),
          stamina: Math.max(0, state.stamina - 10),
          timeOfDayMinutes: Math.min(1410, state.timeOfDayMinutes + 40),
          completedBulletinIds: [...(state.completedBulletinIds ?? []), key],
          latestToast: {
            id: Date.now(),
            text: `📋 完成小镇悬赏「${item.title}」！+¥${item.rewardCashRmb.toLocaleString()} · +${item.rewardCredits}⚡ · 声望 +${item.rewardReputation}`,
            tone: 'emerald',
          },
        });
        return { ok: true, message: '交付成功' };
      },

      claimTermPuzzleReward: (puzzleId, cluesRevealed) => {
        const state = get();
        const puzzle = AI_TERM_PUZZLES.find((p) => p.id === puzzleId);
        if (!puzzle) return { ok: false, message: '未找到谜题' };
        const key = `term:${state.week}:${puzzleId}`;
        if ((state.completedBulletinIds ?? []).includes(key)) {
          return { ok: false, message: '本周已破解过该术语谜题' };
        }
        const reward = scoreTermChallengeReward(cluesRevealed);
        pixelSfx.levelUp();
        set({
          cashRmb: state.cashRmb + reward.cashRmb,
          computeCredits: state.computeCredits + reward.credits,
          reputation: Math.min(100, state.reputation + 1),
          completedBulletinIds: [...(state.completedBulletinIds ?? []), key],
          latestToast: {
            id: Date.now(),
            text: `🧩 猜中「${puzzle.answer}」！${reward.rankLabel} +¥${reward.cashRmb} · +${reward.credits}⚡`,
            tone: 'amber',
          },
        });
        return { ok: true, message: '破谜领奖成功' };
      },

      claimGpuCoolingReward: (tokensServedK) => {
        const state = get();
        const key = `cool:${state.week}`;
        if ((state.completedBulletinIds ?? []).includes(key)) {
          return { ok: false, message: '本周已领取机房液冷运维津贴' };
        }
        pixelSfx.levelUp();
        set({
          cashRmb: state.cashRmb + 1200,
          computeCredits: state.computeCredits + 90,
          reputation: Math.min(100, state.reputation + 1),
          completedBulletinIds: [...(state.completedBulletinIds ?? []), key],
          latestToast: {
            id: Date.now(),
            text: `❄️ 机房运维保卫战大捷（稳态输出 ${tokensServedK}K Tok）！赢得 +¥1,200 · +90⚡ 津贴！`,
            tone: 'cyan',
          },
        });
        return { ok: true, message: '领取成功' };
      },

      buyStudioDecor: (decorId) => {
        const state = get();
        const item = STUDIO_DECOR_CATALOG.find((d) => d.id === decorId);
        if (!item) return { ok: false, message: '未找到装潢物品' };
        if ((state.ownedDecorIds ?? []).includes(decorId)) {
          return { ok: false, message: '已购入该基地装潢' };
        }
        if (state.cashRmb < item.priceRmb) {
          pixelSfx.error();
          return { ok: false, message: `现金不足（需 ¥${item.priceRmb.toLocaleString()}）` };
        }
        pixelSfx.giftLoved();
        set({
          cashRmb: state.cashRmb - item.priceRmb,
          ownedDecorIds: [...(state.ownedDecorIds ?? []), decorId],
          reputation: Math.min(100, state.reputation + 2),
          latestToast: {
            id: Date.now(),
            text: `🏡 已为温馨小窝添置「${item.emoji} ${item.name}」！效果已永久激活！`,
            tone: 'amber',
          },
        });
        return { ok: true, message: '添置成功' };
      },

      evolveCompanionBot: () => {
        const state = get();
        const curr = state.botEvolutionTier ?? 1;
        if (curr >= 3) return { ok: false, message: '已达最高星辰奇点形态' };
        const nextTier = (curr + 1) as 2 | 3;
        const spec = BOT_EVOLUTION_TIERS[nextTier];
        if (state.cashRmb < spec.upgradeCostRmb) {
          pixelSfx.error();
          return { ok: false, message: `现金不足（升级需 ¥${spec.upgradeCostRmb.toLocaleString()}）` };
        }
        pixelSfx.festivalFanfare();
        set({
          cashRmb: state.cashRmb - spec.upgradeCostRmb,
          botEvolutionTier: nextTier,
          reputation: Math.min(100, state.reputation + 4),
          latestToast: {
            id: Date.now(),
            text: `✨ ${state.botCustomName || '小像素 Bot'} 成功进化为「${spec.name}」！每日抚摸 +${spec.dailyPetCredits}⚡ · 每周自动创收 +¥${spec.weeklyAutoIncomeRmb}！`,
            tone: 'cyan',
          },
        });
        return { ok: true, message: '进化成功' };
      },

      renameCompanionBot: (name) => {
        const clean = name.trim().slice(0, 12);
        if (!clean) return;
        pixelSfx.coin();
        set({
          botCustomName: clean,
          latestToast: {
            id: Date.now(),
            text: `🤖 已将你的 AI 伴侣命名为「${clean}」！`,
            tone: 'cyan',
          },
        });
      },

      petStudioCat: () => {
        const state = get();
        if (!(state.ownedDecorIds ?? []).includes('orange_cat_turing')) return;
        pixelSfx.heartUp();
        if (state.pettedCatToday) {
          set({
            latestToast: {
              id: Date.now(),
              text: '🐱 橘猫「图灵」翻了个肚皮发出呼噜声：“喵呜~”（今天已经撸过啦！）',
              tone: 'amber',
            },
          });
          return;
        }
        set({
          pettedCatToday: true,
          stamina: Math.min(100, state.stamina + 15),
          computeCredits: state.computeCredits + 20,
          latestToast: {
            id: Date.now(),
            text: '🐱 撸了撸胖橘猫「图灵」！瞬间治愈：精力 +15 · 踩键盘敲出 +20⚡！',
            tone: 'amber',
          },
        });
      },

      syncAchievements: () => {
        const state = get();
        if (!state.started) return [];
        const newly = findNewlyUnlockedAchievements(state);
        if (newly.length === 0) return [];
        const totalCredits = newly.reduce((s, a) => s + a.rewardCredits, 0);
        const titles = newly.map((a) => `${a.emoji}「${a.title}」`).join('、');
        pixelSfx.festivalFanfare();
        set({
          unlockedAchievementIds: [
            ...(state.unlockedAchievementIds ?? []),
            ...newly.map((a) => a.id),
          ],
          computeCredits: state.computeCredits + totalCredits,
          latestToast: {
            id: Date.now() + 3,
            text: `🏆 成就解锁：${titles}（奖励 +${totalCredits}⚡）`,
            tone: 'amber',
          },
        });
        return newly.map((a) => a.id);
      },

      resolveMoralDilemma: (dilemmaId, choiceId) => {
        const state = get();
        const ev = MORAL_DILEMMA_EVENTS.find((d) => d.id === dilemmaId);
        if (!ev) return { ok: false, message: '未找到抉择事件' };
        if ((state.resolvedDilemmaIds ?? []).includes(dilemmaId)) {
          return { ok: false, message: '已处理该抉择' };
        }
        const choice = ev.choices.find((c) => c.id === choiceId);
        if (!choice) return { ok: false, message: '无效选项' };

        const nextFriendship = { ...state.friendship };
        for (const cid of choice.heartBoostIds ?? []) {
          nextFriendship[cid] = Math.min(5, (nextFriendship[cid] ?? 0) + 1);
        }
        if (choice.reputationDelta >= 0) pixelSfx.giftLoved();
        else pixelSfx.coin();

        set({
          cashRmb: state.cashRmb + choice.cashDelta,
          computeCredits: state.computeCredits + choice.creditsDelta,
          reputation: Math.max(0, Math.min(100, state.reputation + choice.reputationDelta)),
          friendship: nextFriendship,
          resolvedDilemmaIds: [...(state.resolvedDilemmaIds ?? []), dilemmaId],
          latestToast: {
            id: Date.now(),
            text: `${ev.emoji} 已做出关键抉择：${choice.label}`,
            tone: choice.reputationDelta >= 0 ? 'emerald' : 'amber',
          },
        });
        return { ok: true, message: '已记录抉择' };
      },

      solveArenaBattle: (caseId) => {
        const state = get();
        const item = ARENA_BATTLE_CASES.find((c) => c.id === caseId);
        if (!item) return { ok: false, message: '未找到盲测场次' };
        if ((state.solvedArenaIds ?? []).includes(caseId)) {
          return { ok: false, message: '该场盲测已通关' };
        }
        pixelSfx.levelUp();
        const nextOwnModel = state.market.ownModel.launched
          ? {
              ...state.market.ownModel,
              arenaElo: state.market.ownModel.arenaElo + 12,
            }
          : state.market.ownModel;
        set({
          cashRmb: state.cashRmb + item.rewardCashRmb,
          computeCredits: state.computeCredits + item.rewardCredits,
          reputation: Math.min(100, state.reputation + 2),
          solvedArenaIds: [...(state.solvedArenaIds ?? []), caseId],
          market: { ...state.market, ownModel: nextOwnModel },
          latestToast: {
            id: Date.now(),
            text: `⚔️ 盲测裁决精准！+¥${item.rewardCashRmb} · +${item.rewardCredits}⚡${
              state.market.ownModel.launched ? ' · 自研模型 Arena Elo +12！' : ''
            }`,
            tone: 'emerald',
          },
        });
        return { ok: true, message: '裁决通关' };
      },

      inspectHqExhibit: (companyId) => {
        const state = get();
        const exhibit = HQ_EXHIBITS[companyId];
        const inspected = state.inspectedExhibitIds ?? [];
        const firstTime = !inspected.includes(exhibit.id);
        if (firstTime) {
          pixelSfx.coin();
          set({
            computeCredits: state.computeCredits + exhibit.rewardCredits,
            inspectedExhibitIds: [...inspected, exhibit.id],
            unlockedCodexIds: mergeUnique(state.unlockedCodexIds, [exhibit.codexId]),
            latestToast: {
              id: Date.now(),
              text: `🏛️ 打卡「${exhibit.title}」！解锁百科 +${exhibit.rewardCredits}⚡`,
              tone: 'amber',
            },
          });
        } else {
          pixelSfx.letterOpen();
        }
        return { firstTime, rewardCredits: firstTime ? exhibit.rewardCredits : 0 };
      },

      importSaveState: (raw) => {
        const check = validateSavePayload(raw);
        if (!check.ok) {
          return { ok: false, message: check.reason ?? '存档 JSON 格式无效（缺少核心字段）' };
        }
        const base = createInitialGameState(raw.route === 'enterprise' ? 'enterprise' : 'grad', true);
        const clean = sanitizeRestoredGameState(raw, base);
        pixelSfx.levelUp();
        set({
          ...clean,
          started: true,
          activeView: 'world',
          pendingWeeklyReportWeek: null,
          activeCutsceneId: null,
          latestToast: {
            id: Date.now(),
            text: `💾 已成功恢复第 ${clean.week} 周存档「${clean.companyName}」！`,
            tone: 'emerald',
          },
        });
        return { ok: true, message: '导入成功' };
      },

      setActiveView: (view) => {
        pixelSfx.door();
        set({ activeView: view });
      },

      enterScene: (scene) => {
        const state = get();
        if (state.currentScene !== scene) pixelSfx.door();
        set({
          activeView: 'world',
          currentScene: scene,
          visitedSceneIds: mergeUnique(state.visitedSceneIds, [scene]),
        });
      },

      dismissCrisisModal: () => set({ activeCrisisModalId: null }),

  };
}
