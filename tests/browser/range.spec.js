'use strict';
const { test, expect, menu, saved } = require('./site.js');
test('choosing a smaller range hides what doesn’t fit, and limits typed problems', async ({ page, site }) => {
  await site.open(page); await menu(page, 'Number range');
  const add = page.getByRole('group', { name: 'Addition' }).last();
  await add.getByRole('button', { name: 'Up to 10', exact: true }).click(); await expect(page.locator('#ksheet [role=status]')).toHaveText('Saved.');
  expect((await saved(page, site.key)).range).toEqual({ count: 0, add: 10, sub: 100 });
  await page.getByRole('button', { name: 'Close' }).last().click();
  await page.getByRole('button', { name: 'Addition', exact: true }).click();
  await expect(page.locator('.levels li')).toHaveCount(1); await expect(page.locator('#main')).toContainText('bigger number range');
  await page.getByRole('button', { name: 'Solve It With Me' }).click();
  for (const [box, n] of [['a', '8'], ['b', '7']]) { await page.locator(`[data-box="${box}"]`).click(); await page.locator(`[data-do="num"][data-n="${n}"]`).click(); }
  await page.locator('[data-do="gosolve"]').click(); await expect(page.locator('#main')).toContainText('goes up to 10');
});
