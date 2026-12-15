import React from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  CheckCircle2,
  FlaskConical,
  Landmark,
  Layers,
  MapPin,
  Package,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { pixelSfx } from '@/engine/audio/pixelSfx';
import type { CompanyId, LabId } from '@/engine/game/types';
import { COMPANY_SCENES } from '@/engine/game/worldData';
import { HQ_EXHIBITS } from '@/engine/world/companyInteriorData';
import { COMPANY_PRODUCT_SHOWROOMS } from '@/engine/world/companyProductShowroom';
import { HQ_ATMOSPHERE_PROFILES } from '@/engine/world/hqAtmosphereRenderer';
import { ShowroomInteractiveDemo } from '@/components/world/showroomDemos';

export interface HqProductShowroomModalProps {
  companyId: CompanyId;
  inspectedExhibitCount: number;
  onClose: () => void;
  onOpenCodex: () => void;
  onEnterLab: (lab: LabId) => void;
  onClaimDemoBonus: (companyId: CompanyId) => void;
}

export const HqProductShowroomModal: React.FC<HqProductShowroomModalProps> = ({
  companyId,
  inspectedExhibitCount,
  onClose,
  onOpenCodex,
  onEnterLab,
  onClaimDemoBonus,
}) => {
  const showroom = COMPANY_PRODUCT_SHOWROOMS[companyId];
  const exhibit = HQ_EXHIBITS[companyId];
  const comp = COMPANY_SCENES[companyId];
  const atmo = HQ_ATMOSPHERE_PROFILES[companyId];

  const [activeTab, setActiveTab] = React.useState<'products' | 'demo'>('products');
  const [selectedProductId, setSelectedProductId] = React.useState<string>(
    showroom.products[0]?.id ?? ''
  );
  const [claimedCompanyIds, setClaimedCompanyIds] = React.useState<Partial<Record<CompanyId, boolean>>>(
    {}
  );
  const claimedRef = React.useRef<Set<CompanyId>>(new Set());

  // Reset tab and product focus when switching between HQ venues
  React.useEffect(() => {
    setActiveTab('products');
    setSelectedProductId(COMPANY_PRODUCT_SHOWROOMS[companyId].products[0]?.id ?? '');
  }, [companyId]);

  // Close modal cleanly on Escape
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const demoCompleted = Boolean(claimedCompanyIds[companyId]);

  const handleCompleteDemo = React.useCallback(() => {
    if (claimedRef.current.has(companyId)) return;
    claimedRef.current.add(companyId);
    setClaimedCompanyIds((prev) => ({ ...prev, [companyId]: true }));
    pixelSfx.levelUp();
    onClaimDemoBonus(companyId);
  }, [companyId, onClaimDemoBonus]);

  const activeProduct =
    showroom.products.find((p) => p.id === selectedProductId) ?? showroom.products[0];

  const labDisplayLabel = comp.linkedLabId.replace('lab', 'LAB ');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-2.5 backdrop-blur-xs sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="全球 AI 总部产品展厅与交互体验台"
        className="pixel-panel flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden"
        style={{
          borderColor: showroom.accentColor,
          boxShadow: `inset 0 1px 0 0 rgba(226, 232, 240, 0.25), 0 0 34px -10px ${showroom.accentColor}66, 0 12px 32px rgba(2, 6, 18, 0.85)`,
        }}
      >
        {/* ================= HEADER ================= */}
        <div
          className="relative border-b border-slate-700/80 px-4 py-3.5 sm:px-5"
          style={{
            background: `linear-gradient(125deg, ${showroom.accentColor}20 0%, rgba(15, 22, 44, 0.96) 48%, rgba(10, 14, 28, 0.98) 100%)`,
          }}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-1.5">
              {/* Top Meta Badges */}
              <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                <span
                  className="font-pixel inline-flex items-center gap-1 px-2 py-0.5 font-black text-slate-950"
                  style={{ backgroundColor: showroom.accentColor }}
                >
                  <Landmark className="h-3 w-3" />
                  {comp.name} · {comp.tributeLabel}
                </span>
                <span className="rpg-hud-glass inline-flex items-center gap-1 px-2 py-0.5 font-mono text-slate-200">
                  <MapPin className="h-3 w-3 text-cyan-300" />
                  {exhibit.cityTag}
                </span>
                <span className="rpg-hud-glass inline-flex items-center gap-1 px-2 py-0.5 text-cyan-200">
                  <Sparkles className="h-3 w-3 text-amber-300" />
                  {atmo.themeLabel}
                </span>
                <span className="border border-amber-400/40 bg-amber-950/55 px-2 py-0.5 font-mono font-bold text-amber-200">
                  已打卡馆藏 {inspectedExhibitCount}/14
                </span>
              </div>

              {/* Showroom Title & Positioning */}
              <h2 className="text-base font-black tracking-tight text-white sm:text-lg">
                {showroom.showroomTitle}
              </h2>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <p className="text-slate-200">{showroom.positioning}</p>
                <span className="inline-flex items-center gap-1 border border-slate-600/70 bg-slate-900/80 px-2 py-0.5 font-mono text-[10px] font-bold text-cyan-200">
                  <Layers className="h-3 w-3" />
                  {showroom.businessModelTag}
                </span>
              </div>
            </div>

            <button
              type="button"
              aria-label="关闭展厅"
              onClick={onClose}
              className="pixel-btn shrink-0 p-1.5 text-slate-300 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* ================= TWO PROMINENT TABS ================= */}
        <div
          role="tablist"
          aria-label="展厅视图切换"
          className="grid grid-cols-1 gap-2 border-b border-slate-700/80 bg-[#0b1022] px-4 py-2 sm:grid-cols-2 sm:px-5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'products'}
            onClick={() => {
              setActiveTab('products');
              pixelSfx.voiceBlip(520);
            }}
            className={`flex items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs transition-all cursor-pointer ${
              activeTab === 'products'
                ? 'pixel-btn-cyan font-black'
                : 'pixel-btn text-slate-300 hover:text-white'
            }`}
          >
            <span className="flex items-center gap-2 truncate">
              <Package className="h-4 w-4 shrink-0" />
              <span className="truncate">📦 所属全系产品详览 ({showroom.products.length} 款)</span>
            </span>
            <span className="shrink-0 font-mono text-[10px] opacity-85">参数 · 场景 · 避坑</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'demo'}
            onClick={() => {
              setActiveTab('demo');
              pixelSfx.trainPulse();
            }}
            className={`flex items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs transition-all cursor-pointer ${
              activeTab === 'demo'
                ? 'pixel-btn-amber font-black'
                : 'pixel-btn text-slate-200 hover:text-white'
            }`}
          >
            <span className="flex min-w-0 items-center gap-2">
              <FlaskConical className="h-4 w-4 shrink-0" />
              <span className="truncate">🧪 专属交互体验台：{showroom.demoTitle}</span>
            </span>
            <span
              className={`shrink-0 inline-flex items-center gap-1 px-2 py-0.5 font-mono text-[10px] font-black ${
                demoCompleted ? 'bg-emerald-500/30 text-emerald-200' : 'bg-slate-950/60 text-amber-200'
              }`}
            >
              {demoCompleted ? (
                <>
                  <CheckCircle2 className="h-3 w-3" /> 已领 +35⚡
                </>
              ) : (
                <>
                  <Zap className="h-3 w-3" /> +35⚡ 体验奖励
                </>
              )}
            </span>
          </button>
        </div>

        {/* ================= MAIN SCROLLABLE CONTENT ================= */}
        <div className="min-h-0 flex-1 overflow-y-auto bg-[#0e1429]/90">
          {activeTab === 'products' ? (
            <div className="flex flex-col gap-2.5 p-3 sm:p-3.5">
              <div className="grid gap-3.5 md:grid-cols-12">
                {/* Left Product Selector List */}
                <div className="space-y-2 md:col-span-4">
                  <div className="flex items-center justify-between font-pixel text-[10px] font-bold text-slate-400">
                    <span>点击切换核心产品线</span>
                    <span className="font-mono text-cyan-300">{showroom.products.length} ITEMS</span>
                  </div>
                  <div className="space-y-2">
                    {showroom.products.map((item, idx) => {
                      const isSelected = item.id === activeProduct?.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setSelectedProductId(item.id);
                            pixelSfx.voiceBlip(480 + idx * 45);
                          }}
                          className={`group flex w-full items-start gap-2.5 p-3 text-left transition-all cursor-pointer ${
                            isSelected
                              ? 'pixel-panel-cyan'
                              : 'pixel-panel-dark opacity-85 hover:opacity-100'
                          }`}
                        >
                          <span
                            className={`mt-0.5 shrink-0 px-1.5 py-0.5 font-mono text-[10px] font-black ${
                              isSelected ? 'bg-cyan-400 text-slate-950' : 'bg-slate-800 text-slate-300'
                            }`}
                          >
                            0{idx + 1}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-black leading-snug text-white">{item.name}</div>
                            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px]">
                              <span className="bg-slate-900/90 px-1.5 py-0.5 text-cyan-200">
                                {item.category}
                              </span>
                              <span className="font-mono text-slate-400">{item.releaseEra}</span>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Right Rich Product Card */}
                {activeProduct && (
                  <div className="pixel-panel-dark flex flex-col justify-between space-y-3.5 p-4 md:col-span-8">
                    <div className="space-y-3">
                      {/* Category + Release Era */}
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className="px-2 py-0.5 font-pixel text-[10px] font-black text-slate-950"
                            style={{ backgroundColor: showroom.accentColor }}
                          >
                            {activeProduct.category}
                          </span>
                          <span className="border border-slate-700 bg-slate-950/80 px-2 py-0.5 font-mono text-[10px] text-amber-200">
                            ⏱ {activeProduct.releaseEra}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTab('demo');
                            pixelSfx.trainPulse();
                          }}
                          className="font-mono text-[11px] font-bold text-amber-300 underline decoration-amber-400/50 underline-offset-4 hover:text-amber-200 cursor-pointer"
                        >
                          去交互体验台实操 →
                        </button>
                      </div>

                      {/* Name + Tagline + Plain Intro */}
                      <div>
                        <h3 className="text-base font-black text-white sm:text-lg">
                          {activeProduct.name}
                        </h3>
                        <p className="mt-1 text-xs font-bold text-cyan-300">
                          「{activeProduct.tagline}」
                        </p>
                        <p className="mt-2 text-xs leading-relaxed text-slate-200 sm:text-[13px]">
                          {activeProduct.plainIntro}
                        </p>
                      </div>

                      {/* 2x2 Technical Specs Grid */}
                      <div>
                        <div className="mb-1.5 font-pixel text-[10px] font-bold text-slate-400">
                          ⚙️ 核心技术规格与能力参数
                        </div>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          {activeProduct.specs.map((spec) => (
                            <div
                              key={spec.label}
                              className="border border-slate-700/75 bg-[#0a1022] px-3 py-2"
                            >
                              <div className="font-mono text-[10px] font-bold text-cyan-300">
                                {spec.label}
                              </div>
                              <div className="mt-0.5 text-xs font-semibold leading-snug text-slate-100">
                                {spec.value}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Best Use Cases Pills */}
                      <div>
                        <div className="mb-1.5 font-pixel text-[10px] font-bold text-emerald-300">
                          🎯 最擅长的真实应用场景
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {activeProduct.useCases.map((uc) => (
                            <span
                              key={uc}
                              className="border border-emerald-500/40 bg-emerald-950/45 px-2.5 py-1 text-[11px] font-bold text-emerald-100"
                            >
                              ✓ {uc}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Honest Watch-Out Box */}
                    <div className="flex items-start gap-2.5 border border-amber-500/45 bg-amber-950/30 p-3 text-xs">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                      <div>
                        <span className="font-black text-amber-300">坦诚避坑与局限提醒：</span>
                        <span className="leading-relaxed text-amber-100">{activeProduct.watchOut}</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Sleek Venue Landmark Exhibit Footer Panel */}
              <div className="pixel-panel-amber space-y-2 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-500/30 pb-2">
                  <div className="flex items-center gap-2">
                    <Award className="h-4 w-4 text-amber-300" />
                    <span className="text-xs font-black text-amber-200">
                      🏛️ 本馆镇馆地标藏品：{exhibit.title}
                    </span>
                  </div>
                  <span className="font-mono text-[10px] text-amber-300/90">{exhibit.hallTitle}</span>
                </div>

                <div className="grid gap-2.5 text-xs leading-relaxed md:grid-cols-2">
                  <div className="border border-slate-700/60 bg-slate-950/60 p-2.5 text-slate-200">
                    <span className="font-black text-cyan-300">🔍 展馆揭秘：</span>
                    {exhibit.trivia}
                  </div>
                  <div className="border border-emerald-500/30 bg-emerald-950/25 p-2.5 text-emerald-100">
                    <span className="font-black text-emerald-300">💡 普通人现实锦囊：</span>
                    {exhibit.realWorldTakeaway}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3.5 p-4 sm:p-5">
              {/* Demo Banner with Live Completion Badge */}
              <div className="pixel-panel-dark flex flex-wrap items-center justify-between gap-3 p-3.5">
                <div className="min-w-0">
                  <h3 className="text-sm font-black text-white sm:text-base">🧪 {showroom.demoTitle}</h3>
                  <p className="mt-0.5 text-xs text-slate-300">{showroom.demoSubtitle}</p>
                </div>

                <div
                  className={`shrink-0 inline-flex items-center gap-1.5 border px-3 py-1.5 font-mono text-xs font-black ${
                    demoCompleted
                      ? 'border-emerald-400 bg-emerald-500/25 text-emerald-200'
                      : 'border-amber-400/60 bg-amber-500/15 text-amber-200'
                  }`}
                >
                  {demoCompleted ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                      已达成体验 · +35⚡ 体验奖励已发放
                    </>
                  ) : (
                    <>
                      <Zap className="h-4 w-4 text-amber-300" />
                      +35⚡ 体验奖励（互动解锁）
                    </>
                  )}
                </div>
              </div>

              {/* Embedded Bespoke Interactive Simulator */}
              <ShowroomInteractiveDemo
                companyId={companyId}
                demoKind={showroom.demoKind}
                accentColor={showroom.accentColor}
                onCompleteDemo={handleCompleteDemo}
              />
            </div>
          )}
        </div>

        {/* ================= FOOTER ACTION BAR ================= */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-700/80 bg-[#0b1022] px-4 py-3 sm:px-5">
          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-slate-300">
            <span className="font-bold text-amber-300">已打卡馆藏 {inspectedExhibitCount}/14</span>
            <span className="hidden text-slate-600 sm:inline">|</span>
            <span className="hidden text-slate-400 sm:inline">关联深度实验：{comp.deepDiveTitle}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                pixelSfx.letterOpen();
                onOpenCodex();
              }}
              className="pixel-btn flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-cyan-200 cursor-pointer"
            >
              <BookOpen className="h-3.5 w-3.5" />
              📖 查阅关联百科
            </button>

            <button
              type="button"
              onClick={() => {
                pixelSfx.door();
                onEnterLab(comp.linkedLabId);
              }}
              className="pixel-btn-cyan flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-black cursor-pointer"
            >
              🔬 进 {labDisplayLabel} 原理台
            </button>

            <button
              type="button"
              onClick={onClose}
              className="pixel-btn-amber px-4 py-1.5 text-xs font-black cursor-pointer"
            >
              关闭展厅
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
