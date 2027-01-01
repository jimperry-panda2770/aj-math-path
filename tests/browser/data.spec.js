'use strict';
// People's saved information, in a real browser. tests/unit/data.test.js covers many more failures.
const fs = require('node:fs'), { test, expect, saved, menu, answerCard, done } = require('./site.js'), samples = require('../unit/samples.js');
const pick = async (page, name, text) => page.locator('#pick').setInputFiles({ name, mimeType: 'application/json', buffer: Buffer.from(text) });

test('progress saved in shape 1 is upgraded, keeps its place, and the original is kept', async ({ page, site }) => {
  await site.open(page, { [site.key]: samples[1] }); await expect(page.locator('#ktoast')).toContainText('updated for this version'); await expect(page.locator('[data-do="resume"]')).toContainText('Count forward, card 4');
  expect(await page.evaluate(key => localStorage.getItem(Object.keys(localStorage).find(x => x.startsWith(`${key}.copy.`))), site.key)).toBe(samples[1]);
  await page.reload(); expect(await saved(page, site.key)).toEqual({ ...JSON.parse(samples[5]), reminders: [] });
});

test('damaged information is explained, can be saved as a file, and is never overwritten', async ({ page, site }) => {
  const bad = '{"schema":5,"mode":"gui'; await site.open(page, { [site.key]: bad }); await expect(page.getByRole('heading', { name: 'Your progress needs attention' })).toBeVisible();
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save a copy of what’s here' }).click()]); expect(fs.readFileSync(await file.path(), 'utf8')).toBe(bad);
  expect(await page.evaluate(k => localStorage.getItem(k), site.key)).toBe(bad);
  await page.getByRole('button', { name: 'Start fresh' }).click(); await page.locator('#ksheet').getByRole('button', { name: 'Start fresh' }).click(); await answerCard(page); expect(done(await saved(page, site.key))).toBe(1);
  expect(await page.evaluate(b => Object.values(localStorage).includes(b), bad)).toBe(true);
});

test('information from a newer version is left alone', async ({ page, site }) => {
  const newer = '{"schema":99,"done":{}}'; await site.open(page, { [site.key]: newer }); await expect(page.getByRole('heading', { name: 'This app needs an update' })).toBeVisible(); await expect(page.getByRole('button', { name: 'Start fresh' })).toHaveCount(0); expect(await page.evaluate(k => localStorage.getItem(k), site.key)).toBe(newer);
});

test('a backup file can be saved, brought back, and undone', async ({ page, site }) => {
  await site.open(page, { [site.key]: samples[5] }); await menu(page, 'Backup'); const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save a backup file' }).click()]);
  expect(file.suggestedFilename()).toMatch(/^[\w-]+-backup-\d{4}-\d\d-\d\d\.json$/); const text = fs.readFileSync(await file.path(), 'utf8'); expect(JSON.parse(text).data).toEqual(JSON.parse(samples[5]));
  await answerCard(page); await page.getByRole('button', { name: 'Stop for now' }).click(); const later = await saved(page, site.key); expect(later).not.toEqual(JSON.parse(samples[5]));
  await menu(page, 'Backup'); await pick(page, 'backup.json', text); await expect(page.locator('#ksheet')).toContainText('It has 9 cards done'); expect(await saved(page, site.key)).toEqual(later);
  await page.getByRole('button', { name: 'Bring it back' }).click(); await expect(page.locator('[data-do="resume"]')).toContainText('card 4'); expect(await saved(page, site.key)).toEqual(JSON.parse(samples[5]));
  await menu(page, 'Backup'); await page.getByRole('button', { name: /^Bring back the copy/ }).first().click(); await page.getByRole('button', { name: 'Bring it back' }).click(); await expect(page.locator('[data-do="resume"]')).toContainText('card 5'); expect(await saved(page, site.key)).toEqual(later);
});

