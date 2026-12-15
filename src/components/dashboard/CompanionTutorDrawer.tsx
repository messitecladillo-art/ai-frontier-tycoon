import React from 'react';
import { Bot, Plug, Send, Sparkles, Wifi, WifiOff, X } from 'lucide-react';
import {
  answerTutorQuestionOffline,
  askLiveTutorApi,
  TUTOR_QUICK_PROMPTS,
  type TutorReply,
} from '@/engine/ai/companionTutor';
import {
  getLlmPreset,
  getSessionApiKey,
  LLM_PROVIDER_PRESETS,
  probeLlmEndpoint,
  setSessionApiKey,
  type LlmProviderPresetId,
} from '@/engine/ai/llmGateway';
import { pixelSfx } from '@/engine/audio/pixelSfx';
import type { GameState, LabId, ViewMode, WorldSceneId } from '@/engine/game/types';
import { PixelSpritePortrait } from '@/components/studio/PixelSpritePortrait';
import { useGameStore } from '@/store/gameStore';

interface CompanionTutorDrawerProps {
  open: boolean;
  gameState: GameState;
  onClose: () => void;
  onJumpScene: (scene: WorldSceneId) => void;
  onJumpView: (view: ViewMode) => void;
  onJumpLab: (lab: LabId) => void;
}

interface ChatMessage {
  id: number;
  role: 'user' | 'bot';
  text: string;
  actionLabel?: string;
  targetScene?: WorldSceneId;
  targetView?: ViewMode;
  targetLab?: LabId;
  source?: TutorReply['source'];
}

