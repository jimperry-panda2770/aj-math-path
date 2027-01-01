'use strict';
// Coin pictures are photos: no placeholder note, and only the penny looks copper.
const { test, expect } = require('./site.js');

test('only the penny looks copper', async ({ page, site }) => {
  await site.open(page);
  const color = await page.evaluate(async () => Object.fromEntries(await Promise.all(['penny', 'nickel', 'dime', 'quarter'].flatMap(c => ['front', 'back'].map(async side => {
    const img = new Image(); img.src = `coin-${c}-${side}.png`; await img.decode();
    const at = document.createElement('canvas'); at.width = img.width; at.height = img.height; const g = at.getContext('2d'); g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, at.width, at.height).data; let sum = 0, n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 250) { sum += d[i] - d[i + 2]; n++; } // how much more red than blue
    return [`${c}-${side}`, sum / n];
  })))));
  for (const [name, warm] of Object.entries(color)) name.startsWith('penny') ? expect(warm, name).toBeGreaterThan(60) : expect(warm, name).toBeLessThan(20);
});
