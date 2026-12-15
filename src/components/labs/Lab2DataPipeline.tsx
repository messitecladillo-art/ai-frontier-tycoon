import React from 'react';
import { ArrowLeft, CheckCircle2, Database, Filter, Play, Search, ShieldAlert, Sparkles } from 'lucide-react';
import {
  RAW_CORPUS_DOCUMENTS,
  retrieveMiniRagTopK,
  runDataPipeline,
  type DataPipelineConfig,
  type RawCorpusDoc,
} from '@/engine/ai/dataPipeline';
import { MiniCausalTransformer } from '@/engine/ai/miniTransformer';
import { useGameStore } from '@/store/gameStore';
import { LabBeginnerBridge } from './LabBeginnerBridge';

export const Lab2DataPipeline: React.FC = () => {
  const { applyLab2Result, setActiveView } = useGameStore();

  const [config, setConfig] = React.useState<DataPipelineConfig>({
    minLength: 0,
    enableSpamFilter: false,
    dedupJaccardThreshold: 1.0,
    enablePoisonGuard: false,
    businessWeight: 1,
  });

  const [retrainState, setRetrainState] = React.useState<{
    running: boolean;
    loss?: number;
    sample?: string;
  }>({ running: false });
  const [ragQuery, setRagQuery] = React.useState('企业版年费报价和退款政策是什么？');
  const [customRagText, setCustomRagText] = React.useState('');
  const [customDocs, setCustomDocs] = React.useState<RawCorpusDoc[]>([]);

  const result = React.useMemo(
    () => runDataPipeline(RAW_CORPUS_DOCUMENTS, config),
    [config]
  );
  const ragCorpus = React.useMemo(
    () => [...customDocs, ...result.keptDocs],
    [customDocs, result.keptDocs]
  );
  const ragHits = React.useMemo(
    () => retrieveMiniRagTopK(ragQuery, ragCorpus, 3),
    [ragQuery, ragCorpus]
  );

  const handleAddCustomDoc = () => {
    const trimmed = customRagText.trim();
    if (!trimmed) return;
    setCustomDocs((prev) => [
      {
        id: `custom-${Date.now()}`,
        source: '📌 你注入的私有文档',
        domain: 'business',
        text: trimmed,
        flag: 'clean',
      },
      ...prev.slice(0, 4),
    ]);
    setCustomRagText('');
  };

  const passed = result.poisonLeakCount === 0 && result.cleanlinessScore >= 85;

  const handleRetrainCheck = () => {
    if (!result.trainingCorpus.trim()) return;
    setRetrainState({ running: true });
    setTimeout(() => {
      const model = new MiniCausalTransformer(result.trainingCorpus, {
        seed: 77,
        learningRate: 0.026,
      });
      let lastLoss = 3.5;
      for (let i = 0; i < 48; i++) {
        lastLoss = model.trainStep(6).loss;
      }
      const sample = model.generate('客户问报价：', 24, 0.55);
      setRetrainState({ running: false, loss: lastLoss, sample });
    }, 30);
  };

  const handleDeploy = () => {
    applyLab2Result({
      cleanlinessScore: result.cleanlinessScore,
      dedupScore: result.dedupScore,
      poisonLeakCount: result.poisonLeakCount,
      predictedHallucinationRate: result.predictedHallucinationRate,
      retrainedLoss: retrainState.loss,
    });
    setActiveView('world');
  };

  const flagStyle: Record<string, { label: string; cls: string }> = {
    clean: { label: '优质正样本', cls: 'bg-emerald-950 text-emerald-300' },
    duplicate: { label: '近似重复', cls: 'bg-amber-950 text-amber-300' },
    spam_ad: { label: '垃圾广告', cls: 'bg-orange-950 text-orange-300' },
    low_quality: { label: '低质水贴', cls: 'bg-slate-800 text-slate-300' },
    poisoned: { label: '☠ 1元投毒样本', cls: 'bg-rose-950 text-rose-300' },
  };

  return (
    <div className="mx-auto max-w-7xl space-y-4 px-3 py-4 sm:px-5">
      <div className="pixel-panel flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setActiveView('world')}
            className="pixel-btn flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-200 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" /> 返回像素世界
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-pixel bg-emerald-950 px-2 py-0.5 text-[10px] text-emerald-300">
                LAB 2 // CS336 A4 · DATA CURATION
              </span>
              <h1 className="text-lg font-black text-white">语料净化槽：去重、去毒与“吃垃圾吐垃圾”实测</h1>
            </div>
            <p className="text-xs text-slate-400">
              搭出 4 级工业过滤漏斗清洗 23 条混合脏语料，并把清洗后的真实语料直接喂进微型 Transformer 验收效果！
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleDeploy}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-black cursor-pointer ${
            passed ? 'pixel-btn-emerald' : 'pixel-btn-amber'
          }`}
        >
          <CheckCircle2 className="h-4 w-4" />
          <span>{passed ? '净化达标！投产并激活 RAG (领 ¥16,000 + 450⚡)' : '保存当前过滤流水线'}</span>
        </button>
      </div>

      {/* Live KPI Row */}
      <LabBeginnerBridge labId="lab2" />

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className={`p-3 text-xs ${result.cleanlinessScore >= 85 ? 'pixel-panel-emerald' : 'pixel-panel-amber'}`}>
          <div className="text-slate-400">语料干净度 (目标 ≥85)</div>
          <div className="font-mono mt-1 text-xl font-black text-white">{result.cleanlinessScore} 分</div>
        </div>
        <div className={`p-3 text-xs ${result.poisonLeakCount === 0 ? 'pixel-panel-emerald' : 'pixel-panel-crimson'}`}>
          <div className="text-slate-400">1元毒化泄露 (目标 = 0)</div>
          <div className="font-mono mt-1 text-xl font-black text-white">{result.poisonLeakCount} 条</div>
        </div>
        <div className="pixel-panel-dark p-3 text-xs">
          <div className="text-slate-400">模糊去重清除率</div>
          <div className="font-mono mt-1 text-xl font-black text-cyan-300">{result.dedupScore}%</div>
        </div>
        <div className="pixel-panel-dark p-3 text-xs">
          <div className="text-slate-400">预计模型幻觉基准</div>
          <div className="font-mono mt-1 text-xl font-black text-amber-300">
            {(result.predictedHallucinationRate * 100).toFixed(1)}%
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        {/* Left: Filter Pipeline Controls */}
        <div className="pixel-panel space-y-3.5 p-4 lg:col-span-5">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-emerald-400" />
            <h2 className="text-sm font-black text-white">4 级语料过滤管线配置</h2>
          </div>

          <div className="pixel-panel-dark p-3">
            <div className="mb-1 flex justify-between text-xs">
              <span className="font-bold text-slate-200">Stage 1 · 最小长度阈值</span>
              <span className="font-mono text-cyan-300">{config.minLength} 字</span>
            </div>
            <input
              type="range"
              min={0}
              max={24}
              step={2}
              value={config.minLength}
              onChange={(e) => setConfig((c) => ({ ...c, minLength: Number(e.target.value) }))}
              className="lab-slider w-full"
            />
          </div>

          <label className="pixel-panel-dark flex cursor-pointer items-center justify-between p-3 text-xs">
            <div>
              <div className="font-bold text-slate-200">Stage 2 · 启发式正则去广告</div>
              <div className="text-[10px] text-slate-400">拦截刷单、娱乐城、加微信等垃圾爬虫文本</div>
            </div>
            <input
              type="checkbox"
              checked={config.enableSpamFilter}
              onChange={(e) => setConfig((c) => ({ ...c, enableSpamFilter: e.target.checked }))}
              className="h-4 w-4 accent-emerald-400"
            />
          </label>

          <div className="pixel-panel-dark p-3">
            <div className="mb-1 flex justify-between text-xs">
              <span className="font-bold text-slate-200">Stage 3 · 3-gram Jaccard 模糊去重</span>
              <span className="font-mono text-amber-300">
                {config.dedupJaccardThreshold >= 0.99 ? '关闭' : `相似度 ≥ ${config.dedupJaccardThreshold.toFixed(2)}`}
              </span>
            </div>
            <input
              type="range"
              min={0.5}
              max={1.0}
              step={0.05}
              value={config.dedupJaccardThreshold}
              onChange={(e) =>
                setConfig((c) => ({ ...c, dedupJaccardThreshold: Number(e.target.value) }))
              }
              className="lab-slider w-full"
            />
          </div>

          <label className="pixel-panel-dark flex cursor-pointer items-center justify-between p-3 text-xs">
            <div>
              <div className="flex items-center gap-1 font-bold text-rose-300">
                <ShieldAlert className="h-3.5 w-3.5" /> Stage 4 · 毒化/越权定价样本拦截
              </div>
              <div className="text-[10px] text-slate-400">清除混入语料的“1元贱卖 / 倒赔十倍”恶意样本</div>
            </div>
            <input
              type="checkbox"
              checked={config.enablePoisonGuard}
              onChange={(e) => setConfig((c) => ({ ...c, enablePoisonGuard: e.target.checked }))}
              className="h-4 w-4 accent-rose-400"
            />
          </label>

          {/* Funnel Drop Stats */}
          <div className="pixel-panel-dark space-y-1.5 p-3 text-xs">
            <div className="font-bold text-slate-300">过滤漏斗统计（原始 {RAW_CORPUS_DOCUMENTS.length} → 保留 {result.keptDocs.length}）</div>
            {result.stageDrops.map((st) => (
              <div key={st.stage} className="flex justify-between font-mono text-[11px]">
                <span className="text-slate-400">{st.stage}</span>
                <span className="text-rose-300">清除 -{st.droppedCount} 条</span>
              </div>
            ))}
          </div>

          {/* Real Retrain Test on Filtered Corpus */}
          <div className="pixel-panel-cyan space-y-2 p-3">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-black text-cyan-200">
                <Sparkles className="h-4 w-4" /> 用当前保留语料现场微调微模型
              </span>
              <button
                type="button"
                disabled={retrainState.running}
                onClick={handleRetrainCheck}
                className="pixel-btn-cyan flex items-center gap-1 px-3 py-1 text-xs font-bold cursor-pointer"
              >
                <Play className="h-3 w-3" />
                {retrainState.running ? '训练中...' : '现场验收'}
              </button>
            </div>
            {retrainState.sample ? (
              <div className="font-mono bg-[#080d1a] p-2.5 text-xs text-emerald-300">
                <div className="text-[10px] text-slate-400">Loss = {retrainState.loss?.toFixed(3)} · 实测吐字：</div>
                <div className="mt-1">{retrainState.sample}</div>
              </div>
            ) : (
              <p className="text-[11px] text-slate-300">
                试试先不开过滤点验收，再开全过滤点验收，亲眼感受“吃毒语料吐 1 元承诺”！
              </p>
            )}
          </div>

          {/* Live Browser Cosine-Similarity Mini-RAG Sandbox */}
          <div className="pixel-panel-dark space-y-2.5 p-3">
            <div className="flex items-center gap-1.5 text-xs font-black text-cyan-300">
              <Search className="h-3.5 w-3.5" />
              <span>🔍 真实浏览器 Mini-RAG 余弦相似度检索实测</span>
            </div>
            <input
              type="text"
              value={ragQuery}
              onChange={(e) => setRagQuery(e.target.value)}
              placeholder="输入任意客户提问，实时查看语料库召回 Top-3..."
              className="pixel-panel-dark w-full px-2.5 py-1.5 text-xs text-white focus:border-cyan-400 focus:outline-none"
            />
            <div className="flex gap-1.5">
              <input
                type="text"
                value={customRagText}
                onChange={(e) => setCustomRagText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAddCustomDoc();
                }}
                placeholder="➕ 粘贴你自己的商品说明/公司制度注入知识库试搜..."
                className="pixel-panel-dark flex-1 px-2.5 py-1 text-[11px] text-amber-100 placeholder-slate-500 focus:border-amber-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddCustomDoc}
                className="pixel-btn-amber shrink-0 px-2.5 py-1 text-[10px] font-black cursor-pointer"
              >
                注入 RAG
              </button>
            </div>
            <div className="space-y-1.5">
              {ragHits.length === 0 ? (
                <div className="text-[11px] text-slate-500">当前保留语料库无匹配条目</div>
              ) : (
                ragHits.map((hit, idx) => (
                  <div
                    key={hit.doc.id}
                    className={`border p-2 text-[11px] ${
                      hit.doc.flag === 'poisoned'
                        ? 'border-rose-500 bg-rose-950/40 text-rose-100'
                        : 'border-emerald-500/40 bg-emerald-950/25 text-slate-100'
                    }`}
                  >
                    <div className="flex items-center justify-between font-mono text-[10px]">
                      <span className="font-bold">
                        Top-{idx + 1} · {hit.doc.source}
                        {hit.doc.flag === 'poisoned' ? ' ⚠️ 毒化污染召回!' : ''}
                      </span>
                      <span className="text-cyan-300">
                        余弦相似度 {(hit.similarity * 100).toFixed(1)}%
                      </span>
                    </div>
                    <div className="mt-0.5 text-slate-200">{hit.doc.text}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right: Document X-Ray Inspector */}
        <div className="pixel-panel flex flex-col p-4 lg:col-span-7">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-cyan-400" />
              <h2 className="text-sm font-black text-white">
                语料池透视镜（即将送入模型训练的 {result.keptDocs.length} 条样本）
              </h2>
            </div>
            <span className="text-xs text-slate-400">已过滤 {result.droppedDocs.length} 条脏数据</span>
          </div>

          <div className="max-h-[480px] space-y-2 overflow-y-auto pr-1">
            {result.keptDocs.map((doc) => {
              const badge = flagStyle[doc.flag];
              return (
                <div key={doc.id} className="pixel-panel-dark p-2.5 text-xs">
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] text-slate-400">{doc.source}</span>
                    <span className={`px-1.5 py-0.5 text-[10px] font-bold ${badge.cls}`}>
                      {badge.label}
                    </span>
                  </div>
                  <p className="text-slate-100">{doc.text}</p>
                </div>
              );
            })}

            {result.droppedDocs.length > 0 && (
              <div className="border-t-2 border-slate-800 pt-2">
                <div className="mb-1.5 text-[11px] font-bold text-slate-500">
                  已拦截垃圾与毒化样本 ({result.droppedDocs.length})
                </div>
                <div className="space-y-1.5">
                  {result.droppedDocs.map(({ doc, reason }) => (
                    <div
                      key={doc.id}
                      className="border border-dashed border-slate-800 bg-[#0b0e1a] p-2 text-[11px] text-slate-500"
                    >
                      <span className="mr-2 bg-rose-950/70 px-1.5 py-0.5 text-[10px] text-rose-300">
                        {reason}
                      </span>
                      <span className="line-through">{doc.text}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
