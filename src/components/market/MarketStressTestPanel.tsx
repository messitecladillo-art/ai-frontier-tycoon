import React from 'react';
import { CloudLightning, ShieldAlert } from 'lucide-react';
import { pixelSfx } from '@/engine/audio/pixelSfx';
import {
  BLACK_SWAN_SCENARIOS,
  runPortfolioStressTest,
  type BlackSwanScenarioId,
} from '@/engine/game/marketStressTest';
import type { VirtualMarketState } from '@/engine/game/virtualMarket';

interface MarketStressTestPanelProps {
  market: VirtualMarketState;
  cashRmb: number;
}

export const MarketStressTestPanel: React.FC<MarketStressTestPanelProps> = ({
  market,
  cashRmb,
}) => {
  const [scenarioId, setScenarioId] = React.useState<BlackSwanScenarioId>('open_source_shock');
  const report = React.useMemo(
    () => runPortfolioStressTest(market, cashRmb, scenarioId),
    [market, cashRmb, scenarioId]
  );

  const gradeColor =
    report.resilienceGrade.startsWith('S') || report.resilienceGrade.startsWith('A')
      ? 'text-emerald-300 border-emerald-500/50 bg-emerald-950/40'
      : report.resilienceGrade.startsWith('B')
      ? 'text-cyan-300 border-cyan-500/50 bg-cyan-950/40'
      : 'text-rose-300 border-rose-500/50 bg-rose-950/40';

  return (
    <div className="pixel-panel-amber space-y-3 p-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 text-sm font-black text-amber-200">
            <CloudLightning className="h-4 w-4 text-amber-300" />
            🌪️ 华尔街 AI 黑天鹅组合压力测试台（沙盘无损演练）
          </div>
          <p className="mt-0.5 text-[11px] text-slate-300">
            基于你当前真实的多头股票、融券空单、GPU 算力期货与现金仓位，模拟 5 大 AI 产业级黑天鹅突发冲击！
          </p>
        </div>
        <span className={`border px-2.5 py-1 font-mono text-xs font-black ${gradeColor}`}>
          抗风险评级：{report.resilienceGrade}
        </span>
      </div>

      {/* 5 Black Swan Scenario Buttons */}
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
        {BLACK_SWAN_SCENARIOS.map((sc) => {
          const active = sc.id === scenarioId;
          return (
            <button
              key={sc.id}
              type="button"
              onClick={() => {
                pixelSfx.voiceBlip(510);
                setScenarioId(sc.id);
              }}
              className={`border-2 p-2.5 text-left transition cursor-pointer ${
                active
                  ? 'border-amber-300 bg-slate-900'
                  : 'border-slate-700 bg-slate-950/80 hover:border-amber-400/50'
              }`}
            >
              <div className="text-[11px] font-black text-white">{sc.title}</div>
              <div
                className="mt-1 inline-block px-1.5 py-0.5 text-[9px] font-black text-slate-950"
                style={{ backgroundColor: sc.accent }}
              >
                {sc.badge}
              </div>
            </button>
          );
        })}
      </div>

      {/* Live Shock Impact Breakdown */}
      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5 font-mono">
        <div className="pixel-panel-dark p-2.5 text-center">
          <div className="text-[10px] text-slate-400">多头股权冲击</div>
          <div
            className={`mt-0.5 text-sm font-black ${
              report.longDeltaRmb >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {report.longDeltaRmb >= 0 ? '+' : ''}¥{report.longDeltaRmb.toLocaleString()}
          </div>
        </div>
        <div className="pixel-panel-dark p-2.5 text-center">
          <div className="text-[10px] text-slate-400">空单对冲净额</div>
          <div
            className={`mt-0.5 text-sm font-black ${
              report.shortDeltaRmb >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {report.shortDeltaRmb >= 0 ? '+' : ''}¥{report.shortDeltaRmb.toLocaleString()}
          </div>
        </div>
        <div className="pixel-panel-dark p-2.5 text-center">
          <div className="text-[10px] text-slate-400">GPU 期货冲击</div>
          <div
            className={`mt-0.5 text-sm font-black ${
              report.futuresDeltaRmb >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {report.futuresDeltaRmb >= 0 ? '+' : ''}¥{report.futuresDeltaRmb.toLocaleString()}
          </div>
        </div>
        <div className="pixel-panel-dark p-2.5 text-center">
          <div className="text-[10px] text-slate-400">总冲击盈亏</div>
          <div
            className={`mt-0.5 text-sm font-black ${
              report.totalShockPnlRmb >= 0 ? 'text-emerald-300' : 'text-rose-400'
            }`}
          >
            {report.totalShockPnlRmb >= 0 ? '+' : ''}¥{report.totalShockPnlRmb.toLocaleString()} (
            {report.drawdownPct >= 0 ? '+' : ''}
            {report.drawdownPct}%)
          </div>
        </div>
        <div className="pixel-panel-dark p-2.5 text-center">
          <div className="text-[10px] text-slate-400">冲击后总流动净值</div>
          <div className="mt-0.5 text-sm font-black text-amber-300">
            ¥{report.projectedNetWorthRmb.toLocaleString()}
          </div>
        </div>
      </div>

      {/* Narrative & Actionable Hedging Lesson */}
      <div className="flex items-start gap-2 border border-amber-500/35 bg-slate-950/85 p-2.5 text-[11px] leading-relaxed text-amber-100">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
        <div>
          <div className="font-bold text-white">{report.scenario.headline}</div>
          <div className="mt-1 text-emerald-200">🧭 首席风控建议：{report.actionableAdvice}</div>
        </div>
      </div>
    </div>
  );
};
