'use strict';
// Names and layout: the topics, the Solve It With Me paper sum, and the tens blocks.
const { test, expect } = require('./site.js');
const digits = async (page, n) => { for (const d of String(n)) await page.locator(`[data-do="num"][data-n="${d}"]`).click(); };

test('the topics are called Addition and Subtraction', async ({ page, site }) => {
  await site.open(page); await expect(page.locator('#main')).toContainText('Addition'); await expect(page.locator('#main')).toContainText('Subtraction');
  await expect(page.locator('#main')).not.toContainText(/Adding|Subtracting/);
  await page.getByRole('button', { name: 'Help' }).click(); await expect(page.locator('#ksheet')).not.toContainText(/Adding|Subtracting/);
});

test('Solve It With Me is set out like a sum on paper', async ({ page, site }) => {
  await site.open(page); await page.locator('[data-do="solve"]').click();
  const add = page.getByRole('button', { name: 'Addition (+)' }), sub = page.getByRole('button', { name: 'Subtraction (−)' });
  await expect(add).toHaveAttribute('aria-pressed', 'true'); await expect(sub).toBeVisible();
  await digits(page, 36); await page.getByRole('button', { name: 'Second number' }).click(); await digits(page, 27);
  await expect(page.getByRole('button', { name: 'First number: 36' })).toBeVisible();
  const at = async name => page.getByRole('button', { name }).boundingBox(), a = await at('First number: 36'), b = await at('Second number: 27'), op = await add.boundingBox();
  expect(op.y).toBeLessThan(a.y); expect(b.y).toBeGreaterThan(a.y + a.height - 1); expect(Math.abs((a.x + a.width) - (b.x + b.width))).toBeLessThan(2);
  await expect(page.locator('.problem .sign')).toHaveText('+'); await sub.click(); await expect(page.locator('.problem .sign')).toHaveText('−');
});

test('the tens blocks are labeled and cut into ten', async ({ page, site }) => {
  await site.open(page); await page.locator('[data-do="solve"]').click(); await digits(page, 36); await page.getByRole('button', { name: 'Second number' }).click(); await digits(page, 27);
  await page.locator('[data-do="gosolve"]').click();
  await expect(page.locator('.tenslabel')).toHaveCount(0); // the ones come first
  await page.locator('[data-do="key"][data-n="1"]').click(); await page.locator('[data-do="key"][data-n="3"]').click(); await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.locator('.tenslabel')).toHaveText('Tens: each tall block is ten');
  expect(await page.locator('.rods button').first().evaluate(e => getComputedStyle(e).backgroundImage)).toContain('repeating-linear-gradient');
});
