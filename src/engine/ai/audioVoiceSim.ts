/**
 * Wave 22 (Phase BY): Multimodal AI Speech / Audio Mel-Spectrogram Simulator
 * & Real-World Anti-Voice-Cloning Scam Defense Lab.
 * Pure deterministic acoustic modeling + 4 realistic scam verification drills.
 */

export type VoiceProfileId = 'human_natural' | 'clone_3sec' | 'realtime_omni' | 'scam_noisy';

export interface VoiceAcousticProfile {
  id: VoiceProfileId;
  name: string;
  badge: string;
  accent: string;
  sampleRateLabel: string;
  highFreqCutoffRatio: number; // 0..1 where energy drops off in mel bands
  breathFloor: number; // natural inhale/room-tone variance
  pitchJitter: number; // human micro-vibrato & prosody irregularity
  roboticFlatness: number; // 0..1 spectral smoothing / vocoder artifact
  plainSummary: string;
  technicalMechanism: string;
  clueTags: string[];
  /** Base frequencies (Hz) used for short illustrative Web Audio acoustic preview */
  demoPitchHz: number[];
}

export const VOICE_PROFILES: VoiceAcousticProfile[] = [
  {
    id: 'human_natural',
    name: '真实人类自然语音',
    badge: '自然原声',
    accent: '#34d399',
    sampleRateLabel: '48 kHz · 完整泛音',
    highFreqCutoffRatio: 0.96,
    breathFloor: 0.24,
    pitchJitter: 0.28,
    roboticFlatness: 0.05,
    plainSummary: '有轻微换气声、咬字停顿和自然起伏，高频唇齿音清晰饱满，不会像尺子画出来一样齐平。',
    technicalMechanism: '真实声带振动产生基频 F0 + 丰富共振峰（Formants）与 8kHz 以上气音摩擦噪声，帧间微抖动（Jitter/Shimmer）随机自然。',
    clueTags: ['自然换气与微停顿', '高频齿音饱满无断层', '情绪起伏与语境贴合'],
    demoPitchHz: [196, 224, 212, 248, 205],
  },
  {
    id: 'clone_3sec',
    name: '3 秒零样本 AI 克隆声音',
    badge: '高危仿冒',
    accent: '#fb7185',
    sampleRateLabel: '16–24 kHz · 高频截断',
    highFreqCutoffRatio: 0.58,
    breathFloor: 0.04,
    pitchJitter: 0.06,
    roboticFlatness: 0.78,
    plainSummary: '像极了熟人音色，但仔细听句尾发飘、几乎听不到自然吸气，遇到生僻词或急促插话会突然卡顿或变调。',
    technicalMechanism: '提取 3 秒参考音频的声纹向量（Speaker Embedding），再经声码器（Vocoder）重建波形；常在 6–8kHz 出现“一刀切”高频衰减与过度平滑纹理。',
    clueTags: ['高频频谱一刀切断层', '缺乏自然吸气底噪', '被打断时情绪反应迟钝'],
    demoPitchHz: [220, 220, 222, 220, 219],
  },
  {
    id: 'realtime_omni',
    name: '端到端全双工语音大模型',
    badge: 'GPT-4o / MiniMax 级',
    accent: '#22d3ee',
    sampleRateLabel: '24–44 kHz · 原生音频 Token',
    highFreqCutoffRatio: 0.86,
    breathFloor: 0.16,
    pitchJitter: 0.19,
    roboticFlatness: 0.22,
    plainSummary: '不再经过“语音转文字→LLM→文字转语音”三段拼接，而是直接用 Audio Token 端到端对话，能笑、会叹气、能随时被打断！',
    technicalMechanism: '利用神经音频编解码器（如 RVQ / SoundStream）将声音压缩为离散 Audio Tokens，与文本 Token 在同一 Transformer 内联合预测，延迟压到 300ms 级。',
    clueTags: ['原生 Audio Token 直出', '300ms 级低延迟可打断', '拟真笑声与情感韵律'],
    demoPitchHz: [204, 240, 232, 264, 220],
  },
  {
    id: 'scam_noisy',
    name: '电诈变声 + 刻意噪音掩盖',
    badge: '警惕诈骗',
    accent: '#f59e0b',
    sampleRateLabel: '8 kHz 电话窄带 + 伪造杂音',
    highFreqCutoffRatio: 0.38,
    breathFloor: 0.52,
    pitchJitter: 0.1,
    roboticFlatness: 0.65,
    plainSummary: '骗子故意在克隆声音里混入“医院嘈杂/车祸信号差”的电流底噪，掩盖 AI 机械音，并催促“快转钱别挂电话”。',
    technicalMechanism: '利用 8kHz 电话信道低通滤波 + 宽带白噪声掩蔽（Masking）来隐藏声码器伪影，同时利用高压紧迫情绪阻断人类理性核验。',
    clueTags: ['刻意制造信号差掩盖破绽', '8kHz 以上信息全被削平', '高压催促拒绝挂断回拨'],
    demoPitchHz: [185, 185, 190, 184, 185],
  },
];

