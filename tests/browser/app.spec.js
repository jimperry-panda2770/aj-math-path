'use strict';
// What a person does in AJ Math Path.
const { test, expect, saved, menu, fives } = require('./site.js');
const Model_fresh = { reminders: [], set: 5, schema: 6, mode: 'guide', voice: false, done: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0, 10: 0, 11: 0, 12: 0, 13: 0, 14: 0, 15: 0, 16: 0, 17: 0, 18: 0 } };

const type = async (page, n) => { for (const d of String(n)) await page.locator(`.keys [data-n="${d}"]`).click(); await page.getByRole('button', { name: 'Check' }).click(); await onward(page); };
const onward = async page => { const next = page.locator('[data-do="next"]'); if (await next.count()) await next.click(); };
// Works out the answer the way a person would, from what is on the screen.
const answer = page => page.evaluate(() => { const p = JSON.parse(localStorage.getItem(`${APP.id}.data`)).place, c = Model.cards(p.level, p.seed, p.size)[p.at]; return c.answer; });

test('finish a set, see the break, and the progress is still there after closing', async ({ page, site }) => {
  await site.open(page, fives); await page.getByRole('button', { name: /^Count things/ }).click();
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
  await site.open(page, fives); await page.getByRole('button', { name: 'Let me try' }).click(); await page.getByRole('button', { name: /^Count forward/ }).click();
  const right = await answer(page), wrong = right + 1, note = page.locator('.note');
  await expect(page.locator('.numline')).toHaveCount(0);
  await type(page, wrong); await expect(note).toContainText('1 more'); await type(page, wrong); await expect(page.locator('.numline')).toBeVisible();
  await type(page, wrong); await expect(note).toHaveText(`It’s ${right}. Type ${right}, then tap Check.`);
  await type(page, right); await expect(page.getByText('Card 2 of 5')).toBeVisible();
});

test('a stopped card is kept, and Back goes to the first screen', async ({ page, site }) => {
  await site.open(page, fives); await page.getByRole('button', { name: /^Count backward/ }).click(); await type(page, await answer(page));
  await page.goBack(); await expect(page.getByRole('heading', { name: 'Counting' })).toBeVisible();
  await page.reload(); await page.getByRole('button', { name: 'Keep going: Count backward, card 2' }).click(); await expect(page.getByText('Card 2 of 5')).toBeVisible();
});

test('the walkthrough shows once', async ({ page, site }) => {
  await site.open(page, {}, { walk: true }); for (let i = 0; i < 5; i++) await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Finish', exact: true }).click(); await expect.poll(() => page.evaluate(() => localStorage.getItem(`${APP.id}.walked`))).toBe('true'); await page.reload(); await expect(page.locator('#ksheet')).toBeHidden();
});

test('help shows the version first', async ({ page, site }) => {
  await site.open(page); await page.getByRole('button', { name: 'Help' }).click(); await expect(page.locator('#ksheet .ver')).toHaveText(`Version ${site.app.version}`);
});

test('reading by itself can be turned off', async ({ page, site }) => {
  await site.open(page); await menu(page, /Read cards by itself: On/); expect((await saved(page, site.key)).voice).toBe(false);
});

test('when an answer can’t be saved, the warning is not covered by praise', async ({ page, site }) => {
  await site.open(page); await page.getByRole('button', { name: /^Count forward/ }).click(); await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('Full', 'QuotaExceededError'); }; });
  const answer = await page.evaluate(k => { const { place } = JSON.parse(localStorage.getItem(k)); return Model.cards(place.level, place.seed, place.size)[place.at].answer; }, site.key);
  for (const digit of String(answer)) await page.locator(`[data-do="key"][data-n="${digit}"]`).click(); await page.getByRole('button', { name: 'Check' }).click(); await expect(page.locator('#ktoast')).toContainText('wouldn’t save');
});

