import React from 'react';
import { ArrowRight, CheckCircle2, ChevronDown, ChevronUp, Lightbulb } from 'lucide-react';
import { pixelSfx } from '@/engine/audio/pixelSfx';
import type { LabId } from '@/engine/game/types';
import { useGameStore } from '@/store/gameStore';

const LAB_COURSE_STEPS: Array<{ id: LabId; short: string }> = [
  { id: 'lab0', short: 'Lab 0 采样' },
  { id: 'lab1', short: 'Lab 1 分词微模' },
  { id: 'lab2', short: 'Lab 2 语料RAG' },
  { id: 'lab3', short: 'Lab 3 显存缩放' },
  { id: 'lab4', short: 'Lab 4 对齐GRPO' },
  { id: 'lab5', short: 'Lab 5 智能体' },
];

interface LabBridgeCopy {
  metaphorTitle: string;
  plainAnalogy: string;
  whyCareInRealLife: string;
  quickStepTip: string;
}

const LAB_BRIDGE_DATA: Record<LabId, LabBridgeCopy> = {
  lab0: {
    metaphorTitle: '生活类比：AI 写字就像「按概率转盘抽下一个词」',
    plainAnalogy:
      '把「温度 Temperature」想象成醉酒程度：温度越高越爱胡吹海聊（写小说很好玩，做客服就乱报价）；把「Context 记忆窗」想象成小黑板，字写满了就会擦掉最前面写好的规矩！',
    whyCareInRealLife: '学会调低温度 + 锁住系统规矩，能让 AI 客服和办公助手的瞎编率直降 80%。',
    quickStepTip: '把 Temperature 拉到 0.3 以下、打开「锁定系统提示词」并留足上下文，立刻达标！',
  },
  lab1: {
    metaphorTitle: '生活类比：BPE 是「把常用字打包成快捷词典」，Transformer 是「边错边改的猜词学霸」',
    plainAnalogy:
      '如果你把「人工智能」四个字打包成 1 个词元而不是 4 个，账单瞬间变四分之一！而下方微型神经网络就在你的浏览器里真算梯度：每次猜错下一个字，就微调参数，Loss 越低说明越听话。',
    whyCareInRealLife: '彻底破除“AI 是玄学黑盒”的神秘感——原来它就是词典压缩 + 反复纠错的矩阵数学。',
    quickStepTip: '在左页点几下 BPE 合并，再切到右页点击「训练」让 Loss 降下去，两项达标直接领奖！',
  },
  lab2: {
    metaphorTitle: '生活类比：训练大模型就像「做菜选食材」——烂菜叶下锅，大厨也炒不出好菜',
    plainAnalogy:
      '互联网爬取的原始文本里混着大量复读广告、过时谣言甚至恶意“1元购”毒样本。如果不过滤直接喂给模型，模型就会把谣言当真理背下来。',
    whyCareInRealLife: '为什么企业做私有知识库（RAG）或微调时，80% 的功夫都花在“清洗文档”上，这里亲眼见分晓。',
    quickStepTip: '开启垃圾过滤、去重和防毒化过滤，把毒样本漏出降为 0、干净度提至 ≥85 分即可投产！',
  },
  lab3: {
    metaphorTitle: '生活类比：显存（VRAM）就像「快递车厢」——装不下大模型就会直接爆胎（OOM）',
    plainAnalogy:
      'FP16 原版模型像没抽真空的蓬松羽绒服，普通 4090 根本塞不下；开启 INT4 量化就像抽真空压缩袋，体积缩到 1/4 却几乎一样保暖！注意还要给“聊天记忆缓存（KV-Cache）”留出空间。',
    whyCareInRealLife: '亲手算清买显卡本地部署 vs 调云端 API 哪边更省钱，再也不被“买多少张卡”忽悠。',
    quickStepTip: '选中显卡和模型，切换 INT4 量化并调合理并发，消除红色 OOM 报错即可解锁老黄 85 折！',
  },
  lab4: {
    metaphorTitle: '生活类比：RLHF 是「训导员给小狗发零食」，奖励定歪了小狗就会钻空子',
    plainAnalogy:
      '如果你只按“字数长、会夸人”发零食，模型立刻就会演化成“水字数舔狗”（Reward Hacking）。右侧 GRPO 慢思考则像做奥数题前先打草稿纸，多给一点思考预算正确率飙升！',
    whyCareInRealLife: '看懂为什么 DeepSeek-R1 / OpenAI o 系列“慢思考”在数学代码上暴打快回答模型。',
    quickStepTip: '压低字数与拍马屁权重、拉高准确与安全权重并完成人类偏好标注，再试跑 GRPO 慢思考！',
  },
  lab5: {
    metaphorTitle: '生活类比：纯聊天模型是「大脑」，Agent 是给大脑装上「手脚（MCP 工具）+ 安全刹车」',
    plainAnalogy:
      '单靠大模型心算算账经常出错；给它挂上查库、计算器、查库存工具后，它会自己“思考 → 调工具 → 看结果 → 再回答”。但必须开防注入护栏，防止坏人在对话里骗它乱退款！',
    whyCareInRealLife: '学完本关你可以一键导出真实 Agent 配置 JSON，甚至填上 DeepSeek/通义/OpenAI API Key 真跑！',
    quickStepTip: '勾选所需工具、打开「防提示词注入护栏」、点「一键填入推荐提示词」并跑通全部 3 项考题！',
  },
};

