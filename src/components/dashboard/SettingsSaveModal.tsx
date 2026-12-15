import React from 'react';
import { Download, Keyboard, Music, Save, Settings, Trash2, Upload, Volume2, X } from 'lucide-react';
import {
  getBgmVolume,
  getSfxVolume,
  pixelSfx,
  setBgmVolume,
  setSfxVolume,
} from '@/engine/audio/pixelSfx';
import { loadPlayerPrefs, savePlayerPrefs, subscribePlayerPrefs } from '@/engine/game/playerPrefs';
import { buildVersionedSaveEnvelope } from '@/engine/game/saveMigrator';
import type { GameState } from '@/engine/game/types';
import {readGameRecord,writeGameRecord,removeGameRecord} from '@/engine/game/communicationStorage';

interface SettingsSaveModalProps {
  open: boolean;
  gameState: GameState;
  onClose: () => void;
  onImportSave: (raw: Partial<GameState>) => { ok: boolean; message: string };
}

interface SlotRecord {
  savedAt: string;
  companyName: string;
  week: number;
  cashRmb: number;
  snapshot: Partial<GameState>;
}

const SLOT_KEYS = ['ai-frontier-slot-1', 'ai-frontier-slot-2', 'ai-frontier-slot-3'] as const;

const HOTKEYS: Array<{ key: string; desc: string }> = [
  { key: 'Q / F', desc: '打开星屿手机 / 电脑，可在设备内切换到手表或平板' },
  { key: 'WASD / 方向键', desc: '四方向自由散步（支持鼠标点击寻路与顶部小地图直行）' },
  { key: 'Space / E', desc: '与靠近的掌门人、信箱、吧台、公告栏或门面互动' },
  { key: '数字键 1 ~ 9', desc: '一键打开底部《星露谷》快捷栏对应功能' },
  { key: 'T / P', desc: 'T 呼叫小像素 AI 导师 · P 咔嚓拍摄拍立得实景明信片 PNG' },
  { key: 'M / J / C / K', desc: '快轨地图 / 门口信箱 / AI 普及中心 / 虚拟交易所' },
  { key: 'H / ESC', desc: '瞬间传送回家 / 关闭当前任意弹窗' },
];

export function buildFullSnapshot(gameState: GameState): Partial<GameState> {
  return {
    comms: gameState.comms,
    started: gameState.started,
    route: gameState.route,
    companyName: gameState.companyName,
    week: gameState.week,
    maxWeeks: gameState.maxWeeks,
    cashRmb: gameState.cashRmb,
    computeCredits: gameState.computeCredits,
    reputation: gameState.reputation,
    fixedWeeklyOpsRmb: gameState.fixedWeeklyOpsRmb,
    targetCashRmb: gameState.targetCashRmb,
    currentScene: gameState.currentScene,
    visitedSceneIds: gameState.visitedSceneIds,
    ownedOpenModels: gameState.ownedOpenModels,
    completedAppTaskIds: gameState.completedAppTaskIds,
    claimedPerkIds: gameState.claimedPerkIds,
    gpuDiscountUnlocked: gameState.gpuDiscountUnlocked,
    timeOfDayMinutes: gameState.timeOfDayMinutes,
    stamina: gameState.stamina,
    wateredPlantToday: gameState.wateredPlantToday,
    pettedBotToday: gameState.pettedBotToday,
    pettedCatToday: gameState.pettedCatToday,
    friendship: gameState.friendship,
    chattedThisWeekIds: gameState.chattedThisWeekIds,
    giftedThisWeekIds: gameState.giftedThisWeekIds,
    unlockedMementos: gameState.unlockedMementos,
    seenCutsceneIds: gameState.seenCutsceneIds,
    claimedFestivalWeeks: gameState.claimedFestivalWeeks,
    seenCafeCrossoverIds: gameState.seenCafeCrossoverIds,
    claimedMailIds: gameState.claimedMailIds,
    giftInventory: gameState.giftInventory,
    answeredQuizIds: gameState.answeredQuizIds,
    completedBulletinIds: gameState.completedBulletinIds,
    ownedDecorIds: gameState.ownedDecorIds,
    botEvolutionTier: gameState.botEvolutionTier,
    botCustomName: gameState.botCustomName,
    unlockedAchievementIds: gameState.unlockedAchievementIds,
    resolvedDilemmaIds: gameState.resolvedDilemmaIds,
    solvedArenaIds: gameState.solvedArenaIds,
    inspectedExhibitIds: gameState.inspectedExhibitIds ?? [],
    stack: {...gameState.stack, useLiveApi:false, liveApiCreds:{...gameState.stack.liveApiCreds,apiKey:''}},
    market: gameState.market,
    activeContractIds: gameState.activeContractIds,
    completedLabs: gameState.completedLabs,
    resolvedQuestIds: gameState.resolvedQuestIds,
    unlockedCodexIds: gameState.unlockedCodexIds,
    financialHistory: gameState.financialHistory,
    endlessMode: gameState.endlessMode,
    gameOutcome: gameState.gameOutcome,
  };
}

