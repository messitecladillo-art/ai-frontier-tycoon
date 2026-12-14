import React from 'react';
import { Building2, Cpu, GraduationCap, Rocket, Sparkles, Terminal } from 'lucide-react';
import { ROUTE_PROFILES } from '@/engine/game/scenarios';
import type { CareerRoute } from '@/engine/game/types';
import { PixelSpritePortrait } from '@/components/studio/PixelSpritePortrait';

interface RouteSelectScreenProps {
  onStart: (route: CareerRoute, companyName: string) => void;
}

export const RouteSelectScreen: React.FC<RouteSelectScreenProps> = ({ onStart }) => {
  const [selectedRoute, setSelectedRoute] = React.useState<CareerRoute>('grad');
  const [customName, setCustomName] = React.useState('');

  const profile = ROUTE_PROFILES[selectedRoute];

  return (
    <div className="bg-pixel-grid flex min-h-screen flex-col items-center justify-center px-4 py-8">
      <div className="w-full max-w-5xl">
        {/* Hero Pixel Banner */}
        <div className="pixel-panel mb-6 p-6 text-center">
          <div className="mb-3 inline-flex items-center gap-2 border border-cyan-500/40 bg-cyan-950/50 px-3 py-1 text-xs font-bold text-cyan-300">
            <Sparkles className="h-3.5 w-3.5" />
            <span>国内外 10 大前沿 AI 巨头像素漫游 × 应用层零门槛 + CS336 原理深潜</span>
          </div>

          <h1 className="text-3xl font-black tracking-tight text-white sm:text-4xl">
            算力纪元：<span className="text-amber-400">AI 全球智算漫游记</span>
          </h1>
          <p className="font-pixel mt-1 text-xs text-cyan-400">
            TOKEN &amp; SILICON PIXEL RPG // EXPLORE · EARN · MASTER REAL AI
          </p>

          {/* Animated Pixel All-Star Cast Parade */}
          <div className="mt-5 flex flex-wrap items-end justify-center gap-6 border-y-2 border-[#252f52] bg-[#0e1326] py-4">
            <div className="flex flex-col items-center">
              <PixelSpritePortrait character="founder" size={64} animateWalk />
              <span className="mt-1 text-[11px] font-bold text-cyan-300">你（主角）</span>
            </div>
            <div className="flex flex-col items-center">
              <PixelSpritePortrait character="agent_bot" size={64} animateWalk />
              <span className="mt-1 text-[11px] font-bold text-emerald-300">AI 伴侣精灵</span>
            </div>
            <div className="flex flex-col items-center">
              <PixelSpritePortrait character="npc_jensen" size={64} animateWalk facing="left" />
              <span className="mt-1 text-[11px] font-bold text-lime-400">皮衣老黄</span>
            </div>
            <div className="flex flex-col items-center">
              <PixelSpritePortrait character="npc_sam" size={64} animateWalk facing="left" />
              <span className="mt-1 text-[11px] font-bold text-slate-200">星门山姆</span>
            </div>
            <div className="flex flex-col items-center">
              <PixelSpritePortrait character="npc_deepseek" size={64} animateWalk facing="left" />
              <span className="mt-1 text-[11px] font-bold text-blue-400">量化梁总</span>
            </div>
            <div className="flex flex-col items-center">
              <PixelSpritePortrait character="client_ceo" size={64} animateWalk facing="left" />
              <span className="mt-1 text-[11px] font-bold text-amber-300">挑剔金主</span>
            </div>
          </div>

          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-slate-300">
            告别枯燥科普！出门逛遍<strong className="text-sky-300">西区硅谷大道</strong>（英伟达/OpenAI/Anthropic/DeepMind/Meta）与
            <strong className="text-amber-300">东区国产大道</strong>（DeepSeek/通义千问/Kimi/智谱/豆包），接生活单赚
            <strong className="text-cyan-300"> 现金 + 算力积分 </strong>找皮衣老黄抵扣买显卡；好奇底层原理，随时推门进入浏览器本地真算的
            <strong className="text-violet-300"> CS336 实验台</strong>！
          </p>
        </div>

        {/* Route Choice Cards */}
        <div className="grid gap-5 md:grid-cols-2">
          {(['grad', 'enterprise'] as CareerRoute[]).map((routeId) => {
            const p = ROUTE_PROFILES[routeId];
            const active = selectedRoute === routeId;
            return (
              <button
                key={routeId}
                type="button"
                onClick={() => setSelectedRoute(routeId)}
                className={`cursor-pointer p-5 text-left transition-all ${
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
                    <h2 className="mt-2 flex items-center gap-2 text-xl font-black text-white">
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
                    size={56}
                    animateWalk={active}
                  />
                </div>

                <p className="mt-2 text-xs leading-relaxed text-slate-300">{p.subtitle}</p>

                <div className="mt-4 grid grid-cols-3 gap-2 border-y border-slate-700/60 py-3 text-center">
                  <div className="bg-[#0c1020] p-2">
                    <div className="text-[10px] text-slate-400">起步现金 + 积分</div>
                    <div className="font-mono text-xs font-bold text-amber-400">
                      ¥{p.initialCashRmb.toLocaleString()} + {p.initialCredits}⚡
                    </div>
                  </div>
                  <div className="bg-[#0c1020] p-2">
                    <div className="text-[10px] text-slate-400">固定周开支</div>
                    <div className="font-mono text-xs font-bold text-rose-400">
                      -¥{p.fixedWeeklyOpsRmb.toLocaleString()}
                    </div>
                  </div>
                  <div className="bg-[#0c1020] p-2">
                    <div className="text-[10px] text-slate-400">12周盈利目标</div>
                    <div className="font-mono text-xs font-bold text-emerald-400">
                      ¥{p.targetCashRmb.toLocaleString()}
                    </div>
                  </div>
                </div>

                <div className="mt-3 space-y-1.5">
                  {p.highlights.map((h) => (
                    <div key={h} className="flex items-start gap-1.5 text-xs text-emerald-200/90">
                      <span className="text-emerald-400">▸</span>
                      <span>{h}</span>
                    </div>
                  ))}
                  {p.painPoints.map((pt) => (
                    <div key={pt} className="flex items-start gap-1.5 text-xs text-rose-200/80">
                      <span className="text-rose-400">!</span>
                      <span>{pt}</span>
                    </div>
                  ))}
                </div>
              </button>
            );
          })}
        </div>

        {/* Name & Start Bar */}
        <div className="pixel-panel mt-5 flex flex-col items-center justify-between gap-4 p-4 sm:flex-row">
          <div className="flex w-full flex-1 items-center gap-3">
            <Terminal className="h-5 w-5 shrink-0 text-cyan-400" />
            <input
              type="text"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder={`你的小窝 / 公司代号（默认：${profile.defaultCompanyName}）`}
              className="pixel-panel-dark w-full px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => onStart(selectedRoute, customName || profile.defaultCompanyName)}
            className="pixel-btn-amber flex w-full shrink-0 items-center justify-center gap-2 px-6 py-2.5 text-sm font-black sm:w-auto cursor-pointer"
          >
            <Rocket className="h-4 w-4" />
            <span>以「{profile.title}」开启全球 AI 漫游</span>
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-xs text-slate-500">
          <span className="flex items-center gap-1">
            <Cpu className="h-3.5 w-3.5 text-cyan-500" /> 应用层零门槛上手 · 原理层纯本地真算 BPE &amp; 微型 Transformer
          </span>
          <span>•</span>
          <span>终局支持自选接入真实 OpenAI / DeepSeek / 通义千问 / Ollama API</span>
        </div>
      </div>
    </div>
  );
};
