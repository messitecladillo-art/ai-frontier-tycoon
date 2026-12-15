/**
 * Wave 24 (Phase CG): 10th Modern AI Pillar — DiT Video Generation & Physical World Model Simulator.
 * Demonstrates 3D Spacetime Patches, temporal attention drift (morphing fingers / floating liquid / melting text),
 * and real-world 5-second AI fake video detection drills.
 */

export type VideoSceneId = 'water_pour' | 'hand_coffee' | 'street_neon';

export interface VideoSceneSpec {
  id: VideoSceneId;
  title: string;
  badge: string;
  accent: string;
  plainPrinciple: string;
  glitchExplanation: string;
  realModelRefs: string;
}

export const VIDEO_SCENE_SPECS: VideoSceneSpec[] = [
  {
    id: 'water_pour',
    title: '玻璃杯倒水（流体与重力物理）',
    badge: '物理常识考验',
    accent: '#38bdf8',
    plainPrinciple: '真实世界的水柱必须连贯下落、液面随水量匀速升高；早期视频模型只记住了“像素长得像水”，没学透牛顿重力！',
    glitchExplanation: '时间一致性低时，水柱会凭空断裂漂浮、杯子还没接水液面就忽高忽低，这是判断 AI 假新闻视频的最强破绽。',
    realModelRefs: 'Sora / 可灵 Kling / 通义万相 Wan / Seedance / Veo',
  },
  {
    id: 'hand_coffee',
    title: '手端热咖啡（手指与遮挡穿模）',
    badge: '高频翻车重灾区',
    accent: '#fb923c',
    plainPrinciple: '人类手指关节细小且常互相遮挡。当杯子挡住手指再移开时，缺乏 3D 空间记忆的模型会“忘了刚才有几根手指”。',
    glitchExplanation: '帧间注意力失忆时，5 根手指会在 1 秒内融合成 4 根或冒出第 6 根，甚至手指直接穿过陶瓷杯壁！',
    realModelRefs: '3D VAE + DiT (Diffusion Transformer) 联合时空注意力',
  },
  {
    id: 'street_neon',
    title: '夜市霓虹招牌（文字稳定与光影）',
    badge: '招牌乱码鉴伪',
    accent: '#c084fc',
    plainPrinciple: '镜头平移时，真实招牌上的汉字笔画和倒影位置必须刚性锁定；AI 模型却按帧重新“画纹理”，容易把汉字画成外星符号。',
    glitchExplanation: '看一眼背景招牌文字是否像水母一样扭动变形，往往 3 秒就能拆穿 AI 伪造的“突发街拍/带货实拍”！',
    realModelRefs: 'World Models (Genie / Sora / 海螺 MiniMax 视频)',
  },
];

export interface VideoFrameMetrics {
  frameIndex: number; // 0..7
  temporalConsistency: number; // 0.15..1.0
  physicsScore: number; // 0..100
  artifactRiskPct: number; // 0..100
  morphOffset: number; // pixel/structural drift magnitude
  fingerCount: number; // 5 when locked, 4 or 6 when drifting
  waterLevelRatio: number; // 0..1
  spacetimePatchesCount: number;
}