export interface MelSpectrogramFrame {
  /** Time steps (columns) */
  cols: number;
  /** Mel frequency bins (rows, 0 = lowest freq, rows-1 = highest freq) */
  rows: number;
  /** Normalized energy 0..1, indexed as [col * rows + row] */
  energy: number[];
  /** Time-domain waveform amplitude -1..1 for top waveform strip */
  waveform: number[];
}

/**
 * Generates deterministic, scientifically plausible Mel-Spectrogram + Waveform matrices
 * so everyday learners visually grasp formants, high-frequency cutoffs, and noise masking.
 */
export function generateVoiceSpectrogram(
  profileId: VoiceProfileId,
  cols = 64,
  rows = 24,
  phaseOffset = 0
): MelSpectrogramFrame {
  const profile = VOICE_PROFILES.find((p) => p.id === profileId) ?? VOICE_PROFILES[0];
  const energy: number[] = new Array(cols * rows).fill(0);
  const waveform: number[] = new Array(cols).fill(0);

  for (let c = 0; c < cols; c++) {
    const t = (c / cols) * Math.PI * 4 + phaseOffset;
    // Speech syllable envelope (natural speech has micro-pauses; clone has flatter continuous blocks)
    const rawEnv = Math.sin(t * 1.15) * 0.5 + 0.5;
    const pauseMask =
      profile.id === 'human_natural'
        ? rawEnv > 0.22
          ? Math.pow(rawEnv, 0.75)
          : 0.08
        : profile.id === 'clone_3sec'
        ? Math.max(0.32, rawEnv * 0.85 + 0.15)
        : Math.max(0.2, rawEnv * 0.9 + 0.1);

    // Deterministic pseudo-random jitter
    const hash = Math.sin(c * 12.9898 + phaseOffset * 3.1) * 43758.5453;
    const rand = hash - Math.floor(hash);

    // Formant centers (F1, F2, F3) moving gently over syllables
    const jitter = (rand - 0.5) * profile.pitchJitter * 3.2;
    const f1 = 4.2 + Math.sin(t * 0.9) * 1.4 + jitter;
    const f2 = 10.5 + Math.cos(t * 1.3) * 2.4 + jitter * 0.8;
    const f3 = 16.5 + Math.sin(t * 0.6 + 1.1) * 1.8;

    let colAmp = 0;
    for (let r = 0; r < rows; r++) {
      const freqRatio = r / (rows - 1);
      let val = 0;

      // Fundamental + Formant peaks
      val += Math.exp(-Math.pow((r - f1) / 2.1, 2)) * 0.92;
      val += Math.exp(-Math.pow((r - f2) / 2.5, 2)) * 0.74;
      val += Math.exp(-Math.pow((r - f3) / 2.8, 2)) * 0.45;

      // Apply speech syllable envelope
      val *= pauseMask;

      // Breath / room tone or deliberate scam noise floor
      const noiseHash = Math.sin(c * 78.233 + r * 37.719 + phaseOffset) * 19283.17;
      const noiseRand = noiseHash - Math.floor(noiseHash);
      if (profile.id === 'scam_noisy') {
        val += noiseRand * profile.breathFloor * 0.75;
      } else {
        val += noiseRand * profile.breathFloor * (1 - freqRatio * 0.4) * 0.45;
      }

      // Vocoder smoothing reduces fine contrast
      if (profile.roboticFlatness > 0.5) {
        val = val * (1 - profile.roboticFlatness * 0.25) + 0.12 * pauseMask;
      }

      // High-frequency cutoff brickwall (classic signature of low-bitrate cloning / phone scams!)
      if (freqRatio > profile.highFreqCutoffRatio) {
        const drop = Math.max(0, 1 - (freqRatio - profile.highFreqCutoffRatio) * 8.5);
        val *= drop;
      }

      const clamped = Math.max(0, Math.min(1, Number(val.toFixed(3))));
      energy[c * rows + r] = clamped;
      colAmp += clamped;
    }

    const signedWave =
      Math.sin(c * 1.9 + phaseOffset * 4) *
      Math.min(1, (colAmp / rows) * 2.1) *
      (profile.id === 'clone_3sec' ? 0.82 : 1);
    waveform[c] = Number(Math.max(-1, Math.min(1, signedWave)).toFixed(3));
  }

  return { cols, rows, energy, waveform };
}

