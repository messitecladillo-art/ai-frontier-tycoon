import React from 'react';
import { Download, Keyboard, Music, Save, Settings, Upload, Volume2, X } from 'lucide-react';
import {
  getBgmVolume,
  getSfxVolume,
  pixelSfx,
  setBgmVolume,
  setSfxVolume,
} from '@/engine/audio/pixelSfx';
import type { GameState } from '@/engine/game/types';

interface SettingsSaveModalProps {
  open: boolean;
  gameState: GameState;
  onClose: () => void;
  onImportSave: (raw: Partial<GameState>) => { ok: boolean; message: string };
}

const HOTKEYS: Array<{ key: string; desc: string }> = [
  { key: 'WASD / 方向键', desc: '四方向自由散步（支持鼠标点击寻路）' },
  { key: 'Space / E', desc: '与靠近的掌门人、信箱、吧台、传送门或门面互动' },
  { key: 'M', desc: '一键开关「全球智算三区快轨地图」' },
  { key: 'J', desc: '一键开关「门口温馨信箱（小镇来信）」' },
  { key: 'C', desc: '打开「AI 认知普及中心（图鉴 / 测验 / 像素证书）」' },
  { key: 'K', desc: '直达「全球智算虚拟交易所」' },
  { key: 'H', desc: '瞬间传送回「温馨小窝基地」' },
  { key: 'ESC', desc: '关闭当前弹窗或对话框' },
];

export const SettingsSaveModal: React.FC<SettingsSaveModalProps> = ({
  open,
  gameState,
  onClose,
  onImportSave,
}) => {
  const [bgmVol, setBgmVolState] = React.useState(() => Math.round(getBgmVolume() * 100));
  const [sfxVol, setSfxVolState] = React.useState(() => Math.round(getSfxVolume() * 100));
  const [statusMsg, setStatusMsg] = React.useState<{ ok: boolean; text: string } | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const handleExportSave = () => {
    const cleanSnapshot: Partial<GameState> = {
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
      friendship: gameState.friendship,
      unlockedMementos: gameState.unlockedMementos,
      seenCutsceneIds: gameState.seenCutsceneIds,
      claimedFestivalWeeks: gameState.claimedFestivalWeeks,
      seenCafeCrossoverIds: gameState.seenCafeCrossoverIds,
      claimedMailIds: gameState.claimedMailIds,
      giftInventory: gameState.giftInventory,
      answeredQuizIds: gameState.answeredQuizIds,
      stack: gameState.stack,
      market: gameState.market,
      activeContractIds: gameState.activeContractIds,
      completedLabs: gameState.completedLabs,
      resolvedQuestIds: gameState.resolvedQuestIds,
      unlockedCodexIds: gameState.unlockedCodexIds,
      financialHistory: gameState.financialHistory,
      endlessMode: gameState.endlessMode,
      gameOutcome: gameState.gameOutcome,
    };

    const blob = new Blob([JSON.stringify(cleanSnapshot, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ai-frontier-save-w${gameState.week}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pixelSfx.coin();
    setStatusMsg({ ok: true, text: `已导出第 ${gameState.week} 周便携存档 JSON！` });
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
              <h2 className="text-base font-black text-white">系统设置 · 音频调节 · 便携存档与快捷键</h2>
              <p className="text-xs text-slate-400">
                游戏已实时自动保存至浏览器本地；也可随时导出 `.json` 跨设备迁移存档。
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
          {/* Audio Volume Sliders */}
          <div className="pixel-panel-dark space-y-3 p-3.5">
            <div className="font-black text-amber-300">🎵 5 轨混响音乐与音效音量</div>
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

          {/* Portable JSON Save Export / Import */}
          <div className="pixel-panel-dark space-y-3 p-3.5">
            <div className="flex items-center gap-1.5 font-black text-cyan-300">
              <Save className="h-4 w-4" />
              <span>便携云外存档备份（JSON 导入 / 导出）</span>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleExportSave}
                className="pixel-btn-cyan flex items-center gap-1.5 px-3.5 py-2 text-xs font-black cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>导出当前存档 (.json)</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="pixel-btn-amber flex items-center gap-1.5 px-3.5 py-2 text-xs font-black cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>导入存档文件恢复进度</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleFileChange}
                className="hidden"
              />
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
            <div className="flex items-center gap-1.5 font-black text-violet-300">
              <Keyboard className="h-4 w-4" />
              <span>全键盘快捷键一览</span>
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
