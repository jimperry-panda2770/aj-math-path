'use strict';
// The music note in the top bar: reading cards by itself, on or off.
const { fives, test, expect, saved, menu } = require('./site.js');

// The test browser has no voices, so this stands in for a device that has one and keeps what was said.
const withVoice = page => page.addInitScript(() => { self.said = []; const fake = { getVoices: () => [{ name: 'Own', lang: 'en-US', localService: true, default: true }], speak: u => { self.said.push(u.text); setTimeout(() => u.onend?.()); }, cancel() {}, addEventListener() {} }; Object.defineProperty(self, 'speechSynthesis', { value: fake }); self.SpeechSynthesisUtterance = function Words(text) { this.text = text; }; });
const note = page => page.locator('header.top [data-do="voice"]');

test('the music note turns reading on and off, is remembered, and the menu agrees', async ({ page, site }) => {
  await withVoice(page); await site.open(page, fives); await expect(note(page)).toHaveAttribute('aria-pressed', 'true'); await expect(note(page).locator('path')).toHaveCount(1);
  await note(page).click(); await expect(note(page)).toHaveAttribute('aria-pressed', 'false'); await expect(note(page)).toBeFocused(); await expect(page.locator('#ktoast')).toContainText('no longer read');
  expect((await saved(page, site.key)).voice).toBe(false);
  await page.reload(); await expect(note(page)).toHaveAttribute('aria-pressed', 'false');
  await page.evaluate(() => { self.said.length = 0; }); await page.getByRole('button', { name: /^Count forward/ }).click(); await expect(page.getByText('Card 1 of 5')).toBeVisible(); expect(await page.evaluate(() => self.said.length)).toBe(0);
  await menu(page, 'Read cards by itself: Off'); await expect(note(page)).toHaveAttribute('aria-pressed', 'true');
});

test('tapping the music note keeps the card and what was typed', async ({ page, site }) => {
  await withVoice(page); await site.open(page, fives); await page.getByRole('button', { name: /^Count forward/ }).click(); await page.locator('.keys [data-n="7"]').click();
  await note(page).click(); await expect(page.locator('output.answer')).toHaveText('7'); await expect(page.getByText('Card 1 of 5')).toBeVisible();
});

test('a device with no voice says so, and nothing changes', async ({ page, site }) => {
  await site.open(page); await expect(note(page)).toBeVisible(); await note(page).click();
  await expect(page.locator('#ktoast')).toContainText('no voice'); expect((await saved(page, site.key))?.voice ?? true).toBe(true);
});

test('if the device won’t save, the music note stays as it was', async ({ page, site }) => {
  await withVoice(page); await site.open(page); await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('Full', 'QuotaExceededError'); }; });
  await note(page).click(); await expect(page.locator('#ktoast')).toContainText('wouldn’t save'); await expect(note(page)).toHaveAttribute('aria-pressed', 'true');
});
