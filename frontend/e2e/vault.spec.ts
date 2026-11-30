import { expect, test } from '@playwright/test';

test('registers, discovers a game, manages copies and wishlist, and signs back in', async ({ page }, testInfo) => {
  const email = `collector-${testInfo.project.name}-${Date.now()}@example.com`;
  const password = 'not-a-real-secret-2026';
  const nav = page.getByRole('navigation', { name: 'Main navigation' });
  await page.goto('/');
  await expect(page).toHaveURL(/\/login$/);
  await page.getByRole('link', { name: 'Create an account' }).click();
  await expect(page.getByRole('heading', { name: 'Create your vault' })).toBeVisible();
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByLabel('Confirm password').fill(password);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Start your collection' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);

  await nav.getByRole('link', { name: 'Discover Games' }).click();
  await page.getByRole('searchbox', { name: 'Game title' }).fill('Test Quest');
  await page.getByRole('link', { name: 'View Test Quest' }).click();
  await expect(page.getByRole('heading', { name: 'Test Quest' })).toBeVisible();
  await expect(page.getByText('A controlled game fixture for browser tests.')).toBeVisible();

  await page.getByRole('button', { name: 'Add to collection' }).click();
  const editor = page.getByRole('dialog');
  await editor.getByLabel('Purchase price (USD)').fill('20');
  await editor.getByLabel('Estimated value (USD)').fill('35');
  await editor.getByRole('button', { name: 'Add to collection' }).click();
  await expect(page.getByRole('status')).toHaveText('Added to your collection.');

  await page.getByRole('button', { name: 'Wishlist' }).click();
  await editor.getByLabel('Platform').fill('Nintendo Switch');
  await editor.getByLabel('Edition').fill('Collector’s Edition');
  await editor.getByLabel('Target price (USD)').fill('40');
  await editor.getByLabel('Priority').selectOption('HIGH');
  await editor.getByRole('button', { name: 'Add to wishlist' }).click();
  await expect(page.getByRole('status')).toHaveText('Added to your wishlist.');

  await nav.getByRole('link', { name: 'Wishlist' }).click();
  await expect(page.getByText('High priority')).toBeVisible();
  await page.getByRole('button', { name: 'Move to collection' }).click();
  await expect(editor.getByLabel('Platform')).toHaveValue('Nintendo Switch');
  await editor.getByLabel('Purchase price (USD)').fill('30');
  await editor.getByRole('button', { name: 'Move to collection' }).click();
  await expect(page.getByRole('heading', { name: 'Your wishlist is empty' })).toBeVisible();

  await nav.getByRole('link', { name: 'My Collection' }).click();
  await expect(page.getByText('2 copies', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Table view' }).click();
  let pc = page.getByRole('row').filter({ hasText: 'PC · Standard' });
  await pc.getByRole('button', { name: 'Edit Test Quest' }).click();
  await editor.getByLabel('Completion status').selectOption('PLAYING');
  await editor.getByRole('button', { name: 'Save changes' }).click();
  await expect(pc.getByText('Playing', { exact: true })).toBeVisible();
  await nav.getByRole('link', { name: 'Dashboard' }).click();
  await expect(page.getByRole('heading', { name: 'Collection value over time' })).toBeVisible();
  await expect(page.getByText('1 comparable copy')).toBeVisible();

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole('heading', { name: 'Sign in to GameVault' })).toBeVisible();
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
  await expect(page.getByText('Signed out.', { exact: true })).toHaveCount(0);

  await nav.getByRole('link', { name: 'My Collection' }).click();
  await page.getByRole('button', { name: 'Table view' }).click();
  pc = page.getByRole('row').filter({ hasText: 'PC · Standard' });
  await pc.getByRole('button', { name: 'Remove Test Quest' }).click();
  await editor.getByRole('button', { name: 'Remove entry' }).click();
  await expect(page.getByText('1 copy', { exact: true })).toBeVisible();
  await expect(page.getByText('Nintendo Switch · Collector’s Edition')).toBeVisible();
});
