import { test, expect } from '@playwright/test';

test('theme designer exports a reusable theme and keeps the docs theme isolated', async ({ page }, testInfo) => {
  await page.goto('/theming');
  await expect(page.getByRole('heading', { name: 'Theme designer', exact: true })).toBeVisible();
  // The provider sets the attribute after hydration.
  await expect(page.locator('html')).toHaveAttribute('data-plocks-color-scheme', /^(light|dark)$/);
  const outerScheme = await page.locator('html').getAttribute('data-plocks-color-scheme');
  await page.getByLabel('Brand color', { exact: true }).fill('#7c3aed');
  await page.getByRole('radio', { name: 'Dark preview', exact: true }).click();
  await expect(page.getByText('Make it feel like you.')).toBeVisible();
  expect(await page.locator('html').getAttribute('data-plocks-color-scheme')).toBe(outerScheme);
  const downloadEvent = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download TypeScript' }).click();
  const download = await downloadEvent;
  expect(download.suggestedFilename()).toBe('plocks-theme.ts');
  const stream = await download.createReadStream();
  let contents = '';
  for await (const part of stream!) contents += part.toString();
  expect(contents).toContain('satisfies PlocksThemePair');
  expect(contents.toLowerCase()).toContain('#7c3aed');
  expect(contents).toContain('"light"');
  expect(contents).toContain('"dark"');
  await page.getByRole('heading', { name: 'Theme designer', exact: true }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: testInfo.outputPath('theme-designer-desktop.png'), fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('heading', { name: 'Theme designer', exact: true }).scrollIntoViewIfNeeded();
  await expect.poll(async () => (await page.getByLabel('Brand color', { exact: true }).boundingBox())!.x).toBeLessThan(50);
  await expect.poll(async () => { const box = (await page.getByLabel('Brand color', { exact: true }).boundingBox())!; return box.x + box.width; }).toBeLessThanOrEqual(390);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('theme-designer-mobile.png'), fullPage: true });
});

test('built-in labels switch to Arabic inside an isolated RTL preview', async ({ page }) => {
  await page.goto('/localization');
  await expect(page.locator('html')).toHaveAttribute('dir', /^(ltr|rtl)$/);
  const outerDirection = await page.locator('html').getAttribute('dir');
  await page.getByRole('radio', { name: 'العربية · RTL' }).click();
  await expect(page.getByRole('button', { name: 'الصفحة التالية' })).toBeVisible();
  expect(await page.locator('html').getAttribute('dir')).toBe(outerDirection);
  await page.getByRole('radio', { name: 'Expanded preview' }).click();
  await expect(page.getByRole('button', { name: /\[Nëëxt páágëë\]/ })).toBeVisible();
});

test('reference pages preserve pre-rendered prose and source after splitting data', async ({ request, page }) => {
  const response = await request.get('/ui/Button');
  const html = await response.text();
  expect(html).toContain('Button');
  expect(html).not.toContain('Loading documentation…');
  expect(html).not.toContain('No examples available for this component');
  await page.goto('/ui/Button');
  await expect(page.getByRole('heading', { name: 'Button', exact: true }).first()).toBeVisible();
  await page.goto('/charts/LineChart');
  await expect(page.getByRole('button', { name: 'View data', exact: true }).first()).toBeVisible();
  await page.getByRole('button', { name: 'View data', exact: true }).first().click();
  await expect(page.getByRole('table').first()).toBeVisible();
  await page.setViewportSize({ width: 320, height: 844 });
  await expect.poll(async () => { const box = (await page.getByRole('table').first().boundingBox())!; return box.x + box.width; }).toBeLessThanOrEqual(320);
  await expect(page.getByRole('button', { name: 'Next data point' }).first()).toBeVisible();
});
