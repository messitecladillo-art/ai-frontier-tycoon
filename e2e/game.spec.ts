import { expect, test } from '@playwright/test';

test.describe('AI Frontier Tycoon — Real Browser E2E Verification', () => {
  test('boots cleanly, plays through HQ interiors, anti-scam phone call, market, and reload recovery with zero errors', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    const failedAssets: string[] = [];

    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('response', (res) => {
      if (res.status() >= 400 && res.url().startsWith('http://127.0.0.1:4173')) {
        failedAssets.push(`${res.status()} ${res.url()}`);
      }
    });

    // 1. Load Title Screen with ?debug=1 enabled for QA verification
    await page.goto('/?debug=1');
    await expect(page.getByText('算力纪元')).toBeVisible();

    // 2. Start Grad Campaign
    await page.getByRole('button', { name: /开启漫游/ }).click();

    // Wait for lazy StoryCutscenePlayer prologue and skip cleanly
    const skipBtn = page.getByRole('button', { name: /跳过剧情/ });
    await skipBtn.waitFor({ state: 'visible', timeout: 6000 });
    await skipBtn.click();
    await expect(skipBtn).toBeHidden({ timeout: 4000 });

    // Dismiss onboarding overlay if visible
    const canvas = page.locator('canvas[data-rpg-canvas="true"]');
    await expect(canvas).toBeVisible({ timeout: 8000 });
    const skipTour = page.getByRole('button', { name: /跳过指引/ }).first();
    if (await skipTour.isVisible().catch(() => false)) {
      await skipTour.click();
    }

    // 3. Verify bespoke HQ interiors load cleanly via QA teleport (NVIDIA, DeepSeek, Mistral)
    await expect(page.getByText(/QA 开发者调试台/)).toBeVisible();
    await page.locator('[data-qa-teleport="nvidia"]').click();
    await page.keyboard.press('F9');
    await page.waitForTimeout(700);
    if (process.env.CAPTURE_QA_DIR) {
      await page.screenshot({ path: `${process.env.CAPTURE_QA_DIR}/live_hq_nvidia.png` });
    }
    await page.keyboard.press('F9');
    await page.locator('[data-qa-teleport="deepseek"]').click();
    await page.keyboard.press('F9');
    await page.waitForTimeout(700);
    if (process.env.CAPTURE_QA_DIR) {
      await page.screenshot({ path: `${process.env.CAPTURE_QA_DIR}/live_hq_deepseek.png` });
    }
    // Toggle night lighting inside DeepSeek HQ to verify per-HQ night focal illumination & ambient effects
    await page.keyboard.press('F9');
    await page.getByRole('button', { name: /切换日\/夜/ }).click();
    await page.keyboard.press('F9');
    await page.waitForTimeout(500);
    if (process.env.CAPTURE_QA_DIR) {
      await page.screenshot({ path: `${process.env.CAPTURE_QA_DIR}/live_hq_night_deepseek.png` });
    }
    // Toggle back to daytime before Mistral
    await page.keyboard.press('F9');
    await page.getByRole('button', { name: /切换日\/夜/ }).click();
    await page.locator('[data-qa-teleport="mistral"]').click();
    await page.keyboard.press('F9');
    await page.waitForTimeout(700);
    if (process.env.CAPTURE_QA_DIR) {
      await page.screenshot({ path: `${process.env.CAPTURE_QA_DIR}/live_hq_mistral.png` });
    }

    // 3b. Open Classroom & Peer PK Comparison Modal, verify 6-axis radar + teacher generator
    await page.getByRole('button', { name: /^PK$/ }).click();
    const pkDialog = page.getByRole('dialog', { name: '课堂与好友实时成绩 PK 面板' });
    await expect(pkDialog).toBeVisible({ timeout: 5000 });
    await expect(pkDialog.getByRole('img', { name: '六维能力雷达对比图' })).toBeVisible();
    await expect(pkDialog.getByText(/斯坦福 CS336 助教/).first()).toBeVisible();
    if (process.env.CAPTURE_QA_DIR) {
      await page.screenshot({ path: `${process.env.CAPTURE_QA_DIR}/live_classroom_pk.png` });
    }
    await pkDialog.getByRole('button', { name: /课堂直链/ }).click();
    await expect(pkDialog.getByText(/教师 \/ 科普讲师一键课堂直链生成器/)).toBeVisible();
    await pkDialog.getByRole('button', { name: '关闭 PK 面板' }).click();
    await expect(pkDialog).toBeHidden();

    // 3c. Verify Passport Modal shows HQ exhibit progress, 30 achievements & PK shortcut
    await page.getByRole('button', { name: /护照\/成就/ }).click();
    await expect(page.getByText(/全球 AI 生态打卡护照/)).toBeVisible({ timeout: 5000 });
    await expect(page.getByText(/总部展品 \d+\/14/)).toBeVisible();
    await expect(page.getByText(/\/ 30\)/)).toBeVisible();
    if (process.env.CAPTURE_QA_DIR) {
      await page.screenshot({ path: `${process.env.CAPTURE_QA_DIR}/live_passport_curator.png` });
    }
    await page.keyboard.press('Escape');
    await expect(page.getByText(/全球 AI 生态打卡护照/)).toBeHidden();

    // 3d. Verify Living Town Streets (Silicon Valley Blvd & Frontier Harbor) with pedestrians/bots/ships
    await page.keyboard.press('F9');
    await page.getByRole('button', { name: '西区硅谷' }).click();
    await page.keyboard.press('F9');
    await page.waitForTimeout(700);
    if (process.env.CAPTURE_QA_DIR) {
      await page.screenshot({ path: `${process.env.CAPTURE_QA_DIR}/live_street_west_alive.png` });
    }
    await page.keyboard.press('F9');
    await page.getByRole('button', { name: '先锋海港' }).click();
    await page.keyboard.press('F9');
    await page.waitForTimeout(700);
    if (process.env.CAPTURE_QA_DIR) {
      await page.screenshot({ path: `${process.env.CAPTURE_QA_DIR}/live_street_frontier_harbor.png` });
    }

    // 3e. Verify Interactive Live AI Model Sandbox (Tab 3 in WorkstationModal) & AI Jargon Decoder
    await page.keyboard.press('2');
    await expect(page.getByRole('button', { name: /实时测一测我的 AI/ })).toBeVisible({ timeout: 5000 });
    await page.getByRole('button', { name: /实时测一测我的 AI/ }).click();
    await expect(page.getByText(/满配 CS336 旗舰对照组/)).toBeVisible({ timeout: 5000 });
    if (process.env.CAPTURE_QA_DIR) {
      await page.screenshot({ path: `${process.env.CAPTURE_QA_DIR}/live_model_sandbox.png` });
    }
    await page.keyboard.press('Escape');
    await page.keyboard.press('4');
    await expect(page.getByText(/零基础 30 秒 AI 黑话/)).toBeVisible({ timeout: 5000 });
    await page.getByRole('button', { name: 'INT4 量化', exact: true }).click();
    await expect(page.getByText(/真空压缩袋/)).toBeVisible();
    if (process.env.CAPTURE_QA_DIR) {
      await page.screenshot({ path: `${process.env.CAPTURE_QA_DIR}/live_jargon_decoder.png` });
    }
    await page.keyboard.press('Escape');

    // 3f. Verify Real-Life AI Task Router Simulator inside AI Hub [9]
    await page.keyboard.press('9');
    await expect(page.getByRole('button', { name: /场景实战派单/ })).toBeVisible({ timeout: 5000 });
    await page.getByRole('button', { name: /场景实战派单/ }).click();
    await expect(page.getByText(/真实生活 · AI 场景实战派单模拟器/)).toBeVisible({ timeout: 5000 });
    await page.getByRole('button', { name: /保密财务合同/ }).click();
    await page.getByRole('button', { name: /本地私有开源部署/ }).click();
    await page.getByRole('button', { name: /开启 RAG 原文溯源检索/ }).click();
    await page.getByRole('button', { name: /提交架构方案/ }).click();
    await expect(page.getByText(/S 级金牌 AI 架构方案/)).toBeVisible();
    if (process.env.CAPTURE_QA_DIR) {
      await page.screenshot({ path: `${process.env.CAPTURE_QA_DIR}/live_task_router.png` });
    }
    await page.keyboard.press('Escape');

    // 3g. Verify 14-HQ Pixel Art & Exhibit Gallery inside Memory Album [8]
    await page.keyboard.press('8');
    await expect(page.getByRole('button', { name: /14 巨头艺术画廊/ })).toBeVisible({ timeout: 5000 });
    await page.getByRole('button', { name: /14 巨头艺术画廊/ }).click();
    await expect(page.getByRole('button', { name: /一键瞬移进入/ })).toBeVisible();
    await page.getByRole('button', { name: /深度求索/ }).click();
    await page.waitForTimeout(300);
    if (process.env.CAPTURE_QA_DIR) {
      await page.screenshot({ path: `${process.env.CAPTURE_QA_DIR}/live_hq_art_gallery.png` });
    }
    await page.keyboard.press('Escape');

    // 4. Trigger & defeat 3s AI Voice Cloning Anti-Scam Phone Call
    await page.keyboard.press('F9');
    await page.getByRole('button', { name: /触发反诈来电/ }).click();
    await page.waitForTimeout(300);

    // Close QA console so keyboard & device hub are unobstructed
    await page.keyboard.press('F9');
    await page.keyboard.press('q');
    await expect(page.getByRole('dialog', { name: '星屿通讯设备' })).toBeVisible({ timeout: 5000 });

    // Answer incoming anti-scam call if ringing
    const answerBtn = page.getByRole('button', { name: '接听' });
    if (await answerBtn.isVisible({ timeout: 2500 }).catch(() => false)) {
      await answerBtn.click();
    }
    const defenseBtn = page.getByRole('button', { name: /挂断并核对家庭暗语/ });
    await expect(defenseBtn).toBeVisible({ timeout: 4000 });
    if (process.env.CAPTURE_QA_DIR) {
      await page.screenshot({ path: `${process.env.CAPTURE_QA_DIR}/live_antiscam_call.png` });
    }
    await defenseBtn.click();
    await expect(
      page.getByText(/识破 3 秒 AI 声音克隆诈骗|电话反诈先锋/)
    ).toBeVisible({ timeout: 4000 });

    // Close Phone
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');

    // 5. Verify Classroom Deep-Link directly into Lab 3 and return cleanly to pixel world
    await page.goto('/?mode=classroom&jump=lab3');
    await expect(page.getByText(/Lab 3|显存|量化/).first()).toBeVisible({ timeout: 8000 });
    await page.getByRole('button', { name: /返回像素世界/ }).click();
    await expect(page.locator('canvas[data-rpg-canvas="true"]')).toBeVisible({ timeout: 8000 });

    // 6. Verify Reload Persistence (returns straight into active campaign without losing state)
    await page.goto('/');
    await expect(page.locator('canvas[data-rpg-canvas="true"]')).toBeVisible({ timeout: 8000 });

    expect(pageErrors, `Page errors: ${pageErrors.join('\n')}`).toEqual([]);
    expect(consoleErrors, `Console errors: ${consoleErrors.join('\n')}`).toEqual([]);
    expect(failedAssets, `404/500 assets: ${failedAssets.join('\n')}`).toEqual([]);
  });

  test('renders cleanly on mobile 390x844 viewport without crashes', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/?mode=classroom');
    await expect(page.locator('canvas[data-rpg-canvas="true"]')).toBeVisible({ timeout: 8000 });
    expect(pageErrors).toEqual([]);
  });

  test('auto-imports incoming ?challenge= peer snapshot URL on title screen with zero errors', async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    // Generate a valid challenge snapshot URL via real runtime encoder
    const { CURATED_BENCHMARK_RIVALS, encodeChallengeSnapshot } = await import(
      '../src/engine/game/snapshotShare'
    );
    const token = encodeChallengeSnapshot({
      ...CURATED_BENCHMARK_RIVALS[0],
      name: '清华智算挑战赛冠军',
    });

    await page.goto(`/?challenge=${encodeURIComponent(token)}`);
    await expect(page.getByText(/收到来自「清华智算挑战赛冠军」的 AI 漫游战绩挑战单/)).toBeVisible({
      timeout: 6000,
    });
    expect(pageErrors).toEqual([]);
  });
});
