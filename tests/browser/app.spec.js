'use strict';
// What a person does in AJ Math Path.
const { test, expect, saved, menu } = require('./site.js');

const type = async (page, n) => { for (const d of String(n)) await page.locator(`.keys [data-n="${d}"]`).click(); await page.getByRole('button', { name: 'Check' }).click(); };
// Works out the answer the way a person would, from what is on the screen.
const answer = page => page.evaluate(() => { const p = JSON.parse(localStorage.getItem(`${APP.id}.data`)).place, c = Model.cards(p.level, p.seed)[p.at]; return c.answer; });

test('finish a set, see the break, and the progress is still there after closing', async ({ page, site }) => {
  await site.open(page); await page.getByRole('button', { name: /^Count things/ }).click();
  for (let i = 1; i <= 5; i++) { await expect(page.getByText(`Card ${i} of 5`)).toBeVisible(); await type(page, await answer(page)); }
  await expect(page.getByRole('heading', { name: 'Set finished' })).toBeVisible();
  await page.getByRole('button', { name: 'Stop for today' }).click(); await page.reload();
  await expect(page.getByRole('button', { name: /^Count things/ })).toContainText('5 cards done');
  expect((await saved(page, site.key)).place).toBeNull();
});

test('tapping blocks counts them', async ({ page, site }) => {
  await site.open(page); await page.getByRole('button', { name: /^Count things/ }).click(); const n = await answer(page);
  for (let i = 0; i < n; i++) await page.locator(`.blocks [data-i="${i}"]`).click();
  await expect(page.locator('.blocks .lit')).toHaveCount(n); await expect(page.locator('.blocks button').last()).toHaveText(String(n));
});

test('three misses give a hint, then the number line, then the answer', async ({ page, site }) => {
  await site.open(page); await page.getByRole('button', { name: 'Let me try' }).click(); await page.getByRole('button', { name: /^Count forward/ }).click();
  const right = await answer(page), wrong = right + 1, note = page.locator('.note');
  await expect(page.locator('.numline')).toHaveCount(0);
  await type(page, wrong); await expect(note).toContainText('1 more'); await type(page, wrong); await expect(page.locator('.numline')).toBeVisible();
  await type(page, wrong); await expect(note).toHaveText(`It’s ${right}. Type ${right}, then tap Check.`);
  await type(page, right); await expect(page.getByText('Card 2 of 5')).toBeVisible();
});

test('a stopped card is kept, and Back goes to the first screen', async ({ page, site }) => {
  await site.open(page); await page.getByRole('button', { name: /^Count backward/ }).click(); await type(page, await answer(page));
  await page.goBack(); await expect(page.getByRole('heading', { name: 'Counting' })).toBeVisible();
  await page.reload(); await page.getByRole('button', { name: 'Keep going: Count backward, card 2' }).click(); await expect(page.getByText('Card 2 of 5')).toBeVisible();
});

test('the walkthrough shows once', async ({ page, site }) => {
  await site.open(page, {}, { walk: true }); for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Start', exact: true }).click(); await expect.poll(() => page.evaluate(() => localStorage.getItem(`${APP.id}.walked`))).toBe('true'); await page.reload(); await expect(page.locator('#ksheet')).toBeHidden();
});

test('help shows the version first', async ({ page, site }) => {
  await site.open(page); await page.getByRole('button', { name: 'Help' }).click(); await expect(page.locator('#ksheet .ver')).toHaveText(`Version ${site.app.version}`);
});

test('reading by itself can be turned off', async ({ page, site }) => {
  await site.open(page); await menu(page, /Read cards by itself: On/); expect((await saved(page, site.key)).voice).toBe(false);
});

test('when an answer can’t be saved, the warning is not covered by praise', async ({ page, site }) => {
  await site.open(page); await page.getByRole('button', { name: /^Count forward/ }).click(); await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('Full', 'QuotaExceededError'); }; });
  const answer = await page.evaluate(k => { const { place } = JSON.parse(localStorage.getItem(k)); return Model.cards(place.level, place.seed)[place.at].answer; }, site.key);
  for (const digit of String(answer)) await page.locator(`[data-do="key"][data-n="${digit}"]`).click(); await page.getByRole('button', { name: 'Check' }).click(); await expect(page.locator('#ktoast')).toContainText('wouldn’t save');
});