test('bad backup files are explained, and nothing changes', async ({ page, site }) => {
  await site.open(page, { [site.key]: samples[5] }); const good = await page.evaluate(() => { const d = Data.create(Model); return d.backup(d.load().state); });
  for (const [text, why] of [[good.slice(0, 300), 'damaged or incomplete'], ['', 'empty'], ['{"a":1}', 'isn’t a backup file'], [good.replace('"mode": "try"', '"mode": "guide"'), 'changed or damaged'], [good.replace('"schema": 5', '"schema": 9'), 'newer version'], [good.replace(/"app": "[^"]+"/, '"app": "x"'), 'different app']]) {
    await menu(page, 'Backup'); await pick(page, 'bad.json', text); await expect(page.locator('dialog.working p')).toContainText(why); await page.getByRole('button', { name: 'OK', exact: true }).click(); await page.locator('#ksheet').getByRole('button', { name: 'Close' }).click(); expect(await saved(page, site.key)).toEqual(JSON.parse(samples[5]));
  }
});

test('two open windows stay in step', async ({ page, context, site }) => {
  await site.open(page); const other = await context.newPage(); await other.goto(site.url); await answerCard(other);
  await expect(page.locator('[data-do="resume"]')).toContainText('card 2'); await answerCard(page); await expect(other.locator('[data-do="resume"]')).toContainText('card 3'); expect(done(await saved(page, site.key))).toBe(2);
});

test('a full phone is reported, and the saved progress stays as it was', async ({ page, site }) => {
  await site.open(page); await answerCard(page); const before = await page.evaluate(k => localStorage.getItem(k), site.key); await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('Full', 'QuotaExceededError'); }; });
  await answerCard(page); await expect(page.locator('#ktoast')).toContainText('wouldn’t save'); expect(await page.evaluate(k => localStorage.getItem(k), site.key)).toBe(before);
});

test('erasing asks first, and only removes this app’s information', async ({ page, site }) => {
  await site.open(page, { [site.key]: samples[5], 'another-app.data': 'keep me' }); await menu(page, 'Backup'); await page.getByRole('button', { name: 'Erase everything' }).click(); await page.getByRole('button', { name: 'Cancel' }).click(); expect(done(await saved(page, site.key))).toBe(9);
  await menu(page, 'Backup'); await page.getByRole('button', { name: 'Erase everything' }).click(); await page.locator('#ksheet').getByRole('button', { name: 'Erase everything' }).click(); await expect(page.locator('[data-do="resume"]')).toHaveCount(0);
  expect(await page.evaluate(k => [localStorage.getItem(k), localStorage.getItem('another-app.data')], site.key)).toEqual([null, 'keep me']);
});

for (const old of [2, 3, 4]) test(`progress saved in shape ${old} is upgraded in the browser, and the original is kept`, async ({ page, site }) => {
  await site.open(page, { [site.key]: samples[old] }); await expect(page.locator('#ktoast')).toContainText('updated for this version'); await expect(page.locator('[data-do="resume"]')).toContainText('card 4');
  expect(await page.evaluate(key => localStorage.getItem(Object.keys(localStorage).find(x => x.startsWith(`${key}.copy.`))), site.key)).toBe(samples[old]);
  expect(done(await saved(page, site.key))).toBe(9);
});

test('a full phone keeps a typed reminder in the box, and does not add or remove one', async ({ page, site }) => {
  await site.open(page); await menu(page, 'Break reminders'); const box = page.getByRole('textbox', { name: 'New reminder' }), add = page.getByRole('button', { name: 'Add reminder' });
  await box.fill('Saved one'); await add.click(); await expect(page.locator('#ksheet li')).toHaveCount(1);
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('Full', 'QuotaExceededError'); }; });
  await box.fill('Not saved'); await add.click(); await expect(page.locator('#ktoast')).toContainText('wouldn’t save'); await expect(page.locator('#ksheet li')).toHaveCount(1); await expect(box).toHaveValue('Not saved');
  await page.locator('#ksheet li button').click(); await expect(page.locator('#ksheet li')).toHaveCount(1);
});