export const LabBeginnerBridge: React.FC<{ labId: LabId }> = ({ labId }) => {
  const [open, setOpen] = React.useState(true);
  const completedLabs = useGameStore((s) => s.completedLabs);
  const setActiveView = useGameStore((s) => s.setActiveView);
  const copy = LAB_BRIDGE_DATA[labId];
  const currentIdx = LAB_COURSE_STEPS.findIndex((s) => s.id === labId);
  const nextStep = currentIdx >= 0 && currentIdx < LAB_COURSE_STEPS.length - 1
    ? LAB_COURSE_STEPS[currentIdx + 1]
    : null;

  // Wave 29: Press Escape (when not typing in inputs) to return to the pixel street cleanly!
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.key === 'Escape' &&
        !(document.activeElement instanceof HTMLInputElement) &&
        !(document.activeElement instanceof HTMLTextAreaElement)
      ) {
        setActiveView('world');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setActiveView]);

  return (
    <div className="space-y-2">
      {/* Wave 29: Seamless 6-Lab Stanford CS336 Course Stepper */}
      <div className="pixel-panel-dark flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-[11px]">
        <div className="flex flex-wrap items-center gap-1.5">
          {LAB_COURSE_STEPS.map((step) => {
            const active = step.id === labId;
            const done = completedLabs[step.id];
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => {
                  if (!active) {
                    pixelSfx.door();
                    setActiveView(step.id);
                  }
                }}
                className={`flex items-center gap-1 border px-2 py-1 font-bold transition cursor-pointer ${
                  active
                    ? 'border-amber-300 bg-amber-500/25 text-amber-200'
                    : done
                    ? 'border-emerald-500/45 bg-emerald-950/35 text-emerald-300 hover:border-emerald-300'
                    : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-cyan-400'
                }`}
              >
                {done && <CheckCircle2 className="h-3 w-3 text-emerald-400" />}
                <span>{step.short}</span>
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-2">
          {nextStep && (
            <button
              type="button"
              onClick={() => {
                pixelSfx.door();
                setActiveView(nextStep.id);
              }}
              className="pixel-btn-cyan flex items-center gap-1 px-2.5 py-1 text-[10px] font-black cursor-pointer"
            >
              <span>下一课：{nextStep.short}</span>
              <ArrowRight className="h-3 w-3" />
            </button>
          )}
          <span className="hidden font-mono text-[10px] text-slate-500 sm:inline">ESC 返回街区</span>
        </div>
      </div>

      <div className="pixel-panel-cyan bg-[#0c1629]/95 px-4 py-2.5 text-xs">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex items-center gap-2 text-left font-black text-cyan-200 cursor-pointer"
        >
          <Lightbulb className="h-4 w-4 shrink-0 text-amber-300" />
          <span>零基础 30 秒大白话导读 · {copy.metaphorTitle}</span>
        </button>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex items-center gap-1 text-[11px] font-bold text-slate-400 hover:text-white cursor-pointer"
        >
          <span>{open ? '收起' : '展开'}</span>
          {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>
      </div>

      {open && (
        <div className="mt-2 grid gap-2 border-t border-cyan-500/20 pt-2 text-[11px] leading-relaxed md:grid-cols-3">
          <div className="text-slate-200">
            <span className="font-bold text-cyan-300">🌱 人话解释：</span>
            {copy.plainAnalogy}
          </div>
          <div className="text-amber-100/90">
            <span className="font-bold text-amber-300">💰 现实价值：</span>
            {copy.whyCareInRealLife}
          </div>
          <div className="text-emerald-100/90">
            <span className="font-bold text-emerald-300">🎯 怎么通关：</span>
            {copy.quickStepTip}
          </div>
        </div>
      )}
      </div>
    </div>
  );
};
