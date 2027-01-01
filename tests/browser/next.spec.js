'use strict';
// An answered card waits, the question can be heard again, and the coin chart is tucked away.
const { test, expect, saved, type, rightAnswer, fives, menu } = require('./site.js');

test('an answered card stays, with what was right, until Next', async ({ page, site }) => {
  await site.open(page, fives); await page.getByRole('button', { name: /^Count forward/ }).click();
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

test('sets start at 15, the choice is kept, and a set under way keeps its size', async ({ page, site }) => {
  await site.open(page); await page.getByRole('button', { name: /^Count forward/ }).click(); await expect(page.getByText('Card 1 of 15')).toBeVisible();
  await menu(page, 'Cards in a set: 15'); await page.getByRole('button', { name: '10 cards' }).click(); await expect(page.getByRole('button', { name: '10 cards' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Close' }).click(); await expect(page.getByText('Card 1 of 15')).toBeVisible();
  await page.reload(); expect((await saved(page, site.key)).set).toBe(10); await page.getByRole('button', { name: /^Count backward/ }).click(); await expect(page.getByText('Card 1 of 10')).toBeVisible();
});

test('twenty blocks can each be tapped on a phone', async ({ page, site }) => {
  await site.open(page);
  const seed = await page.evaluate(() => { for (let s = 0; ; s++) if (Model.cards(1, s)[0].answer === 20) return s; });
  await site.open(page, { [site.key]: JSON.stringify({ schema: 6, mode: 'try', voice: false, done: Object.fromEntries(Array.from({ length: 18 }, (_, i) => [i + 1, 0])), set: 15, place: { level: 1, seed, at: 0, again: null, size: 15 }, reminders: [] }) });
  await page.locator('[data-do="resume"]').click(); const blocks = page.locator('.blocks button'); await expect(blocks).toHaveCount(20);
  for (const b of await blocks.all()) { const box = await b.boundingBox(); expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44); await b.click(); }
  await expect(page.locator('.blocks .lit')).toHaveCount(20);
});

test('a chosen button keeps its check mark on the same line', async ({ page, site }) => {
  await site.open(page);
  for (const [line, chosen, other] of [[/Cards in a set/, '15 cards', '10 cards'], [/Break reminders/, 'Step outside for a minute.', 'Look out a window.']]) {
    await menu(page, line); const pick = page.getByRole('button', { name: chosen });
    if (await pick.getAttribute('aria-pressed') !== 'true') await pick.click();
    expect((await pick.boundingBox()).height).toBe((await page.getByRole('button', { name: other }).boundingBox()).height);
    await page.getByRole('button', { name: 'Close' }).click();
  }
});
