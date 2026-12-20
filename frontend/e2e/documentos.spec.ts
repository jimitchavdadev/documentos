import { test, expect } from '@playwright/test';

test('DocumentOS extracts fields and indexes versioned document', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'DocumentOS' })).toBeVisible();
  await expect(page.getByText('Extracted Business Records')).toBeVisible();

  await page.getByRole('button', { name: 'Extract & Index' }).click();
  await expect(page.getByText('Ingested INV-2026-088 v1')).toBeVisible();
});
