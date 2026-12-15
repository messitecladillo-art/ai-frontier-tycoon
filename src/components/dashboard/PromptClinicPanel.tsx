import React from 'react';
import { Check, Copy, Sparkles, Stethoscope } from 'lucide-react';
import { pixelSfx } from '@/engine/audio/pixelSfx';
import {
  evaluatePromptClinic,
  PROMPT_CLINIC_CASES,
  type PromptUpgradeSwitches,
} from '@/engine/game/promptClinic';

const SWITCH_ITEMS: Array<{
  key: keyof PromptUpgradeSwitches;
  label: string;
  sub: string;
  bonus: string;
}> = [
  { key: 'role', label: '① 角色与受众视角', sub: '让 AI 进入专业身份', bonus: '+18分' },
  { key: 'context', label: '② 真实背景与素材', sub: '喂干货杜绝空话', bonus: '+24分' },
  { key: 'format', label: '③ 输出结构与字数', sub: '条理清晰一秒可用', bonus: '+18分' },
  { key: 'guardrail', label: '④ 反面红线防胡编', sub: '封杀营销腔与幻觉', bonus: '+16分' },
];

export const PromptClinicPanel: React.FC = () => {
  const [caseId, setCaseId] = React.useState(PROMPT_CLINIC_CASES[0].id);
  const [switches, setSwitches] = React.useState<PromptUpgradeSwitches>({
    role: false,
    context: false,
    format: false,
    guardrail: false,
  });
  const [copied, setCopied] = React.useState(false);

  const currentCase =
    PROMPT_CLINIC_CASES.find((c) => c.id === caseId) ?? PROMPT_CLINIC_CASES[0];
  const result = evaluatePromptClinic(currentCase, switches);

  const toggle = (key: keyof PromptUpgradeSwitches) => {
    pixelSfx.voiceBlip(560);
    setSwitches((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const applyAll = () => {
    pixelSfx.coin();
    setSwitches({ role: true, context: true, format: true, guardrail: true });
  };

  const resetAll = () => {
    pixelSfx.voiceBlip(560);
    setSwitches({ role: false, context: false, format: false, guardrail: false });
  };

  const scoreColor =
    result.score >= 90
      ? 'text-emerald-300'
      : result.score >= 70
      ? 'text-cyan-300'
      : result.score >= 45
      ? 'text-amber-300'
      : 'text-rose-300';

  return (
    <div className="border-2 border-cyan-500/50 bg-[#0b1224] p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-1.5 text-sm font-black text-cyan-200">
            <Stethoscope className="h-4 w-4 text-cyan-300" />
            🩺 提示词急诊室：为什么你的提问总换来 AI 废话？
          </div>
          <p className="mt-0.5 text-[11px] text-slate-300">
            挑一个日常翻车提问，逐个拨动下方 <strong className="text-amber-300">4 枚黄金手术开关</strong>，亲眼看 Prompt 评分与 AI 回复质量如何脱胎换骨！
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={applyAll}
            className="pixel-btn-emerald px-2.5 py-1 text-[11px] font-black cursor-pointer"
          >
            ✨ 一键满配手术
          </button>
          <button
            type="button"
            onClick={resetAll}
            className="pixel-btn px-2 py-1 text-[11px] font-bold text-slate-300 cursor-pointer"
          >
            还原翻车版
          </button>
        </div>
      </div>

      {/* 6 Everyday Cases Selector */}
      <div className="flex flex-wrap gap-1.5">
        {PROMPT_CLINIC_CASES.map((c) => {
          const active = c.id === caseId;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                pixelSfx.voiceBlip(560);
                setCaseId(c.id);
                setSwitches({ role: false, context: false, format: false, guardrail: false });
              }}
              className={`border px-2.5 py-1 text-[11px] font-black transition cursor-pointer ${
                active
                  ? 'border-amber-300 bg-amber-500/20 text-amber-200'
                  : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
              }`}
            >
              [{c.category}] {c.title.split('：')[0]}
            </button>
          );
        })}
      </div>

      {/* Diagnosis Banner + Live Score Meter */}
      <div className="flex flex-wrap items-center justify-between gap-2 border border-slate-700 bg-slate-950/85 p-2.5">
        <div className="max-w-md text-[11px] leading-relaxed text-slate-300">
          <span className="font-black text-rose-300">🩻 翻车病因：</span>
          {currentCase.diagnosis}
        </div>
        <div className="flex items-center gap-2.5">
          <div className="text-right">
            <div className={`font-pixel text-lg font-black ${scoreColor}`}>
              {result.score} <span className="text-[10px] text-slate-400">/ 96</span>
            </div>
            <div className="text-[10px] font-black text-amber-300">{result.grade}</div>
          </div>
          <div className="h-3 w-24 overflow-hidden border border-slate-700 bg-slate-900">
            <div
              className={`h-full transition-all duration-300 ${
                result.score >= 90
                  ? 'bg-emerald-400'
                  : result.score >= 70
                  ? 'bg-cyan-400'
                  : result.score >= 45
                  ? 'bg-amber-400'
                  : 'bg-rose-500'
              }`}
              style={{ width: `${Math.min(100, Math.round((result.score / 96) * 100))}%` }}
            />
          </div>
        </div>
      </div>

      {/* 4 Surgical Switches */}
      <div className="grid gap-2 sm:grid-cols-2">
        {SWITCH_ITEMS.map((sw) => {
          const on = switches[sw.key];
          return (
            <button
              key={sw.key}
              type="button"
              onClick={() => toggle(sw.key)}
              className={`flex items-center justify-between border-2 px-3 py-2 text-left transition cursor-pointer ${
                on
                  ? 'border-emerald-400 bg-emerald-950/55 text-emerald-100'
                  : 'border-slate-700 bg-slate-900/80 text-slate-300 hover:border-cyan-500/60'
              }`}
            >
              <div>
                <div className="text-xs font-black">{sw.label}</div>
                <div className="text-[10px] text-slate-400">{sw.sub}</div>
              </div>
              <span
                className={`px-1.5 py-0.5 font-mono text-[10px] font-black ${
                  on ? 'bg-emerald-400 text-slate-950' : 'bg-slate-800 text-slate-400'
                }`}
              >
                {on ? 'ON' : sw.bonus}
              </span>
            </button>
          );
        })}
      </div>

      {/* Assembled Prompt Box + Copy */}
      <div className="border border-cyan-500/40 bg-[#060a16] p-2.5">
        <div className="mb-1.5 flex items-center justify-between">
          <span className="flex items-center gap-1 text-[11px] font-black text-cyan-300">
            <Sparkles className="h-3.5 w-3.5" />
            实时合成后的提问词（已注入 {result.activeCount}/4 维要素）
          </span>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(result.assembledPrompt);
              pixelSfx.coin();
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1600);
            }}
            className="flex items-center gap-1 border border-cyan-500/50 bg-cyan-950/70 px-2 py-0.5 text-[10px] font-black text-cyan-200 hover:bg-cyan-900 cursor-pointer"
          >
            {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
            <span>{copied ? '已复制！' : '复制当前版本'}</span>
          </button>
        </div>
        <pre className="whitespace-pre-wrap font-sans text-[11px] leading-relaxed text-slate-100">
          {result.assembledPrompt}
        </pre>
      </div>

      {/* Before vs After AI Output Comparison */}
      <div className="grid gap-2.5 md:grid-cols-2">
        <div className="border border-rose-500/40 bg-rose-950/20 p-2.5">
          <div className="text-[11px] font-black text-rose-300">❌ 手术前 · AI 的敷衍废话</div>
          <p className="mt-1 whitespace-pre-wrap text-[11px] leading-relaxed text-rose-100/90">
            {currentCase.badAiReply}
          </p>
        </div>
        <div
          className={`border p-2.5 transition ${
            result.activeCount >= 3
              ? 'border-emerald-400/70 bg-emerald-950/25'
              : 'border-slate-700 bg-slate-900/60 opacity-75'
          }`}
        >
          <div className="flex items-center justify-between text-[11px] font-black text-emerald-300">
            <span>✅ 手术后 · 精准可用的 AI 产出</span>
            {result.activeCount < 3 && (
              <span className="text-[10px] text-amber-300">再开 {3 - result.activeCount} 项解锁</span>
            )}
          </div>
          <p className="mt-1 whitespace-pre-wrap text-[11px] leading-relaxed text-emerald-100">
            {result.activeCount >= 3
              ? currentCase.goodAiReply
              : '👆 请至少打开上方 3 个手术开关，看看给足角色、背景、格式和红线后，AI 的回复如何立刻脱胎换骨！'}
          </p>
        </div>
      </div>
    </div>
  );
};
