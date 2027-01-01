'use strict';
// Tapping the blocks on addition and subtraction cards: counting on, counting down, and any order in Let me try.
const { test, expect } = require('./site.js');
const digits = async (page, what, n) => { for (const d of String(n)) await page.locator(`[data-do="${what}"][data-n="${d}"]`).click(); };
const sumOf = async (page, a, op, b, mode) => {
  if (mode) await page.locator(`[data-mode="${mode}"]`).click();
  await page.locator('[data-do="solve"]').click(); await digits(page, 'num', a); await page.locator(`[data-op="${op}"]`).click(); await page.locator('[data-box="b"]').click(); await digits(page, 'num', b); await page.locator('[data-do="gosolve"]').click();
};
const blocks = page => page.locator('.groups button');

test('Guide me starts an addition with the first number counted, then counts on', async ({ page, site }) => {
  await site.open(page); await sumOf(page, 3, 'add', 5);
  await expect(blocks(page)).toHaveText(['1', '2', '3', '', '', '', '', '']);
  await expect(page.locator('.groups .next')).toHaveCount(1); await expect(blocks(page).nth(3)).toHaveClass(/next/);
  await blocks(page).nth(6).click(); await expect(page.locator('#main .note')).toHaveText('Tap the shaded block.'); await expect(blocks(page).nth(6)).toHaveText('');
  for (const i of [3, 4, 5, 6, 7]) await blocks(page).nth(i).click();
  await expect(blocks(page)).toHaveText(['1', '2', '3', '4', '5', '6', '7', '8']); await expect(page.locator('.groups .next')).toHaveCount(0);
  await expect(page.locator('.numline .lit')).toHaveCount(6); // 3 to 8
});

test('Guide me counts a take-away down from the top number', async ({ page, site }) => {
  await site.open(page); await sumOf(page, 8, 'sub', 3);
  await expect(blocks(page)).toHaveText(['1', '2', '3', '4', '5', '6', '7', '8']);
  for (const i of [7, 6, 5]) { await expect(blocks(page).nth(i)).toHaveClass(/next/); await blocks(page).nth(i).click(); }
  await expect(blocks(page)).toHaveText(['1', '2', '3', '4', '5', '', '', '']); await expect(page.locator('.groups .gone')).toHaveCount(3); await expect(page.locator('.groups .next')).toHaveCount(0);
});

test('Let me try counts blocks in any order', async ({ page, site }) => {
  await site.open(page); await sumOf(page, 3, 'add', 5, 'try');
  await expect(page.locator('.groups .next')).toHaveCount(0);
  await blocks(page).nth(6).click(); await blocks(page).nth(1).click();
  await expect(blocks(page).nth(6)).toHaveText('1'); await expect(blocks(page).nth(1)).toHaveText('2');
});

test('Let me try takes away any of the dashed blocks', async ({ page, site }) => {
  await site.open(page); await sumOf(page, 8, 'sub', 3, 'try');
  await blocks(page).nth(0).click(); await expect(page.locator('#main .note')).toHaveText('Tap a block with a dashed edge.');
  await blocks(page).nth(6).click(); await expect(blocks(page).nth(6)).toHaveClass(/gone/);
});

test('the next column starts its blocks fresh, and they are big enough to tap', async ({ page, site }) => {
  await site.open(page); await sumOf(page, 36, 'add', 27);
  const box = await blocks(page).first().boundingBox(); expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
  await blocks(page).nth(6).click(); await digits(page, 'key', 13); await page.locator('[data-do="checkit"]').click();
  await expect(blocks(page)).toHaveText(['1', '', '', '', '', '']); // counting on starts at the carried 1, as the hint says
});
