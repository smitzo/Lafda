import { expect, test } from '@playwright/test';

const phase = (page: import('@playwright/test').Page): Promise<string> => page.evaluate(() => window.__lafda.phase);

test('one tap starts Akela (1 vs 1) by default; chips switch the mode and it is remembered', async ({ page }) => {
  await page.goto('/?seed=5');
  await expect(page.getByRole('button', { name: /AKELA/ })).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => window.__lafda.stats.fighters)).toBe(2);

  await page.getByRole('button', { name: /GANG/ }).click();
  await expect.poll(() => page.evaluate(() => window.__lafda.stats.fighters)).toBe(4);
  await page.reload();
  await expect(page.getByRole('button', { name: /GANG/ })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Start lafda' }).click();
  expect(await phase(page)).toBe('intro');
});

test('Dost: two players on one device go straight to the fight with their own controls', async ({ page, isMobile }) => {
  await page.goto('/?seed=5&speed=8');
  await page.getByRole('button', { name: /DOST/ }).click();
  await page.getByRole('button', { name: 'Start lafda' }).click();
  // No style question for two players.
  await expect.poll(() => phase(page), { timeout: 10_000 }).toBe('fight');
  if (isMobile) {
    await expect(page.locator('#touch-duo')).toBeVisible();
    await expect(page.locator('#touch-controls')).toBeHidden();
  } else {
    await expect(page.locator('#result-heading')).toBeHidden();
  }
  // Nobody touches anything: player 2's side must not fight on its own.
  await page.waitForTimeout(1500);
  const states = await page.evaluate(() => (window as unknown as { __lafda: { states: string[] } }).__lafda.states);
  expect(states.filter((s) => s === 'throw' || s === 'punch' || s === 'kick')).toEqual([]);
});