export const CompanionTutorDrawer: React.FC<CompanionTutorDrawerProps> = ({
  open,
  gameState,
  onClose,
  onJumpScene,
  onJumpView,
  onJumpLab,
}) => {
  const botName = gameState.botCustomName || '小像素 Bot';
  const [gatewayOpen, setGatewayOpen] = React.useState(false);
  const [presetId, setPresetId] = React.useState<LlmProviderPresetId>('local_ollama');
  const [ramKey, setRamKey] = React.useState(() => getSessionApiKey());
  const [baseUrl, setBaseUrl] = React.useState(
    () => gameState.stack.liveApiCreds?.baseUrl || 'http://localhost:11434/v1'
  );
  const [modelName, setModelName] = React.useState(
    () => gameState.stack.liveApiCreds?.model || 'qwen2.5:7b'
  );
  const [probeStatus, setProbeStatus] = React.useState<{ ok: boolean; msg: string } | null>(null);
  const [probing, setProbing] = React.useState(false);

  const isLocalOllama = baseUrl.includes('localhost:11434');
  const hasLiveKey = Boolean(ramKey.trim() || gameState.stack.liveApiCreds?.apiKey?.trim() || isLocalOllama);
  const [useLive, setUseLive] = React.useState(false);
  const [input, setInput] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [messages, setMessages] = React.useState<ChatMessage[]>([
    {
      id: 1,
      role: 'bot',
      text: `你好呀主人！我是「${botName}」，你的随身 AI 科普与经营顾问～无论是“什么是 Token / 幻觉 / 量化”，还是“我这周为什么亏钱 / 老黄喜欢什么礼物”，尽管问我！`,
      source: 'offline_engine',
    },
  ]);
  const endRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length, open]);

  if (!open) return null;

  const sendQuestion = async (raw: string) => {
    const text = raw.trim();
    if (!text || loading) return;
    pixelSfx.door();
    const userMsg: ChatMessage = { id: Date.now(), role: 'user', text };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const reply =
        useLive && hasLiveKey
          ? await askLiveTutorApi(text, gameState)
          : answerTutorQuestionOffline(text, gameState);
      pixelSfx.voiceBlip(600);
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: 'bot',
          text: reply.text,
          actionLabel: reply.actionLabel,
          targetScene: reply.targetScene,
          targetView: reply.targetView,
          targetLab: reply.targetLab,
          source: reply.source,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-xs">
      <div className="pixel-panel flex h-full w-full max-w-lg flex-col border-y-0 border-r-0">
        {/* Header */}
        <div className="flex items-center justify-between border-b-2 border-slate-800 bg-[#0e152b] p-3.5">
          <div className="flex items-center gap-2.5">
            <div className="pixel-panel-dark flex h-11 w-11 shrink-0 items-center justify-center">
              <PixelSpritePortrait character="agent_bot" size={42} animateWalk />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <Bot className="h-4 w-4 text-cyan-400" />
                <h2 className="text-sm font-black text-white">问「{botName}」· AI 随身科普导师</h2>
              </div>
              <div className="mt-0.5 flex items-center gap-2 text-[10px]">
                <button
                  type="button"
                  onClick={() => {
                    if (hasLiveKey) setUseLive((v) => !v);
                  }}
                  className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-bold cursor-pointer ${
                    useLive && hasLiveKey
                      ? 'bg-emerald-950 text-emerald-300'
                      : 'bg-cyan-950 text-cyan-300'
                  }`}
                >
                  {useLive && hasLiveKey ? (
                    <>
                      <Wifi className="h-3 w-3" /> 真大模型 API 已连接
                    </>
                  ) : (
                    <>
                      <WifiOff className="h-3 w-3" /> 免 Key 本地智能诊断引擎
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setGatewayOpen((v) => !v)}
                  className="inline-flex items-center gap-1 rounded bg-slate-800 px-1.5 py-0.5 font-bold text-amber-200 hover:bg-slate-700 cursor-pointer"
                >
                  <Plug className="h-3 w-3" /> 接入真模型 / Ollama
                </button>
              </div>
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

        {/* Collapsible Unified BYOK / Local Ollama Gateway Panel */}
        {gatewayOpen && (
          <div className="space-y-2 border-b-2 border-slate-800 bg-[#0b1224] p-3 text-[11px]">
            <div className="flex flex-wrap gap-1">
              {LLM_PROVIDER_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setPresetId(p.id);
                    setBaseUrl(p.baseUrl);
                    setModelName(p.defaultModel);
                    useGameStore.setState((s) => ({
                      stack: {
                        ...s.stack,
                        liveApiCreds: {
                          ...s.stack.liveApiCreds,
                          baseUrl: p.baseUrl,
                          model: p.defaultModel,
                        },
                      },
                    }));
                  }}
                  className={`px-2 py-0.5 text-[10px] font-bold cursor-pointer ${
                    presetId === p.id ? 'pixel-btn-amber' : 'pixel-btn text-slate-300'
                  }`}
                >
                  {p.label.split('（')[0]}
                </button>
              ))}
            </div>
            <div className="text-[10px] text-slate-400">
              {getLlmPreset(presetId).regionHint} · 密钥仅驻留浏览器内存（关闭页面自动销毁，绝不写入存档 JSON）
            </div>
            <div className="grid gap-1.5 sm:grid-cols-2">
              <input
                type="text"
                value={baseUrl}
                onChange={(e) => {
                  const v = e.target.value;
                  setBaseUrl(v);
                  useGameStore.setState((s) => ({
                    stack: { ...s.stack, liveApiCreds: { ...s.stack.liveApiCreds, baseUrl: v } },
                  }));
                }}
                placeholder="Base URL"
                className="pixel-panel-dark px-2 py-1 font-mono text-[10px] text-cyan-100"
              />
              <input
                type="text"
                value={modelName}
                onChange={(e) => {
                  const v = e.target.value;
                  setModelName(v);
                  useGameStore.setState((s) => ({
                    stack: { ...s.stack, liveApiCreds: { ...s.stack.liveApiCreds, model: v } },
                  }));
                }}
                placeholder="Model Name"
                className="pixel-panel-dark px-2 py-1 font-mono text-[10px] text-cyan-100"
              />
            </div>
            <div className="flex items-center gap-1.5">
              <input
                type="password"
                value={ramKey}
                onChange={(e) => {
                  setRamKey(e.target.value);
                  setSessionApiKey(e.target.value);
                }}
                placeholder={isLocalOllama ? '本地 Ollama 无需 API Key' : '粘贴 API Key（仅存内存）'}
                className="pixel-panel-dark flex-1 px-2 py-1 font-mono text-[10px] text-amber-100"
              />
              <button
                type="button"
                disabled={probing}
                onClick={async () => {
                  setProbing(true);
                  const res = await probeLlmEndpoint({
                    baseUrl,
                    apiKey: ramKey,
                    model: modelName,
                  });
                  setProbeStatus({ ok: res.ok, msg: res.message });
                  if (res.ok) setUseLive(true);
                  setProbing(false);
                }}
                className="pixel-btn-cyan px-2.5 py-1 text-[10px] font-black cursor-pointer"
              >
                {probing ? '检测中…' : '连通自检'}
              </button>
            </div>
            {probeStatus && (
              <div
                className={`rounded px-2 py-1 text-[10px] font-bold ${
                  probeStatus.ok ? 'bg-emerald-950 text-emerald-300' : 'bg-rose-950 text-rose-300'
                }`}
              >
                {probeStatus.msg}
              </div>
            )}
          </div>
        )}

        {/* Quick Prompts Strip */}
        <div className="flex flex-wrap gap-1.5 border-b border-slate-800 bg-[#0b1020] p-2.5">
          {TUTOR_QUICK_PROMPTS.map((qp) => (
            <button
              key={qp}
              type="button"
              onClick={() => void sendQuestion(qp)}
              className="border border-cyan-500/35 bg-cyan-950/35 px-2 py-1 text-left text-[10px] font-bold text-cyan-200 hover:border-cyan-300 hover:text-white cursor-pointer"
            >
              {qp}
            </button>
          ))}
        </div>

        {/* Messages */}
        <div className="flex-1 space-y-3 overflow-y-auto p-3.5 text-xs">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[90%] whitespace-pre-line p-3 leading-relaxed ${
                  m.role === 'user'
                    ? 'pixel-panel-amber text-amber-50'
                    : 'pixel-panel-dark text-slate-100'
                }`}
              >
                {m.text}
              </div>

              {m.role === 'bot' && m.actionLabel && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    if (m.targetLab) onJumpLab(m.targetLab);
                    else if (m.targetScene) onJumpScene(m.targetScene);
                    else if (m.targetView) onJumpView(m.targetView);
                  }}
                  className="pixel-btn-emerald mt-1.5 inline-flex items-center gap-1 px-3 py-1 text-[11px] font-black cursor-pointer"
                >
                  <Sparkles className="h-3 w-3" />
                  <span>{m.actionLabel}</span>
                </button>
              )}
            </div>
          ))}
          {loading && (
            <div className="text-xs font-bold text-cyan-300">「{botName}」正在思考中...</div>
          )}
          <div ref={endRef} />
        </div>

        {/* Input Box */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendQuestion(input);
          }}
          className="flex items-center gap-2 border-t-2 border-slate-800 bg-[#101528] p-3"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="随便问：为什么亏钱 / 什么是 KV-Cache / 老黄最爱什么礼物..."
            className="pixel-panel-dark flex-1 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="pixel-btn-cyan flex items-center gap-1 px-3.5 py-2 text-xs font-black disabled:opacity-45 cursor-pointer"
          >
            <Send className="h-3.5 w-3.5" />
            <span>提问</span>
          </button>
        </form>
      </div>
    </div>
  );
};
