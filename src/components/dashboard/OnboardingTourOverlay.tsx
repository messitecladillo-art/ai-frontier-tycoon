import React from 'react';
import { Bot, Compass, Footprints, Sparkles, X } from 'lucide-react';

const STORAGE_KEY = 'ai-frontier-onboarded-v1';

interface OnboardingTourOverlayProps {
  visible: boolean;
}

const STEPS = [
  {
    icon: Footprints,
    badge: 'STEP 1 / 3 · 自由漫游小镇',
    title: 'WASD / 点击地面漫步 · Space 或 E 互动',
    body: '你可以直接在画面上点击任意地点自动寻路，也可以用 WASD 散步。走近门口信箱、盆栽、小橘猫「图灵」、14 家 AI 大厂门面或掌门人按 E/空格即可互动！',
    tip: '小提示：先回家拆开门口信箱里的老黄迎新来信，再出门去硅谷/江南/先锋三区串门！',
  },
  {
    icon: Compass,
    badge: 'STEP 2 / 3 · 底部星露谷快捷栏',
    title: '数字键 1 ~ 9 秒开全球快轨、AI 科普中心与交易所',
    body: '屏幕正下方是经典的《星露谷》9 格工具栏：按 1 打开全球快轨地图与生态星座图，按 3 打开 AI 普及中心（零门槛测验/真实 Token 算账器/日常 Prompt 库），按 4 进入全球智算交易所。',
    tip: '屏幕顶部中间还有可点击的小地图导航条，点哪儿主角就往哪儿快步走！',
  },
  {
    icon: Bot,
    badge: 'STEP 3 / 3 · 随身 AI 科普导师',
    title: '随时按 T 呼叫「小像素 Bot」诊断账单与答疑',
    body: '不管遇到不懂的 AI 名词（Token/MoE/RAG/量化）、想知道某位掌门人最爱什么礼物，还是需要 CFO 级别的现金流诊断，按 T 就能立刻提问——甚至可以填入你自己的 API Key 开启真人级大模型对话！',
    tip: '准备好了吗？祝你在算力纪元里，走出属于自己的 AI 人生！',
  },
];

export const OnboardingTourOverlay: React.FC<OnboardingTourOverlayProps> = ({ visible }) => {
  const [dismissed, setDismissed] = React.useState<boolean>(() => {
    try {
      return window.localStorage.getItem(STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [step, setStep] = React.useState(0);

  if (!visible || dismissed) return null;

  const finish = () => {
    try {
      window.localStorage.setItem(STORAGE_KEY, '1');
    } catch {
      // ignore
    }
    setDismissed(true);
  };

  const curr = STEPS[step];
  const Icon = curr.icon;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex justify-center px-3">
      <div className="pixel-panel-cyan pointer-events-auto w-full max-w-xl border-2 border-cyan-400/90 bg-[#0b1224]/95 p-4 shadow-2xl">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center border border-cyan-400/60 bg-cyan-950/70 text-cyan-300">
              <Icon className="h-4 w-4" />
            </div>
            <div>
              <div className="font-pixel text-[10px] text-cyan-300">{curr.badge}</div>
              <h3 className="text-sm font-black text-white">{curr.title}</h3>
            </div>
          </div>
          <button
            type="button"
            onClick={finish}
            className="pixel-btn px-2 py-1 text-[10px] text-slate-300 cursor-pointer"
            title="跳过引导"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <p className="mt-2.5 text-xs leading-relaxed text-slate-200">{curr.body}</p>
        <div className="mt-2 flex items-center gap-1.5 bg-[#090f1f] px-2.5 py-1.5 text-[11px] text-amber-200">
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-400" />
          <span>{curr.tip}</span>
        </div>

        <div className="mt-3 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            {STEPS.map((_, idx) => (
              <span
                key={idx}
                className={`h-2 w-5 transition-all ${
                  idx === step ? 'bg-cyan-400' : idx < step ? 'bg-emerald-500' : 'bg-slate-700'
                }`}
              />
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={finish}
              className="text-[11px] text-slate-400 hover:text-white cursor-pointer"
            >
              跳过指引
            </button>
            {step < STEPS.length - 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => s + 1)}
                className="pixel-btn-cyan px-3 py-1 text-xs font-black cursor-pointer"
              >
                下一步 →
              </button>
            ) : (
              <button
                type="button"
                onClick={finish}
                className="pixel-btn-emerald px-3.5 py-1 text-xs font-black cursor-pointer"
              >
                开始漫游！
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
