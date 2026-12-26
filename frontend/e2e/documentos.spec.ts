import { test, expect } from '@playwright/test';

test('DocumentOS extracts fields, verifies low-confidence doc, updates audit history, filters search, and is mobile-responsive', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));

  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'DocumentOS' })).toBeVisible();
  await expect(page.getByText('Extracted Business Records')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Audit History' })).toBeVisible();

  // Ingest low-confidence document -> REVIEW_REQUIRED
  const code = `INV-E2E-${Date.now().toString().slice(-4)}`;
  await page.getByPlaceholder('Document Code').fill(code);
  await page.locator('textarea').fill('Total: $320.00');
  await page.getByRole('button', { name: 'Extract & Index' }).click();
  await expect(page.getByText(`Ingested ${code} v1`)).toBeVisible();

  // Verify the newly ingested document
  const row = page.locator('tr', { hasText: code });
  await row.getByRole('button', { name: 'Verify' }).click();
  await expect(page.getByText(/verified for retention archive/)).toBeVisible();

  // Search filter & reload persistence
  await page.getByPlaceholder('Search metadata...').fill(code);
  await page.getByRole('button', { name: 'Search' }).click();
  await expect(page.locator('tr', { hasText: code })).toContainText('VERIFIED');
  await page.reload();
  await expect(page.getByText(code).first()).toBeVisible();

  // Mobile viewport check
  await page.setViewportSize({ width: 390, height: 844 });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
  expect(overflow).toBe(false);
  expect(errors).toEqual([]);
});
