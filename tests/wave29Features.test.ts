import { describe, expect, it } from 'vitest';
import {
  AI_WORKLOAD_ENERGY_SPECS,
  calculateAiEnergyImpact,
} from '@/engine/ai/aiEnergySim';

describe('Wave 29 (v31.0): Real-World AI Energy & Electricity Truth Calculator', () => {
  it('models realistic order-of-magnitude Wh progression from text chat to 5s DiT video', () => {
    expect(AI_WORKLOAD_ENERGY_SPECS.length).toBe(4);
    const chat = calculateAiEnergyImpact('text_chat', 1);
    const cot = calculateAiEnergyImpact('reasoning_cot', 1);
    const img = calculateAiEnergyImpact('image_gen', 1);
    const vid = calculateAiEnergyImpact('video_5s', 1);

    expect(chat.totalWh).toBeLessThan(1);
    expect(cot.totalWh).toBeGreaterThan(chat.totalWh * 5);
    expect(img.totalWh).toBeGreaterThan(cot.totalWh);
    expect(vid.totalWh).toBeGreaterThan(img.totalWh * 8);
    expect(vid.phoneCharges).toBeGreaterThanOrEqual(3);
  });

  it('scales linearly and clamps count safely for home electricity bill & CO2 equivalences', () => {
    const batch100 = calculateAiEnergyImpact('text_chat', 100);
    expect(batch100.totalWh).toBeCloseTo(35, 1);
    expect(batch100.homeElectricityBillRmb).toBeGreaterThan(0);
    expect(batch100.homeElectricityBillRmb).toBeLessThan(0.05); // 100 AI chats cost only ~2 cents RMB of power!
    expect(batch100.waterBottles500ml).toBeCloseTo(0.5, 1);

    const clampedLow = calculateAiEnergyImpact('image_gen', -50);
    expect(clampedLow.count).toBe(1);
  });
});