export interface VoiceScamDrill {
  id: string;
  scenario: string;
  suspiciousClue: string;
  options: string[];
  correctIdx: number;
  explanation: string;
}

export const VOICE_SCAM_DRILLS: VoiceScamDrill[] = [
  {
    id: 'scam_parent_voice',
    scenario: '晚上 10 点，妈妈接到一个陌生号码来电，声音和你的音色一模一样，带着哭腔说：“妈我手机掉水里了，刚撞到人急需赔 3 万块，快转到这个卡号！”',
    suspiciousClue: '背景有刻意嘈杂的电流声，且反复催促“别挂电话，马上转”。',
    options: [
      '声音一模一样肯定不会错，赶紧先转一半救急',
      '立刻挂断，用手机里原本存的子女号码回拨，并核对提前约定的家庭暗语',
      '在电话里问对方“你是不是骗子”，听对方语气判断',
    ],
    correctIdx: 1,
    explanation: '3 秒钟公开短视频或外卖/快递通话就能克隆出 95% 相似的声纹！唯一铁律：挂断陌生来电，通过原通讯录号码/视频回拨，并用家庭私密暗语核验。',
  },
  {
    id: 'scam_boss_video',
    scenario: '财务小王接到“公司老板”的微信视频通话，画面里确实是老板的脸和声音，但画面略显模糊、嘴型稍微慢半拍，要求立刻向合作方账户打款 20 万。',
    suspiciousClue: '画面轻微卡顿，对方全程正脸不动且只讲了 8 秒就说信号不好挂断。',
    options: [
      '要求对方侧过头、用手掌在脸前快速挥动，并走公司线下/二次审批流程',
      '既然都看到真人视频了，说明不可能是 AI，可以放心打款',
      '截屏发给老板确认是不是本人头像',
    ],
    correctIdx: 0,
    explanation: '实时 AI 换脸（Deepfake）在侧脸大角度遮挡或手掌快速划过面部时极易出现边缘撕裂或五官漂移；更重要的是任何资金转账必须执行线下/多渠道二次复核！',
  },
  {
    id: 'scam_audio_pipeline',
    scenario: '为什么老式智能音箱打断它时总是“慢两秒才停”，而最新一代全双工语音大模型（如 GPT-4o / 豆包实时语音）能像真人一样随时插话？',
    suspiciousClue: '对比传统级联流水线与原生多模态 Audio Token 架构。',
    options: [
      '因为新音箱的喇叭功率更大、网线更粗',
      '传统方案要串行跑“语音转字(ASR)→大模型→字转语音(TTS)”三段延迟叠加；全双工模型直接原生读写 Audio Token 一步到位',
      '因为全双工模型背后其实都是真人客服在实时配音',
    ],
    correctIdx: 1,
    explanation: '这就是端到端多模态（Native Multimodal）的威力：省掉中间转文字的损耗和等待，模型既能“听出你的叹气和笑声”，也能在 300 毫秒内自然接话或被你打断。',
  },
  {
    id: 'scam_voiceprint_hygiene',
    scenario: '平时在社交平台发 Vlog、接陌生推销电话时，以下哪种习惯最能保护自己和家人的声纹不被恶意克隆？',
    suspiciousClue: '零样本声音克隆只需要 3~5 秒清晰无杂音的个人原声。',
    options: [
      '只要不报身份证号，发 10 分钟清晰独白视频给所有人看也没关系',
      '接陌生骚扰电话不要急着“喂、是、好的”连说好几句；给长辈提前约定 1 个只有家人知道的核验暗语',
      '以后彻底不发语音消息、不用手机打电话',
    ],
    correctIdx: 1,
    explanation: '我们不必因噎废食，但要有声纹安全意识：少对陌生来电输出长段清晰原声，最重要的是给爸妈设定一条简单好记的“家庭防骗暗语”（例如“咱们家第一只小狗叫什么”）。',
  },
];
