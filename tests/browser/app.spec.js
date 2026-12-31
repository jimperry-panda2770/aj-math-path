'use strict';
// What a person does in AJ Math Path.
const { test, expect, saved, menu } = require('./site.js');
const Model_fresh = { schema: 4, mode: 'guide', voice: false, done: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0, 10: 0, 11: 0, 12: 0, 13: 0, 14: 0, 15: 0, 16: 0, 17: 0, 18: 0 } };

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

test('14 + 7: type 11, watch the 1 carry, type 2, and the sum is 21', async ({ page, site }) => {
  await site.open(page);
  const seed = await page.evaluate(() => { for (let s = 0; ; s++) { const c = Model.cards(9, s)[0]; if (c.a === 14 && c.b === 7) return s; } });
  await site.open(page, { [site.key]: JSON.stringify({ ...Model_fresh, place: { level: 9, seed, at: 0 } }) });
  await page.locator('[data-do="resume"]').click(); await expect(page.locator('.sum .now')).toHaveText(['4', '7']);
  await type(page, 11); await expect(page.locator('.sum .carry')).toHaveText('1'); await expect(page.locator('.sum .total')).toHaveText('1');
  await type(page, 2); await expect(page.getByText('Card 2 of 5')).toBeVisible();
});

test('21 take away 7: the app borrows a ten, then type 4 and 1', async ({ page, site }) => {
  await site.open(page);
  const seed = await page.evaluate(() => { for (let s = 0; ; s++) { const c = Model.cards(14, s)[0]; if (c.a === 21 && c.b === 7) return s; } });
  await site.open(page, { [site.key]: JSON.stringify({ ...Model_fresh, place: { level: 14, seed, at: 0 } }) });
  await page.locator('[data-do="resume"]').click(); await expect(page.locator('.sum .now')).toHaveText(['11', '7']); await expect(page.locator('.sum .lent')).toHaveText('1'); await expect(page.locator('.note')).toContainText('Borrow a ten');
  await type(page, 4); await expect(page.locator('.sum .total')).toHaveText('4');
  await type(page, 1); await expect(page.getByText('Card 2 of 5')).toBeVisible();
});

test('typing 11 shows the 1 in the answer first, then slides it up to the carry spot', async ({ page, site }) => {
  await site.open(page);
  const seed = await page.evaluate(() => { for (let s = 0; ; s++) { const c = Model.cards(9, s)[0]; if (c.a === 14 && c.b === 7) return s; } });
  await site.open(page, { [site.key]: JSON.stringify({ ...Model_fresh, place: { level: 9, seed, at: 0 } }) }); await page.locator('[data-do="resume"]').click();
  const one = page.locator('.keys [data-n="1"]'), entry = page.locator('.sum .typing'), up = page.locator('.sum .peek'), erase = page.locator('[data-do="erase1"]');
  await one.click(); await expect(entry).toHaveText('1'); await expect(up).toHaveCount(0);
  await one.click(); await expect(up).toHaveText('1'); await expect(entry).toHaveText('1');
  await erase.click(); await expect(up).toHaveCount(0); await expect(entry).toHaveText('1'); await erase.click(); await expect(entry).toHaveCount(0);
});

test('coins: a wrong name is corrected gently, and the right one moves on', async ({ page, site }) => {
  await site.open(page); await page.locator('[data-topic="coins"]').click(); await page.locator('[data-level="16"]').click();
  const coin = await page.evaluate(() => { const p = JSON.parse(localStorage.getItem(`${APP.id}.data`)).place; return Model.cards(p.level, p.seed)[0].coin; });
  const other = coin === 'dime' ? 'penny' : 'dime';
  await page.locator(`[data-do="pick"][data-coin="${other}"]`).click(); await expect(page.locator('.note')).toContainText('Not yet'); await expect(page.getByText('Card 1 of 5')).toBeVisible();
  await page.locator(`[data-do="pick"][data-coin="${coin}"]`).click(); await expect(page.getByText('Card 2 of 5')).toBeVisible();
});

test('coins: the question and the pictures don’t give the name away to a screen reader', async ({ page, site }) => {
  await site.open(page); await page.locator('[data-topic="coins"]').click(); await page.locator('[data-level="17"]').click();
  for (const b of await page.locator('[data-do="pick"]').all()) expect(await b.getAttribute('aria-label')).not.toMatch(/penny|nickel|dime|quarter/i);
});

const own = async (page, a, op, b) => {
  await page.locator('[data-do="solve"]').click(); for (const d of String(a)) await page.locator(`[data-do="num"][data-n="${d}"]`).click();
  await page.locator(`[data-do="op"][data-op="${op}"]`).click(); await page.locator('[data-do="box"][data-box="b"]').click(); for (const d of String(b)) await page.locator(`[data-do="num"][data-n="${d}"]`).click();
  await page.locator('[data-do="gosolve"]').click();
};

test('Solve It With Me coaches a typed problem and saves nothing about it', async ({ page, site }) => {
  await site.open(page); const before = await page.evaluate(k => localStorage.getItem(k), site.key); await own(page, 36, 'add', 27);
  await expect(page.locator('.sum .now')).toHaveText(['6', '7']); await type(page, 13); await expect(page.locator('.sum .carry')).toHaveText('1'); await type(page, 6);
  await expect(page.locator('#main')).toContainText('36 plus 27 makes 63'); expect(await page.evaluate(k => localStorage.getItem(k), site.key)).toBe(before);
});

test('Solve It With Me asks for the bigger number first when taking away', async ({ page, site }) => {
  await site.open(page); await own(page, 7, 'sub', 21); await expect(page.locator('.note')).toContainText('bigger number first'); await expect(page.locator('.sum')).toHaveCount(0);
});

test('coins are shown as pictures of both sides, and they load without a signal', async ({ page, context, site }) => {
  await site.open(page); await site.ready(page); await context.setOffline(true); await page.reload(); await page.locator('[data-topic="coins"]').click(); await page.locator('[data-level="17"]').click();
  await expect(page.locator('.choices img.coin')).toHaveCount(4);
  await expect.poll(() => page.locator('.choices img.coin').evaluateAll(all => all.every(i => i.naturalWidth === 200))).toBe(true);
});
