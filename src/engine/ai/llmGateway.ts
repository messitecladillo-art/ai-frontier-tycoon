/**
 * Unified BYOK & Local Ollama LLM Gateway.
 * Keeps API keys strictly in volatile RAM by default (session-only zero-leak policy),
 * offers 7 mainstream China/Global/Local presets, timeout circuit-breaking, and
 * real-world Ollama deployment command generation.
 */

export type LlmProviderPresetId =
  | 'local_ollama'
  | 'deepseek'
  | 'openai'
  | 'qwen'
  | 'kimi'
  | 'zhipu'
  | 'siliconflow';

export interface LlmProviderPreset {
  id: LlmProviderPresetId;
  label: string;
  baseUrl: string;
  defaultModel: string;
  requiresKey: boolean;
  regionHint: string;
}

export const LLM_PROVIDER_PRESETS: LlmProviderPreset[] = [
  {
    id: 'local_ollama',
    label: '本地 Ollama（100% 离线零费用）',
    baseUrl: 'http://localhost:11434/v1',
    defaultModel: 'qwen2.5:7b',
    requiresKey: false,
    regionHint: '需本机运行 Ollama 并允许跨域 (OLLAMA_ORIGINS=*)',
  },
  {
    id: 'deepseek',
    label: 'DeepSeek 深度求索',
    baseUrl: 'https://api.deepseek.com/v1',
    defaultModel: 'deepseek-chat',
    requiresKey: true,
    regionHint: '国内直连低延迟 · 性价比极高',
  },
  {
    id: 'qwen',
    label: '阿里云百炼 · 通义千问 Qwen',
    baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    defaultModel: 'qwen-plus',
    requiresKey: true,
    regionHint: '国内直连 · OpenAI 兼容接口',
  },
  {
    id: 'kimi',
    label: '月之暗面 · Kimi',
    baseUrl: 'https://api.moonshot.cn/v1',
    defaultModel: 'moonshot-v1-8k',
    requiresKey: true,
    regionHint: '国内直连 · 长文本体验优异',
  },
  {
    id: 'zhipu',
    label: '智谱开放平台 · GLM',
    baseUrl: 'https://open.bigmodel.cn/api/paas/v4',
    defaultModel: 'glm-4-flash',
    requiresKey: true,
    regionHint: '国内直连 · 含免费高速 Flash 模型',
  },
  {
    id: 'siliconflow',
    label: '硅基流动 SiliconFlow',
    baseUrl: 'https://api.siliconflow.cn/v1',
    defaultModel: 'Qwen/Qwen2.5-7B-Instruct',
    requiresKey: true,
    regionHint: '国内直连 · 汇聚主流开源模型',
  },
  {
    id: 'openai',
    label: 'OpenAI 官方接口',
    baseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
    requiresKey: true,
    regionHint: '海外节点 / 支持自定义中转 Base URL',
  },
];

// Session-only volatile RAM vault — never serialized to localStorage or save JSON!
let sessionApiKey = '';

export function setSessionApiKey(key: string): void {
  sessionApiKey = key.trim();
}

export function getSessionApiKey(): string {
  return sessionApiKey;
}

export function clearSessionApiKey(): void {
  sessionApiKey = '';
}

export function getLlmPreset(id: LlmProviderPresetId): LlmProviderPreset {
  return LLM_PROVIDER_PRESETS.find((p) => p.id === id) ?? LLM_PROVIDER_PRESETS[0];
}

export async function probeLlmEndpoint(config: {
  baseUrl: string;
  apiKey?: string;
  model: string;
  timeoutMs?: number;
}): Promise<{ ok: boolean; latencyMs: number; message: string }> {
  const started = Date.now();
  const base = config.baseUrl.replace(/\/+$/, '');
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), config.timeoutMs ?? 6000);

  try {
    const res = await fetch(`${base}/chat/completions`, {
      method: 'POST',
      signal: ctrl.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(config.apiKey ? { Authorization: `Bearer ${config.apiKey}` } : {}),
      },
      body: JSON.stringify({
        model: config.model,
        messages: [{ role: 'user', content: 'hi' }],
        max_tokens: 4,
      }),
    });
    const latencyMs = Date.now() - started;
    if (res.ok) {
      return { ok: true, latencyMs, message: `连通成功 (${latencyMs}ms) · 模型 ${config.model} 就绪` };
    }
    if (res.status === 401 || res.status === 403) {
      return { ok: false, latencyMs, message: `鉴权失败 (HTTP ${res.status})：请检查 API Key 或余额` };
    }
    return { ok: false, latencyMs, message: `接口返回 HTTP ${res.status}，请核对 Base URL 与模型名` };
  } catch (err) {
    const latencyMs = Date.now() - started;
    const isAbort = err instanceof Error && err.name === 'AbortError';
    if (isAbort) {
      return { ok: false, latencyMs, message: '请求超时（已自动熔断，将继续使用内置离线引擎）' };
    }
    const localHint = base.includes('localhost')
      ? '（请确认本机已启动 Ollama 并设置 OLLAMA_ORIGINS=*）'
      : '（可能是跨域 CORS 限制或网络不可达，游戏将无缝使用内置离线引擎）';
    return { ok: false, latencyMs, message: `无法连接端点${localHint}` };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Generates a real-world copy-pasteable Ollama local deployment recipe based on user's real GPU VRAM.
 */
export function buildOllamaQuickStartCommand(vramGB: number): {
  modelTag: string;
  command: string;
  hardwareFit: string;
} {
  if (vramGB >= 24) {
    return {
      modelTag: 'deepseek-r1:14b',
      command: 'ollama run deepseek-r1:14b',
      hardwareFit: `${vramGB}GB 显存可流畅满速跑 14B INT4 深度思考模型（如 RTX 3090/4090 或 32GB Mac）`,
    };
  }
  if (vramGB >= 12) {
    return {
      modelTag: 'qwen2.5:7b',
      command: 'ollama run qwen2.5:7b',
      hardwareFit: `${vramGB}GB 显存最适合 7B/8B INT4 黄金甜点尺寸（如 RTX 3060/4070 或 16GB Mac）`,
    };
  }
  return {
    modelTag: 'qwen2.5:3b',
    command: 'ollama run qwen2.5:3b',
    hardwareFit: `${vramGB}GB 轻量显存/集显笔记本首选 3B 端侧模型，断网也能毫秒级响应`,
  };
}
