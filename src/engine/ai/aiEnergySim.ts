/**
 * Wave 29 (Phase DA): Real-World AI Energy, Electricity Bill & Everyday Analogy Calculator.
 * Demystifies "How much power does 1 AI chat / image / video actually consume?" using
 * published order-of-magnitude data-center Wh/query benchmarks & everyday home analogies.
 */

export type AiWorkloadKind = 'text_chat' | 'reasoning_cot' | 'image_gen' | 'video_5s';

export interface AiWorkloadEnergySpec {
  id: AiWorkloadKind;
  name: string;
  badge: string;
  whPerRequest: number; // Watt-hours per single request (incl. datacenter PUE ~1.15)
  waterMlPerRequest: number; // Approx cooling water evaporation in mL
  plainNote: string;
}

export const AI_WORKLOAD_ENERGY_SPECS: AiWorkloadEnergySpec[] = [
  {
    id: 'text_chat',
    name: '普通对话 / 写周报 (MoE/7B~70B)',
    badge: '~0.35 Wh/次',
    whPerRequest: 0.35,
    waterMlPerRequest: 2.5,
    plainNote: '现代 MoE 稀疏架构 + 量化推理非常省电：问一次普通对话的耗电量，差不多等于打开一台 LED 台灯亮 2 分钟！',
  },
  {
    id: 'reasoning_cot',
    name: '慢思考深度推理 (R1 / o3 长思维链)',
    badge: '~3.2 Wh/次',
    whPerRequest: 3.2,
    waterMlPerRequest: 18,
    plainNote: '慢思考会在后台多生成数千个草稿 Token，能耗约是普通聊天的 9 倍，但仍仅相当于给手机充约 20% 的电。',
  },
  {
    id: 'image_gen',
    name: 'AI 生成一张高清图 (Diffusion 50步)',
    badge: '~4.5 Wh/张',
    whPerRequest: 4.5,
    waterMlPerRequest: 24,
    plainNote: '每生成 1 张高清图需要跑几十步去噪网络，耗电大约等于给智能手机充 30% 的电量。',
  },
  {
    id: 'video_5s',
    name: 'AI 生成 5 秒高清视频 (DiT 3D时空)',
    badge: '~48 Wh/条',
    whPerRequest: 48,
    waterMlPerRequest: 220,
    plainNote: '视频生成需要跨数十帧做 3D 时空注意力去噪，算力暴增！生成 1 条 5 秒视频约等于烧开 1.2 杯热水或给手机充满 3 次电。',
  },
];

export interface AiEnergyEquivalence {
  workload: AiWorkloadEnergySpec;
  count: number;
  totalWh: number;
  totalKwh: number;
  homeElectricityBillRmb: number; // at ¥0.60 / kWh residential tariff
  co2Grams: number; // China grid average ~530 g CO2 / kWh
  phoneCharges: number; // 15 Wh per full charge
  cupsWaterBoiled: number; // 40 Wh per 300mL cup boiled
  acMinutes: number; // 1000 W air conditioner
  waterBottles500ml: number;
}

export function calculateAiEnergyImpact(
  workloadId: AiWorkloadKind,
  count: number
): AiEnergyEquivalence {
  const workload =
    AI_WORKLOAD_ENERGY_SPECS.find((w) => w.id === workloadId) ?? AI_WORKLOAD_ENERGY_SPECS[0];
  const n = Math.max(1, Math.min(100_000, Math.round(count)));
  const totalWh = Number((workload.whPerRequest * n).toFixed(2));
  const totalKwh = Number((totalWh / 1000).toFixed(4));
  const homeElectricityBillRmb = Number((totalKwh * 0.6).toFixed(3));
  const co2Grams = Number((totalKwh * 530).toFixed(1));
  const phoneCharges = Number((totalWh / 15).toFixed(2));
  const cupsWaterBoiled = Number((totalWh / 40).toFixed(2));
  const acMinutes = Number(((totalWh / 1000) * 60).toFixed(1));
  const waterBottles500ml = Number(((workload.waterMlPerRequest * n) / 500).toFixed(2));

  return {
    workload,
    count: n,
    totalWh,
    totalKwh,
    homeElectricityBillRmb,
    co2Grams,
    phoneCharges,
    cupsWaterBoiled,
    acMinutes,
    waterBottles500ml,
  };
}
