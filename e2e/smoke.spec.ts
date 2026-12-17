import { expect, test, type Page } from '@playwright/test';

declare global {
  interface Window {
    __lafda: { phase: string; result: { winner: string } | null; introLines: string[]; stats: { bhaisCalledA: number; topWeapon: number; projectiles: number; playerThrows: number; hero: { state: string; charge: number; dodgeCd: number } } };
  }
}

const phase = (page: Page): Promise<string> => page.evaluate(() => window.__lafda.phase);

/** After the intro the game asks "hand to hand or throw?"; answer it to start the fight. */
async function pickStyle(page: Page, style: 'HAATH SE' | 'DIMAAG SE' = 'HAATH SE'): Promise<void> {
  await expect.poll(() => phase(page), { timeout: 15_000 }).toBe('choose');
  await page.getByRole('button', { name: new RegExp(style) }).click();
}

test('intro plays, the fight starts and an ending is reached', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });

  await page.goto('/?autoplay&speed=8&seed=7');
  await expect(page.getByRole('heading', { name: 'LAFDA!' })).toBeVisible();
  await page.getByRole('button', { name: 'Start lafda' }).click();
  expect(await phase(page)).toBe('intro');

  await expect.poll(() => phase(page), { timeout: 10_000 }).toBe('fight');
  await expect.poll(() => phase(page), { timeout: 40_000 }).toBe('over');
  await expect(page.locator('#result-heading')).toHaveText(/JEETI|PIT GAYE|MUMMY|PAPA|POLICE/);
  // The shareable news card is rendered and downloadable.
  await expect(page.locator('#news-img')).toBeVisible();
  await expect(page.locator('#news-img')).toHaveAttribute('alt', /BREAKING NEWS: Shoulder bump over/);
  await expect(page.locator('#download-btn')).toHaveAttribute('href', /^blob:/);

  // Rematch starts a fresh intro, and the intro is now skippable.
  await page.getByRole('button', { name: /Rematch/ }).click();
  await expect.poll(() => phase(page)).toBe('intro');
  await page.getByRole('button', { name: /Skip/ }).click();
  await expect.poll(() => phase(page)).toBe('fight');

  expect(errors).toEqual([]);
});

test('player can throw and call a bhai with keyboard or touch', async ({ page, isMobile }) => {
  await page.goto('/?speed=8&seed=3');
  await page.getByRole('button', { name: 'Start lafda' }).click();
  await pickStyle(page);
  await expect.poll(() => phase(page)).toBe('fight');

  if (isMobile) {
    await expect(page.locator('#touch-controls')).toBeVisible();
    await page.locator('[data-key="bhai"]').tap();
    await page.locator('[data-key="throw"]').tap();
  } else {
    await page.keyboard.press('b');
    await page.keyboard.down('k');
    await page.waitForTimeout(150);
    await page.keyboard.up('k');
  }
  await expect.poll(() => page.evaluate(() => window.__lafda.stats.bhaisCalledA)).toBe(1);
  await expect.poll(() => page.evaluate(() => window.__lafda.stats.topWeapon)).toBeGreaterThanOrEqual(0);
});

test('player can dodge and charge a throw', async ({ page, isMobile }) => {
  await page.goto('/?seed=3&speed=2');
  await page.getByRole('button', { name: 'Start lafda' }).click();
  await pickStyle(page);
  await expect.poll(() => phase(page)).toBe('fight');
  const hero = () => page.evaluate(() => window.__lafda.stats.hero);

  if (isMobile) await page.locator('[data-key="dodge"]').tap();
  else await page.keyboard.press('Shift');
  await expect.poll(async () => (await hero()).dodgeCd).toBeGreaterThan(0);

  // Hold to charge, release to throw. Bots may hit the hero mid-charge (which cancels it), so retry a few times.
  const throwBtn = page.locator('[data-key="throw"]');
  const throws = () => page.evaluate(() => window.__lafda.stats.playerThrows);
  let charged = false;
  for (let attempt = 0; attempt < 6 && (await throws()) === 0; attempt++) {
    if (isMobile) {
      const box = (await throwBtn.boundingBox())!;
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
    } else await page.keyboard.down('k');
    await page.waitForTimeout(250);
    charged ||= (await hero()).charge > 0;
    if (isMobile) await page.mouse.up();
    else await page.keyboard.up('k');
    await page.waitForTimeout(400);
  }
  expect(charged).toBe(true);
  expect(await throws()).toBeGreaterThan(0);
});

test('runs with reduced motion preferred', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?autoplay&speed=8&seed=46');
  await page.getByRole('button', { name: 'Start lafda' }).click();
  await expect.poll(() => phase(page), { timeout: 40_000 }).toBe('over');
  expect(errors).toEqual([]);
});
