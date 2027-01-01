'use strict';
// An answered card waits, the question can be heard again, and the coin chart is tucked away.
const { test, expect, saved, type, rightAnswer } = require('./site.js');

test('an answered card stays, with what was right, until Next', async ({ page, site }) => {
  await site.open(page); await page.getByRole('button', { name: /^Count forward/ }).click();
  const answer = await rightAnswer(page); await type(page, answer); await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.locator('.well')).toHaveText(`Yes, ${answer} is the missing number.`); await page.waitForTimeout(1500); await expect(page.locator('.well')).toBeVisible();
  expect((await saved(page, site.key)).place.at).toBe(1); // already kept, so stopping here loses nothing
  await page.getByRole('button', { name: 'Next' }).click(); await expect(page.getByText('Card 2 of 5')).toBeVisible();
});

test('the erase button takes away one number, and the hint never moves the number buttons', async ({ page, site }) => {
  await site.open(page); await page.getByRole('button', { name: /^Count forward/ }).click();
  const one = page.locator('.keys [data-n="1"]'), before = (await one.boundingBox()).y, hint = page.locator('.fixline');
  await expect(hint).toBeHidden(); await one.click(); await one.click(); await expect(hint).toHaveText('Wrong number? Tap Erase one.'); expect((await one.boundingBox()).y).toBe(before);
  await page.getByRole('button', { name: 'Erase one' }).click(); await expect(page.locator('.answer')).toHaveText('1');
});

test('the question can be heard again', async ({ page, site }) => {
  await page.addInitScript(() => { self.said = []; });
  await site.open(page); await page.getByRole('button', { name: /^Count forward/ }).click();
  await page.evaluate(() => { Kit.speak = words => { self.said.push(words); return true; }; });
  await page.getByRole('button', { name: 'Hear the question again' }).click();
  expect((await page.evaluate(() => self.said))[0]).toContain('What number is missing?');
});

test('the coin chart stays hidden until asked for, with the description above the coins', async ({ page, site }) => {
  await site.open(page); await page.locator('[data-topic="coins"]').click(); await page.locator('[data-level="17"]').click();
  await expect(page.locator('.coinchart')).toHaveCount(0);
  expect((await page.locator('.note').boundingBox()).y).toBeLessThan((await page.locator('.choices').boundingBox()).y);
  await page.getByRole('button', { name: 'See the coins' }).click(); await expect(page.locator('.coinchart li')).toHaveCount(4);
  await page.getByRole('button', { name: 'Hide the coins' }).click(); await expect(page.locator('.coinchart')).toHaveCount(0);
});