export function computeVideoFrameMetrics(
  sceneId: VideoSceneId,
  frameIndex: number,
  temporalConsistency: number
): VideoFrameMetrics {
  const c = Math.max(0.15, Math.min(1, temporalConsistency));
  const f = ((Math.floor(frameIndex) % 8) + 8) % 8;
  const instability = 1 - c;

  // Deterministic sinusoidal drift proportional to instability
  const wave = Math.sin(f * 1.45 + (sceneId === 'water_pour' ? 0.3 : sceneId === 'hand_coffee' ? 1.7 : 2.9));
  const morphOffset = Number((wave * instability * 14).toFixed(2));

  const fingerCount =
    c >= 0.72 ? 5 : wave > 0.35 ? 6 : wave < -0.45 ? 4 : 5;

  const naturalLevel = 0.18 + (f / 7) * 0.68;
  const waterLevelRatio = Number(
    Math.max(0.1, Math.min(0.95, naturalLevel + wave * instability * 0.24)).toFixed(3)
  );

  const physicsScore = Math.round(Math.max(18, Math.min(99, 28 + c * 70 - Math.abs(wave) * instability * 12)));
  const artifactRiskPct = Math.round(Math.max(2, Math.min(96, 100 - physicsScore)));
  // Example 8 frames * (16x9 spatial patches) = 1152 spacetime patches compressed by 3D VAE
  const spacetimePatchesCount = Math.round(8 * 16 * 9 * (0.55 + c * 0.45));

  return {
    frameIndex: f,
    temporalConsistency: Number(c.toFixed(2)),
    physicsScore,
    artifactRiskPct,
    morphOffset,
    fingerCount,
    waterLevelRatio,
    spacetimePatchesCount,
  };
}

export interface VideoFakeDrill {
  id: string;
  headline: string;
  clue: string;
  options: string[];
  correctIdx: number;
  explanation: string;
}

export const VIDEO_FAKE_DRILLS: VideoFakeDrill[] = [
  {
    id: 'vid_disaster_hoax',
    headline: '短视频刷到“某地突降巨型冰雹砸穿高架桥”震撼现场，画质极高清、镜头稳如电影，但背景路牌文字像扭曲的涂鸦。',
    clue: '仔细看画面角落的交通指示牌和行人的腿部交错处。',
    options: [
      '画质这么高清肯定是路人用旗舰手机拍的，赶紧转发家族群提醒',
      '高度疑似 AI 视频合成谣言！背景汉字扭曲变形、行人穿过栏杆穿模是典型破绽，转发前先查权威通报',
      '只要有现场惊呼配音，就一定是真实视频',
    ],
    correctIdx: 1,
    explanation: '如今 AI 视频 + AI 配音只需 30 秒就能批量造出电影级假灾难画面！辨别铁律：盯背景文字、看物体遮挡是否穿模、核查本地官方权威发布。',
  },
  {
    id: 'vid_ecommerce_scam',
    headline: '直播间/带货短视频里，“某著名医学院士”正对着镜头侃侃而谈推荐 399 元特效保健品，但嘴角边缘微微发糊且全程从不转头喝水。',
    clue: '观察人物口型边缘光影与头部动作幅度。',
    options: [
      '这是典型的 AI 数字人/口型驱动（Lip-Sync）盗用名人肖像带货，果断举报不下单',
      '大专家都亲自录视频推荐了，买两盒给爸妈试试',
      '可能是灯光没打好，问客服就能确认真假',
    ],
    correctIdx: 0,
    explanation: '用一段公开采访视频 + AI 口型同步模型即可伪造“名人带货”。记住：真正院士与三甲专家绝不会在短视频里售卖无批号特效神药！',
  },
  {
    id: 'vid_dit_principle',
    headline: '为什么 Sora / 可灵 / 通义万相等新一代视频模型都采用「DiT（Diffusion Transformer）+ 时空 Patch」架构？',
    clue: '对比“把图片一张张单独画完再拼成视频”与“把时空一起切成方块理解”。',
    options: [
      '只是换了个更洋气的英文名字，本质还是逐帧画完硬拼',
      '把视频的时间轴和长宽画面一起压缩成 3D 时空方块（Spacetime Patches），让 Transformer 在全局时间与空间里统一保持人物和物理连续性',
      '因为这样可以把视频文件压缩到 1KB 大小',
    ],
    correctIdx: 1,
    explanation: '当模型能通过全局自注意力同时“看到”第 1 帧和第 8 帧的杯子与水流，它就不再健忘，并逐步涌现出对碰撞、光影与遮挡的“物理世界模型”直觉！',
  },
];
