'use strict';
const { test, expect, menu, saved } = require('./site.js');
const state = reminders => JSON.stringify({ schema: 6, mode: 'guide', voice: false, done: Object.fromEntries(Array.from({ length: 18 }, (_, i) => [i + 1, 0])), set: 15, place: null, reminders });
test('the breaks that always take turns are listed, and snack is not offered', async ({ page, site }) => {
  await site.open(page); await menu(page, 'Break reminders');
  await expect(page.locator('#ksheet .always li')).toHaveCount(4);
  await expect(page.locator('#ksheet .always')).toContainText('Stretch your arms and shoulders.');
  await expect(page.getByRole('button', { name: 'Have a snack.' })).toHaveCount(0);
});
test('someone who had chosen snack is told, and nothing is removed until they say so', async ({ page, site }) => {
  await site.open(page, { [site.key]: state(['Have a snack.', 'Stand up and stretch.']) }); await menu(page, 'Break reminders');
  await expect(page.locator('#ksheet')).toContainText('no longer shows');
  await expect(page.locator('#ksheet')).not.toContainText('Ones you typed before');
  expect((await saved(page, site.key)).reminders).toHaveLength(2);
  await page.getByRole('button', { name: 'OK, remove it' }).click();
  await expect.poll(async () => (await saved(page, site.key)).reminders).toEqual(['Stand up and stretch.']);
});
