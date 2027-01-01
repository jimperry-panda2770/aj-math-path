'use strict';
// "You solved it" keeps the finished sum on the screen, with each column written out.
const { test, expect } = require('./site.js');
const digits = async (page, what, n) => { for (const d of String(n)) await page.locator(`[data-do="${what}"][data-n="${d}"]`).click(); };
const solve = async (page, a, op, b, answers) => {
  await page.locator('[data-do="solve"]').click(); await digits(page, 'num', a); await page.locator(`[data-op="${op}"]`).click(); await page.locator('[data-box="b"]').click(); await digits(page, 'num', b); await page.locator('[data-do="gosolve"]').click();
  for (const answer of answers) { await digits(page, 'key', answer); await page.getByRole('button', { name: 'Check' }).click(); }
  await expect(page.getByRole('heading', { name: 'You solved it' })).toBeVisible();
};

test('an addition stays on the screen with its carry and each column', async ({ page, site }) => {
  await site.open(page); await solve(page, 36, 'add', 27, [13, 6]);
  await expect(page.locator('.sum .carry')).toHaveText('1'); await expect(page.locator('.sum .total')).toHaveText(['6', '3']); await expect(page.locator('.sum .now')).toHaveCount(0);
  await expect(page.locator('.review li')).toHaveText(['Ones: 6 plus 7 makes 13. Write 3 and carry 1.', 'Tens: 1 plus 3 plus 2 makes 6.']);
});

test('a take-away stays on the screen with what was borrowed', async ({ page, site }) => {
  await site.open(page); await solve(page, 42, 'sub', 17, [5, 2]);
  await expect(page.locator('.sum .struck')).toHaveText('4'); await expect(page.locator('.sum .lent')).toHaveText('3'); await expect(page.locator('.sum .total')).toHaveText(['2', '5']);
  await expect(page.locator('.review li')).toHaveText(['Ones: 2 is smaller than 7, so borrow a ten. 12 take away 7 leaves 5.', 'Tens: 3 take away 1 leaves 2.']);
});

test('a small sum is written out in one line', async ({ page, site }) => {
  await site.open(page); await solve(page, 3, 'add', 5, [8]);
  await expect(page.locator('.sum .total')).toHaveText(['8']); await expect(page.locator('.review li')).toHaveText(['3 plus 5 makes 8.']);
});

test('the borrowed 1 is smaller, raised and colored', async ({ page, site }) => {
  await site.open(page); await solve(page, 42, 'sub', 17, [5, 2]);
  const one = page.locator('.sum .borrowed'); await expect(one).toHaveText('1');
  const look = await one.evaluate(e => { const a = getComputedStyle(e), b = getComputedStyle(e.parentElement); return { smaller: parseFloat(a.fontSize) < parseFloat(b.fontSize), raised: a.verticalAlign, colored: a.color !== b.color }; });
  expect(look).toEqual({ smaller: true, raised: 'super', colored: true });
});
