import { expect, type Page } from '@playwright/test';

export async function loadChartPreview(page: Page, fullId: string) {
  const targetId = `demo-preview-${fullId}`;
  const target = page.getByTestId(targetId).first();
  await expect(target).toBeAttached();
  // Load earlier demos in order so their placeholders take their final height
  // before reading coordinates or capturing the target chart.
  for (const preview of await page.locator('[data-testid^="demo-preview-"]').all()) {
    await preview.scrollIntoViewIfNeeded();
    await expect(preview.getByText('Loading demo…', { exact: true })).toHaveCount(0);
    if (await preview.getAttribute('data-testid') === targetId) break;
  }
  return target;
}
