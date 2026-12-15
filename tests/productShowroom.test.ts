import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { CompanyId } from '@/engine/game/types';
import { COMPANY_SCENES } from '@/engine/game/worldData';
import {
  COMPANY_PRODUCT_SHOWROOMS,
  type ShowroomDemoKind,
} from '@/engine/world/companyProductShowroom';

describe('14-Giant HQ Flagship Product Showrooms & V56 Combat Art Parity', () => {
  const allCompanyIds = Object.keys(COMPANY_SCENES) as CompanyId[];

  it('provides 100% detailed product showrooms for all 14 AI giant venues', () => {
    expect(allCompanyIds).toHaveLength(14);
    const seenDemos = new Set<ShowroomDemoKind>();

    for (const cid of allCompanyIds) {
      const showroom = COMPANY_PRODUCT_SHOWROOMS[cid];
      expect(showroom, `Missing showroom for ${cid}`).toBeDefined();
      expect(showroom.companyId).toBe(cid);
      expect(showroom.showroomTitle.length).toBeGreaterThan(2);
      expect(showroom.positioning.length).toBeGreaterThan(6);
      expect(showroom.businessModelTag.length).toBeGreaterThan(2);
      expect(showroom.demoTitle.length).toBeGreaterThan(4);
      expect(showroom.demoSubtitle.length).toBeGreaterThan(8);

      // Each venue gets its own bespoke domain-matched interactive demo
      expect(seenDemos.has(showroom.demoKind)).toBe(false);
      seenDemos.add(showroom.demoKind);

      // Every giant showcases >= 3 real flagship products with full specs & watchOut
      expect(showroom.products.length).toBeGreaterThanOrEqual(3);
      for (const prod of showroom.products) {
        expect(prod.id.length).toBeGreaterThan(2);
        expect(prod.name.length).toBeGreaterThan(2);
        expect(prod.tagline.length).toBeGreaterThan(4);
        expect(prod.plainIntro.length).toBeGreaterThan(18);
        expect(prod.specs.length).toBeGreaterThanOrEqual(3);
        expect(prod.useCases.length).toBeGreaterThanOrEqual(2);
        expect(prod.watchOut.length).toBeGreaterThan(10);
      }
    }

    expect(seenDemos.size).toBe(14);
  });

  it('ships all 10 unique 32-bit combat arena backgrounds and boss/mob sprites in PNG + WebP', () => {
    const combatDir = path.resolve(process.cwd(), 'public', 'combat');
    const stems = [
      'dungeon_bg_mine',
      'dungeon_bg_library',
      'dungeon_bg_abyss',
      'boss_oom_behemoth',
      'boss_hallucination_lord',
      'boss_paperclip_god',
      'boss_singularity_mecha',
      'mob_miner_mech',
      'mob_hallucination_mage',
      'mob_neutral_drone',
    ];
    for (const stem of stems) {
      for (const ext of ['png', 'webp']) {
        const filePath = path.join(combatDir, `${stem}.${ext}`);
        expect(fs.existsSync(filePath), `Missing combat asset ${stem}.${ext}`).toBe(true);
        expect(fs.statSync(filePath).size).toBeGreaterThan(1024);
      }
    }
  });
});
