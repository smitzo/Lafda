import { expect, test, type Page } from '@playwright/test';

declare global {
  interface Window {
    __lafda: { phase: string; result: { winner: string } | null; introLines: string[] };
  }
}

const phase = (page: Page): Promise<string> => page.evaluate(() => window.__lafda.phase);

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
  await expect(page.locator('#result-heading')).toHaveText(/JEETI|PIT GAYE/);

  // Rematch starts a fresh intro, and the intro is now skippable.
  await page.getByRole('button', { name: /Rematch/ }).click();
  await expect.poll(() => phase(page)).toBe('intro');
  await page.getByRole('button', { name: /Skip/ }).click();
  await expect.poll(() => phase(page)).toBe('fight');

  expect(errors).toEqual([]);
});