test('14 + 7: type 11, watch the 1 carry, type 2, and the sum is 21', async ({ page, site }) => {
  await site.open(page);
  const seed = await page.evaluate(() => { for (let s = 0; ; s++) { const c = Model.cards(9, s)[0]; if (c.a === 14 && c.b === 7) return s; } });
  await site.open(page, { [site.key]: JSON.stringify({ ...Model_fresh, place: { level: 9, seed, at: 0, again: null, size: 5 } }) });
  await page.locator('[data-do="resume"]').click(); await expect(page.locator('.sum .now')).toHaveText(['4', '7']);
  await type(page, 11); await expect(page.locator('.sum .carry')).toHaveText('1'); await expect(page.locator('.sum .total')).toHaveText('1');
  await type(page, 2); await expect(page.getByText('Card 2 of 5')).toBeVisible();
});

test('21 take away 7: the app borrows a ten, then type 4 and 1', async ({ page, site }) => {
  await site.open(page);
  const seed = await page.evaluate(() => { for (let s = 0; ; s++) { const c = Model.cards(14, s)[0]; if (c.a === 21 && c.b === 7) return s; } });
  await site.open(page, { [site.key]: JSON.stringify({ ...Model_fresh, place: { level: 14, seed, at: 0, again: null, size: 5 } }) });
  await page.locator('[data-do="resume"]').click(); await expect(page.locator('.sum .now')).toHaveText(['11', '7']); await expect(page.locator('.sum .lent')).toHaveText('1'); await expect(page.locator('.note')).toContainText('Borrow a ten');
  await type(page, 4); await expect(page.locator('.sum .total')).toHaveText('4');
  await type(page, 1); await expect(page.getByText('Card 2 of 5')).toBeVisible();
});

test('typing 11 shows the 1 in the answer first, then slides it up to the carry spot', async ({ page, site }) => {
  await site.open(page);
  const seed = await page.evaluate(() => { for (let s = 0; ; s++) { const c = Model.cards(9, s)[0]; if (c.a === 14 && c.b === 7) return s; } });
  await site.open(page, { [site.key]: JSON.stringify({ ...Model_fresh, place: { level: 9, seed, at: 0, again: null, size: 5 } }) }); await page.locator('[data-do="resume"]').click();
  const one = page.locator('.keys [data-n="1"]'), entry = page.locator('.sum .typing'), up = page.locator('.sum .peek'), erase = page.locator('[data-do="erase1"]');
  await one.click(); await expect(entry).toHaveText('1'); await expect(up).toHaveCount(0);
  await one.click(); await expect(up).toHaveText('1'); await expect(entry).toHaveText('1');
  await erase.click(); await expect(up).toHaveCount(0); await expect(entry).toHaveText('1'); await erase.click(); await expect(entry).toHaveCount(0);
});

