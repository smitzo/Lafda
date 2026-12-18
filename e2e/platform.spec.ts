import { expect, test } from '@playwright/test';

const stage = (page: import('@playwright/test').Page): Promise<string> => page.evaluate(() => window.__lafda.setup.stage);

test('edition routes: /space loads its stage lazily, links switch in place', async ({ page }) => {
  await page.goto('/space');
  await expect.poll(() => stage(page)).toBe('orbit');
  await expect(page).toHaveTitle(/Space Lafda/);

  await page.getByRole('link', { name: 'STREET LAFDA' }).click();
  await expect(page).toHaveURL(/\/street$/);
  await expect.poll(() => stage(page)).toBe('gully');

  // Back button returns to the space edition without a reload.
  await page.goBack();
  await expect.poll(() => stage(page)).toBe('orbit');
  // "/" remembers the edition last played.
  await page.getByRole('button', { name: 'Start lafda' }).click();
  await page.goto('/');
  await expect.poll(() => stage(page)).toBe('orbit');
});

test('works offline once the service worker has cached the shell', async ({ page, context }) => {
  await page.goto('/');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  // The first load is not controlled yet; reload so the worker serves the page.
  await page.reload();
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'LAFDA!' })).toBeVisible();
  await page.getByRole('button', { name: 'Start lafda' }).click();
  await expect.poll(() => page.evaluate(() => window.__lafda.phase)).toBe('intro');
  await context.setOffline(false);
});
