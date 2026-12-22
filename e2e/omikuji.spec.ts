import { expect, test } from '@playwright/test';

test('タイトルが表示される', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'おみくじ' })).toBeVisible();
});

test('おみくじを引いて結果が表示され、再読み込みしても残る', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'おみくじを引く' }).click();
  await expect(page.getByRole('heading', { name: /^(大吉|中吉|小吉|吉|末吉|凶)$/ })).toBeVisible();
  await expect(page.getByText('仕事運')).toBeVisible();
  // 再読み込みしても直近の結果が復元される
  await page.reload();
  await expect(page.getByRole('heading', { name: /^(大吉|中吉|小吉|吉|末吉|凶)$/ })).toBeVisible();
});