test('coins: a wrong name is corrected gently, and the right one moves on', async ({ page, site }) => {
  await site.open(page, fives); await page.locator('[data-topic="coins"]').click(); await page.locator('[data-level="16"]').click();
  const coin = await page.evaluate(() => { const p = JSON.parse(localStorage.getItem(`${APP.id}.data`)).place; return Model.cards(p.level, p.seed, p.size)[0].coin; });
  const other = coin === 'dime' ? 'penny' : 'dime';
  await page.locator(`[data-do="pick"][data-coin="${other}"]`).click(); await expect(page.locator('.note')).toContainText('Not yet'); await expect(page.getByText('Card 1 of 5')).toBeVisible();
  await page.locator(`[data-do="pick"][data-coin="${coin}"]`).click(); await onward(page); await expect(page.getByText('Card 2 of 5')).toBeVisible();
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

test('the check-in offers easier steps on a hard day, saves nothing, and never forces them', async ({ page, site }) => {
  await site.open(page); await page.getByRole('button', { name: 'Let me try' }).click(); const before = await saved(page, site.key);
  await page.getByRole('button', { name: 'Hard', exact: true }).click();
  await expect(page.locator('.checkin')).toContainText('Go gently'); expect(await saved(page, site.key)).toEqual(before);
  await page.getByRole('button', { name: 'Use Guide me' }).click(); await expect(page.getByRole('button', { name: 'Guide me', exact: true })).toHaveAttribute('aria-pressed', 'true');
});

test('a warm-up is three counting cards that don’t count toward progress', async ({ page, site }) => {
  await site.open(page); await page.getByRole('button', { name: 'Warm up' }).click();
  for (let i = 1; i <= 3; i++) { await expect(page.getByText(`Warm-up ${i} of 3`)).toBeVisible(); await type(page, await page.evaluate(() => document.querySelectorAll('.blocks button').length)); }
  await expect(page.getByRole('heading', { name: 'Counting' })).toBeVisible();
  const now = await saved(page, site.key); expect(Object.values(now?.done ?? {}).reduce((a, b) => a + b, 0)).toBe(0);
});

test('missing a card twice brings one similar card at the end of the set, even after stopping', async ({ page, site }) => {
  await site.open(page, fives); await page.getByRole('button', { name: /^Count forward/ }).click();
  const right = await answer(page); await type(page, right + 1); await type(page, right + 1); await type(page, right);
  for (let i = 2; i <= 5; i++) { await expect(page.getByText(`Card ${i} of 5`)).toBeVisible(); await type(page, await answer(page)); }
  await expect(page.getByText('One more like an earlier one')).toBeVisible();
  await page.reload(); await page.locator('[data-do="resume"]').click(); await expect(page.getByText('One more like an earlier one')).toBeVisible();
  await type(page, await page.evaluate(() => { const p = JSON.parse(localStorage.getItem(`${APP.id}.data`)).place; return Model.similar(p.level, p.seed, p.again, p.size).answer; }));
  await expect(page.getByRole('heading', { name: 'Set finished' })).toBeVisible();
  expect((await saved(page, site.key)).done[2]).toBe(6);
});

test('a ready-made reminder is chosen by tapping, shown at the break, and can be removed', async ({ page, site }) => {
  await site.open(page, fives); await menu(page, 'Break reminders'); await expect(page.locator('#ksheet input')).toHaveCount(0);
  const water = page.getByRole('button', { name: 'Get a drink of water.' }); await water.click(); await expect(water).toHaveAttribute('aria-pressed', 'true');
  await page.reload(); expect((await saved(page, site.key)).reminders).toEqual(['Get a drink of water.']);
  await page.getByRole('button', { name: /^Count things/ }).click();
  for (let i = 1; i <= 5; i++) { await expect(page.getByText(`Card ${i} of 5`)).toBeVisible(); await type(page, await answer(page)); }
  await expect(page.locator('main')).toContainText('Get a drink of water.');
  await page.getByRole('button', { name: 'Stop for today' }).click(); await menu(page, 'Break reminders'); await water.click();
  await expect.poll(async () => (await saved(page, site.key)).reminders).toEqual([]);
});

test('a two-column sum shows which step you are on', async ({ page, site }) => {
  await site.open(page); await page.getByRole('button', { name: 'Solve It With Me' }).click();
  for (const d of '14') await page.locator(`[data-do="num"][data-n="${d}"]`).click(); await page.getByRole('button', { name: 'Second number' }).click(); await page.locator('[data-do="num"][data-n="7"]').click(); await page.getByRole('button', { name: 'Start' }).click();
  const here = page.locator('.steps [aria-current="step"]'); await expect(here).toContainText('Ones'); await expect(here).toContainText('You are here');
  await type(page, 11); await expect(here).toContainText('Tens');
});

/* ---------- Carried over from the template's tests ---------- */
test('a reminder typed in an earlier version is kept, shown as words, and can be removed', async ({ page, site }) => {
  const nasty = '<img src=x onerror="document.title=1">';
  await site.open(page, { [site.key]: JSON.stringify({ ...Model_fresh, place: null, reminders: [nasty] }) }); await menu(page, 'Break reminders');
  await expect(page.locator('#ksheet li span[data-private]')).toHaveText(nasty); await expect(page.locator('#ksheet img')).toHaveCount(0); await expect(page).toHaveTitle(site.app.name);
  await page.getByRole('button', { name: 'Stand up and stretch.' }).click(); expect((await saved(page, site.key)).reminders).toEqual([nasty, 'Stand up and stretch.']);
  await page.getByRole('button', { name: /^Remove/ }).click(); expect((await saved(page, site.key)).reminders).toEqual(['Stand up and stretch.']);
});

test('the walkthrough can be opened again from Help', async ({ page, site }) => {
  await site.open(page); await page.getByRole('button', { name: 'Help' }).click(); await page.getByRole('button', { name: 'Show me around' }).click(); await expect(page.locator('#sheet-title')).toHaveText('Show me around'); await expect(page.locator('#ksheet .step h3')).toHaveText('Welcome');
});

test('help can be searched', async ({ page, site }) => {
  await site.open(page); await page.getByRole('button', { name: 'Help' }).click();
  await page.getByRole('searchbox').fill('signal'); await expect(page.locator('#hl h3').first()).toBeVisible(); await expect(page.locator('#hl')).not.toContainText('Tester checklist');
  await page.getByRole('searchbox').fill('zebra'); await expect(page.getByText('Nothing found. Try a different word.')).toBeVisible(); await page.getByRole('searchbox').fill(''); await expect(page.locator('#hl details').first()).toBeVisible();
});

test('colors, light and dark, contrast and text size are remembered', async ({ page, site }) => {
  await site.open(page); await menu(page, 'Colors and text size');
  for (const name of ['Fantastic', 'Dark', 'Largest']) await page.getByRole('radio', { name, exact: true }).check(); await page.getByRole('checkbox', { name: 'High contrast' }).check(); await page.getByRole('button', { name: 'Done' }).click();
  await page.reload(); const html = page.locator('html');
  for (const [name, value] of Object.entries({ look: 'fantastic', mode: 'dark', text: 'xxl', contrast: 'high' })) await expect(html).toHaveAttribute(`data-${name}`, value);
  expect(await html.evaluate(e => getComputedStyle(e).backgroundColor)).toBe('rgb(0, 0, 0)');
});

test('"Match my phone" follows the phone', async ({ page, site }) => {
  await site.open(page); const color = () => page.locator('html').evaluate(e => getComputedStyle(e).backgroundColor); await page.emulateMedia({ colorScheme: 'light' }); const light = await color(); await page.emulateMedia({ colorScheme: 'dark' }); expect(await color()).not.toBe(light);
});

test('feedback is off: nothing can be sent, and nothing is stored to send later', async ({ page, site }) => {
  test.skip(!!site.app.inbox, 'This app has feedback turned on.');
  await site.open(page); await menu(page, 'Feedback'); await expect(page.locator('#ksheet')).toContainText('Feedback isn’t set up'); await expect(page.locator('#ksheet form')).toHaveCount(0);
  expect(await page.evaluate(() => Kit.queue({ comment: 'x' }))).toBe(false); expect(await page.evaluate(() => Kit.sendBox())).toBe(0); expect(await page.evaluate(id => localStorage.getItem(`${id}.outbox`), site.app.id)).toBeNull();
});

test('About this app gives credit in the right order', async ({ page, site }) => { await site.open(page); await menu(page, 'About this app'); await expect(page.locator('#ksheet dt')).toHaveText(['Jim Perry', 'Claude']); });

test('a card can be worked from the keyboard', async ({ page, site }) => {
  await site.open(page, fives); await page.getByRole('button', { name: /^Count forward/ }).focus(); await page.keyboard.press('Enter');
  for (const d of String(await answer(page))) { await page.locator(`.keys [data-n="${d}"]`).focus(); await page.keyboard.press('Enter'); }
  await page.getByRole('button', { name: 'Check' }).focus(); await page.keyboard.press('Enter'); await expect(page.getByRole('button', { name: 'Next' })).toBeFocused(); await page.keyboard.press('Enter'); await expect(page.getByText('Card 2 of 5')).toBeVisible();
  await page.getByRole('button', { name: 'Menu', exact: true }).focus(); await page.keyboard.press('Enter'); await expect(page.locator('#sheet-title')).toBeFocused();
  await page.keyboard.press('Escape'); await expect(page.locator('#ksheet')).toBeHidden(); await expect(page.getByRole('button', { name: 'Menu', exact: true })).toBeFocused();
});

test('it can be used by touch', async ({ page, site, hasTouch }) => {
  test.skip(!hasTouch, 'Only on phone sizes.');
  await site.open(page, fives); await page.getByRole('button', { name: /^Count forward/ }).tap();
  for (const d of String(await answer(page))) await page.locator(`.keys [data-n="${d}"]`).tap();
  await page.getByRole('button', { name: 'Check' }).tap(); await page.getByRole('button', { name: 'Next' }).tap(); await expect(page.getByText('Card 2 of 5')).toBeVisible();
  await page.getByRole('button', { name: 'Menu', exact: true }).tap(); await expect(page.locator('#ksheet')).toBeVisible(); await page.touchscreen.tap(20, 20); await expect(page.locator('#ksheet')).toBeHidden();
});

const blocks = page => page.locator('.blocks button');
// Some cards have only one block, which can't show a wrong tap or a different order. So these tests start on a card with at least three.
const openThings = async (page, site, mode) => {
  await site.open(page, fives);
  await page.evaluate(guide => { let seed = 0; while (Model.cards(1, seed)[0].answer < 3) seed++; localStorage.setItem(`${APP.id}.data`, JSON.stringify({ ...Model.fresh(), mode: guide ? 'guide' : 'try', place: { level: 1, seed, at: 0, again: null, size: 5, max: 0 } })); }, mode === 'Guide me');
  await page.reload(); await page.locator('[data-do="resume"]').click();
};

test('Guide me: only the shaded block counts, and the shade moves along', async ({ page, site }) => {
  await openThings(page, site, 'Guide me'); const n = await answer(page);
  await expect(page.locator('.blocks .next')).toHaveCount(1); await expect(blocks(page).nth(0)).toHaveClass('next');
  await blocks(page).nth(n - 1).click(); // a block that isn't shaded
  await expect(page.locator('.blocks .lit')).toHaveCount(0); await expect(page.locator('.note')).toHaveText('Tap the shaded block.');
  await blocks(page).nth(0).click(); await expect(blocks(page).nth(0)).toHaveText('1'); await expect(blocks(page).nth(1)).toHaveClass('next'); await expect(page.locator('.note')).not.toHaveText('Tap the shaded block.');
  for (let i = 1; i < n; i++) await blocks(page).nth(i).click();
  await expect(page.locator('.blocks .lit')).toHaveCount(n); await expect(page.locator('.blocks .next')).toHaveCount(0);
});

test('Let me try: any order, and each number lands on the block that was tapped', async ({ page, site }) => {
  await openThings(page, site, 'Let me try'); const n = await answer(page);
  await expect(page.locator('.blocks .next')).toHaveCount(0);
  await blocks(page).nth(n - 1).click(); await expect(blocks(page).nth(n - 1)).toHaveText('1'); await expect(blocks(page).nth(0)).toHaveText('');
  await blocks(page).nth(0).click(); await expect(blocks(page).nth(0)).toHaveText('2');
  await blocks(page).nth(n - 1).click(); await expect(blocks(page).nth(n - 1)).toHaveText('1'); await expect(page.locator('.blocks .lit')).toHaveCount(2); // never counted twice
});

test('Count with me fills the blocks nobody has counted yet, then starts over', async ({ page, site }) => {
  await openThings(page, site, 'Let me try'); const n = await answer(page), go = page.getByRole('button', { name: 'Count with me' });
  await blocks(page).nth(n - 1).click(); await go.click(); await expect(blocks(page).nth(0)).toHaveText('2');
  for (let i = 2; i < n; i++) await go.click(); await expect(page.locator('.blocks .lit')).toHaveCount(n);
  await go.click(); await expect(page.locator('.blocks .lit')).toHaveCount(1); await expect(blocks(page).nth(0)).toHaveText('1');
});