function readSlot(key: string): SlotRecord | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as SlotRecord;
  } catch {
    return null;
  }
}

export const SettingsSaveModal: React.FC<SettingsSaveModalProps> = ({
  open,
  gameState,
  onClose,
  onImportSave,
}) => {
  const [bgmVol, setBgmVolState] = React.useState(() => Math.round(getBgmVolume() * 100));
  const [sfxVol, setSfxVolState] = React.useState(() => Math.round(getSfxVolume() * 100));
  const [largeText, setLargeText] = React.useState(() => loadPlayerPrefs().largeText);
  const [reducedMotion, setReducedMotion] = React.useState(() => loadPlayerPrefs().reducedMotion);

  React.useEffect(() => {
    return subscribePlayerPrefs((prefs) => {
      setLargeText(prefs.largeText);
      setReducedMotion(prefs.reducedMotion);
      setBgmVolState(Math.round(prefs.bgmVolume * 100));
      setSfxVolState(Math.round(prefs.sfxVolume * 100));
    });
  }, []);
  const [statusMsg, setStatusMsg] = React.useState<{ ok: boolean; text: string } | null>(null);
  const [slots, setSlots] = React.useState<Array<SlotRecord | null>>([null, null, null]);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const refreshSlots = React.useCallback(() => {
    setSlots(SLOT_KEYS.map((k) => readSlot(k)));
  }, []);

  React.useEffect(() => {
    if (open) refreshSlots();
  }, [open, refreshSlots]);

  if (!open) return null;

  const handleSaveSlot = async (idx: number) => {
    const rec: SlotRecord = {
      savedAt: new Date().toLocaleString('zh-CN', { hour12: false }),
      companyName: gameState.companyName,
      week: gameState.week,
      cashRmb: gameState.cashRmb,
      snapshot: buildFullSnapshot(gameState),
    };
    try {
      await writeGameRecord(SLOT_KEYS[idx], JSON.stringify(rec));
      pixelSfx.coin();
      refreshSlots();
      setStatusMsg({ ok: true, text: `已存入槽位 ${idx + 1}（${rec.companyName} · W${rec.week}）！` });
    } catch {
      setStatusMsg({ ok: false, text: '浏览器本地存储空间不足，请改用 JSON 导出备份。' });
    }
  };

  const handleLoadSlot = async (idx: number) => {
    let rec: SlotRecord | null;
    try {rec=JSON.parse((await readGameRecord(SLOT_KEYS[idx]))??'null')}
    catch { setStatusMsg({ok:false,text:'无法载入通讯档案，当前进度未变。'});return }
    if (!rec) return;
    const res = onImportSave(rec.snapshot);
    setStatusMsg({ ok: res.ok, text: res.ok ? `已读取槽位 ${idx + 1}！` : res.message });
    if (res.ok) window.setTimeout(() => onClose(), 550);
  };

  const handleDeleteSlot = async (idx: number) => {
    try {
      await removeGameRecord(SLOT_KEYS[idx]);
      refreshSlots();
      setStatusMsg({ ok: true, text: `已清空存档槽位 ${idx + 1}。` });
    } catch {
      // ignore
    }
  };

  const handleExportSave = () => {
    const cleanSnapshot = buildFullSnapshot(gameState);
    const envelope = buildVersionedSaveEnvelope(cleanSnapshot);
    const blob = new Blob([JSON.stringify(envelope, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ai-frontier-save-w${gameState.week}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pixelSfx.coin();
    setStatusMsg({ ok: true, text: `已导出第 ${gameState.week} 周完整便携存档 JSON！` });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<GameState>;
        const res = onImportSave(parsed);
        setStatusMsg({ ok: res.ok, text: res.message });
        if (res.ok) {
          window.setTimeout(() => onClose(), 650);
        }
      } catch {
        pixelSfx.error();
        setStatusMsg({ ok: false, text: 'JSON 解析失败，请确认选择的是本游戏导出的存档文件。' });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs">
      <div className="pixel-panel flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden">
        <div className="flex items-center justify-between border-b-2 border-slate-800 bg-[#101528] p-4">
          <div className="flex items-center gap-2">
            <Settings className="h-5 w-5 text-cyan-400" />
            <div>
              <h2 className="text-base font-black text-white">
                系统设置 · 音频调节 · 3 槽位本地存档 &amp; JSON 导入导出
              </h2>
              <p className="text-xs text-slate-400">
                支持同时保留毕业路线与企业路线多份存档，并支持 `.json` 跨设备迁移。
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

        <div className="space-y-4 overflow-y-auto p-4 text-xs">
          {/* Audio Volume Sliders & Accessibility */}
          <div className="pixel-panel-dark space-y-3 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-black text-amber-300">🎵 6 轨混响音乐与阅读舒适度</div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const next = !largeText;
                    setLargeText(next);
                    savePlayerPrefs({ largeText: next });
                    pixelSfx.coin();
                  }}
                  className={`px-2.5 py-1 text-[11px] font-black cursor-pointer ${
                    largeText ? 'pixel-btn-emerald' : 'pixel-btn text-slate-300'
                  }`}
                >
                  {largeText ? '👁️ 适老护眼大字：已开启 (+12%)' : '👁️ 开启适老护眼大字模式'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = !reducedMotion;
                    setReducedMotion(next);
                    savePlayerPrefs({ reducedMotion: next });
                    pixelSfx.coin();
                  }}
                  className={`px-2.5 py-1 text-[11px] font-black cursor-pointer ${
                    reducedMotion ? 'pixel-btn-cyan' : 'pixel-btn text-slate-300'
                  }`}
                >
                  {reducedMotion ? '🧘 减弱动效：已开启' : '🧘 减弱动效'}
                </button>
              </div>
            </div>
            <div className="space-y-2.5">
              <label className="flex items-center gap-3">
                <Music className="h-4 w-4 shrink-0 text-amber-400" />
                <span className="w-24 font-bold text-slate-200">背景音乐 / 雨声</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={bgmVol}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setBgmVolState(v);
                    setBgmVolume(v / 100);
                  }}
                  className="flex-1 accent-amber-400"
                />
                <span className="w-10 text-right font-mono font-bold text-amber-300">{bgmVol}%</span>
              </label>

              <label className="flex items-center gap-3">
                <Volume2 className="h-4 w-4 shrink-0 text-emerald-400" />
                <span className="w-24 font-bold text-slate-200">交互与对话音效</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={sfxVol}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setSfxVolState(v);
                    setSfxVolume(v / 100);
                  }}
                  onMouseUp={() => pixelSfx.heartUp()}
                  className="flex-1 accent-emerald-400"
                />
                <span className="w-10 text-right font-mono font-bold text-emerald-300">{sfxVol}%</span>
              </label>
            </div>
          </div>

          {/* 3-Slot Local Save Manager */}
          <div className="pixel-panel-dark space-y-2.5 p-3.5">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 font-black text-cyan-300">
                <Save className="h-4 w-4" />
                <span>3 槽位本地多档位管理器（一键存 / 读）</span>
              </span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={handleExportSave}
                  className="pixel-btn-cyan flex items-center gap-1 px-2.5 py-1 text-[10px] font-black cursor-pointer"
                >
                  <Download className="h-3 w-3" /> 导出 .json
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="pixel-btn-amber flex items-center gap-1 px-2.5 py-1 text-[10px] font-black cursor-pointer"
                >
                  <Upload className="h-3 w-3" /> 导入 .json
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              {slots.map((rec, idx) => (
                <div
                  key={SLOT_KEYS[idx]}
                  className="flex flex-wrap items-center justify-between gap-2 border border-slate-800 bg-[#0b1020] p-2.5"
                >
                  <div>
                    <div className="font-black text-white">
                      槽位 {idx + 1} · {rec ? `${rec.companyName} (第 ${rec.week} 周)` : '空槽位'}
                    </div>
                    <div className="font-mono text-[10px] text-slate-400">
                      {rec
                        ? `现金 ¥${rec.cashRmb.toLocaleString()} · 保存于 ${rec.savedAt}`
                        : '点击右侧「存入当前」即可备份此刻进度'}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleSaveSlot(idx)}
                      className="pixel-btn-emerald px-2.5 py-1 text-[10px] font-black cursor-pointer"
                    >
                      存入当前
                    </button>
                    {rec && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleLoadSlot(idx)}
                          className="pixel-btn-amber px-2.5 py-1 text-[10px] font-black cursor-pointer"
                        >
                          读取
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSlot(idx)}
                          title="清空槽位"
                          className="pixel-btn p-1 text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {statusMsg && (
              <div
                className={`rounded px-2.5 py-1.5 text-[11px] font-bold ${
                  statusMsg.ok
                    ? 'bg-emerald-950/70 text-emerald-200'
                    : 'bg-rose-950/70 text-rose-200'
                }`}
              >
                {statusMsg.text}
              </div>
            )}
          </div>

          {/* Keyboard Hotkeys Cheat Sheet */}
          <div className="pixel-panel-dark space-y-2 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 font-black text-violet-300">
                <Keyboard className="h-4 w-4" />
                <span>全键盘快捷键一览</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  try {
                    window.localStorage.removeItem('ai-frontier-onboarded-v1');
                    setStatusMsg({
                      ok: true,
                      text: '🎓 已重置新手引导！刷新页面或重开新局后将再次播放 3 步操作欢迎卡。',
                    });
                  } catch {
                    // ignore
                  }
                }}
                className="pixel-btn px-2.5 py-1 text-[10px] font-bold text-cyan-200 cursor-pointer"
              >
                🎓 重播首次新手引导
              </button>
            </div>
            <div className="grid gap-1.5 sm:grid-cols-2">
              {HOTKEYS.map((hk) => (
                <div
                  key={hk.key}
                  className="flex items-center justify-between gap-2 border border-slate-800 bg-[#0b1020] px-2.5 py-1.5"
                >
                  <span className="font-mono text-[10px] font-black text-amber-300">{hk.key}</span>
                  <span className="text-right text-[10px] text-slate-300">{hk.desc}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
