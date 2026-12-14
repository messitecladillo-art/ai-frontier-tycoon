export interface BpePairStat {
  left: string;
  right: string;
  merged: string;
  count: number;
}

export interface BpeMergeRule {
  step: number;
  left: string;
  right: string;
  merged: string;
  countAtMerge: number;
}

export interface BpeTrainerState {
  originalText: string;
  totalChars: number;
  sequences: string[][];
  merges: BpeMergeRule[];
  vocab: string[];
  totalTokens: number;
  charsPerToken: number;
  costSavingPct: number;
}

export const DEFAULT_BPE_CORPUS = [
  '人工智能大模型在企业客服与知识库检索场景中需要高质量数据与精准推理。',
  '企业客服系统通过大模型推理实现智能问答，降低人工成本并提升客户满意度。',
  '大模型推理成本取决于词表压缩率与上下文长度，词表越高效，企业算力成本越低。',
  '人工智能算力集群支持私有化部署，保护企业数据安全，避免企业机密外泄。',
  'strawberry has three r letters, but bad tokenizers split strawberry into weird chunks.',
  '智能体调用企业知识库与报价计算器，自动完成企业客服订单与人工复核流程。',
].join('\n');

/**
 * Splits text into pre-tokenized segments (whitespace kept attached or separate cleanly)
 * so encode/decode is 100% lossless round-trip exact.
 */
function preTokenizeToUnits(text: string): string[][] {
  // Split into chunks without losing any character (keeps spaces/newlines intact)
  const chunks = text.match(/[^\s]+|\s+/g) ?? [];
  return chunks.map((chunk) => Array.from(chunk));
}

function collectVocab(sequences: string[][]): string[] {
  const set = new Set<string>();
  for (const seq of sequences) {
    for (const tok of seq) set.add(tok);
  }
  return Array.from(set);
}

function countTotalTokens(sequences: string[][]): number {
  let n = 0;
  for (const seq of sequences) n += seq.length;
  return n;
}

export function createBpeTrainer(corpusText: string = DEFAULT_BPE_CORPUS): BpeTrainerState {
  const sequences = preTokenizeToUnits(corpusText);
  const totalChars = Array.from(corpusText).length;
  const totalTokens = countTotalTokens(sequences);
  return {
    originalText: corpusText,
    totalChars,
    sequences,
    merges: [],
    vocab: collectVocab(sequences),
    totalTokens,
    charsPerToken: totalTokens > 0 ? Number((totalChars / totalTokens).toFixed(3)) : 1,
    costSavingPct: 0,
  };
}

/**
 * Computes frequency of adjacent token pairs across all pre-tokenized chunks.
 */
export function getTopBpePairs(state: BpeTrainerState, limit = 8): BpePairStat[] {
  const counts = new Map<string, BpePairStat>();
  for (const seq of state.sequences) {
    for (let i = 0; i < seq.length - 1; i++) {
      const left = seq[i];
      const right = seq[i + 1];
      // Skip merging whitespace with non-whitespace to keep visual clarity crisp
      if (/\s/.test(left) !== /\s/.test(right)) continue;
      const key = `${left}\u0000${right}`;
      const existing = counts.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        counts.set(key, { left, right, merged: left + right, count: 1 });
      }
    }
  }

  return Array.from(counts.values())
    .filter((p) => p.count >= 2)
    .sort((a, b) => b.count - a.count || a.merged.localeCompare(b.merged))
    .slice(0, limit);
}

/**
 * Applies a single BPE merge pair across all sequences (pure immutable transition).
 */
export function applyBpeMerge(
  state: BpeTrainerState,
  left: string,
  right: string
): BpeTrainerState {
  const merged = left + right;
  let mergedOccurrences = 0;

  const nextSequences = state.sequences.map((seq) => {
    const out: string[] = [];
    let i = 0;
    while (i < seq.length) {
      if (i < seq.length - 1 && seq[i] === left && seq[i + 1] === right) {
        out.push(merged);
        mergedOccurrences += 1;
        i += 2;
      } else {
        out.push(seq[i]);
        i += 1;
      }
    }
    return out;
  });

  if (mergedOccurrences === 0) return state;

  const nextRule: BpeMergeRule = {
    step: state.merges.length + 1,
    left,
    right,
    merged,
    countAtMerge: mergedOccurrences,
  };

  const totalTokens = countTotalTokens(nextSequences);
  const charsPerToken = totalTokens > 0 ? Number((state.totalChars / totalTokens).toFixed(3)) : 1;
  const costSavingPct =
    state.totalChars > 0
      ? Number((((state.totalChars - totalTokens) / state.totalChars) * 100).toFixed(1))
      : 0;

  return {
    ...state,
    sequences: nextSequences,
    merges: [...state.merges, nextRule],
    vocab: collectVocab(nextSequences),
    totalTokens,
    charsPerToken,
    costSavingPct,
  };
}

/**
 * Runs up to N greedy highest-frequency BPE merge steps automatically.
 */
export function runBpeSteps(state: BpeTrainerState, steps: number): BpeTrainerState {
  let curr = state;
  for (let i = 0; i < steps; i++) {
    const top = getTopBpePairs(curr, 1);
    if (top.length === 0) break;
    curr = applyBpeMerge(curr, top[0].left, top[0].right);
  }
  return curr;
}

/**
 * Encodes arbitrary input text using learned BPE merge rules in exact training order.
 */
export function encodeWithBpe(text: string, merges: BpeMergeRule[]): string[] {
  const chunks = preTokenizeToUnits(text);
  const encodedChunks = chunks.map((chunk) => {
    let seq = chunk;
    for (const rule of merges) {
      if (seq.length < 2) break;
      const next: string[] = [];
      let i = 0;
      while (i < seq.length) {
        if (i < seq.length - 1 && seq[i] === rule.left && seq[i + 1] === rule.right) {
          next.push(rule.merged);
          i += 2;
        } else {
          next.push(seq[i]);
          i += 1;
        }
      }
      seq = next;
    }
    return seq;
  });

  return encodedChunks.flat();
}

/**
 * Decodes BPE token sequence back to exact original text.
 */
export function decodeWithBpe(tokens: string[]): string {
  return tokens.join('');
}
