'use strict';
const { test, expect, saved } = require('./site.js');
test('how many in one: help shows coins to count, and the right number finishes the card', async ({ page, site }) => {
  await site.open(page);
  await page.evaluate(() => { let s = 1; while (Model.cards(19, s)[0].answer !== 5 || Model.cards(19, s)[0].small !== 'penny') s++; localStorage.setItem(`${APP.id}.data`, JSON.stringify({ ...Model.fresh(), voice: false, place: { level: 19, seed: s, at: 0, again: null, size: 5, max: 0 } })); });
  await page.reload(); await page.locator('[data-do="resume"]').click();
  await expect(page.locator('.asked p')).toHaveText('How many pennies are in a nickel?'); await expect(page.locator('.heap')).toHaveCount(0);
  const type = async n => { await page.locator(`[data-do="key"][data-n="${n}"]`).click(); await page.locator('[data-do="checkit"]').click(); };
  await type(3); await type(4); await expect(page.locator('.heap img')).toHaveCount(5);
  await type(5); await expect(page.locator('#main')).toContainText('Yes, there are 5 pennies in a nickel.');
  expect((await saved(page, site.key)).done[19]).toBe(1);
});
