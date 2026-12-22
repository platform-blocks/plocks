import { expect, test } from '@playwright/test';

test('visiting another table preserves the first demo’s filtered rows', async ({ page }) => {
  await page.goto('/ui/DataTable');
  const basic = page.getByTestId('demo-preview-DataTable.basic');
  const search = basic.getByPlaceholder('Search teammates');
  await search.fill('Dana');
  await expect(basic.getByRole('row')).toHaveCount(2);

  const last = page.getByTestId('demo-preview-DataTable.server-side');
  await expect(last.getByText('Loading demo…')).toHaveCount(1);
  await last.scrollIntoViewIfNeeded();
  await expect(last.getByRole('row').first()).toBeVisible();

  await basic.scrollIntoViewIfNeeded();
  await expect(search).toHaveValue('Dana');
  await expect(basic.getByRole('row')).toHaveCount(2);
});

test('a fragment opens its interactive example on first navigation', async ({ page }) => {
  await page.goto('/ui/DataTable#server-side-pagination');
  const preview = page.getByTestId('demo-preview-DataTable.server-side');
  await expect(preview.getByRole('row').first()).toBeVisible();
  await expect(page.locator('h2#server-side-pagination')).toBeInViewport();
});
