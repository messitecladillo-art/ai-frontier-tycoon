import React from 'react';
import { Bot, Send, Sparkles, Wifi, WifiOff, X } from 'lucide-react';
import {
  answerTutorQuestionOffline,
  askLiveTutorApi,
  TUTOR_QUICK_PROMPTS,
  type TutorReply,
} from '@/engine/ai/companionTutor';
import { pixelSfx } from '@/engine/audio/pixelSfx';
import type { GameState, LabId, ViewMode, WorldSceneId } from '@/engine/game/types';
import { PixelSpritePortrait } from '@/components/studio/PixelSpritePortrait';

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
  const hasLiveKey = Boolean(gameState.stack.liveApiCreds?.apiKey?.trim());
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
                {!hasLiveKey && (
                  <span className="text-slate-500">（可在 Lab 5 填入 API Key 开启真模型）</span>
                )}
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
