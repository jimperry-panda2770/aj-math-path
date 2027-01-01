'use strict';
// The picture for feedback never shows private details. Everything here is made up.
const { test, expect, saved } = require('./site.js'), { withInbox } = require('./inbox.js'), { watch, picture } = require('./private.js');
const fs = require('node:fs'), path = require('node:path');
const SECRETS = ['Zelda Quimby', '987 Marmalade Lane', '$482.17', 'DUCK42', 'zelda@example.com'], PHOTO = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const none = (got, where) => { for (const s of SECRETS) for (const word of s.split(' ')) expect(got.words, `${where}: ${word}`).not.toContain(word); expect(got.photos, `${where}: photos`).toBe(0); expect(got.shot, `${where}: a picture was made`).toMatch(/^data:image\/jpeg/); };
const covered = site => site.edit('version.js', "  pictures: 'open',\n", '');
async function start(page, site) { covered(site); await watch(page); const got = await withInbox(site); await site.open(page); // This app has no box for typing words, so the private details are put on the screen the way a mistake would: unmarked.
  await page.evaluate(all => { for (const s of all) { const p = document.createElement('p'); p.textContent = s; document.querySelector('#main').append(p); } }, SECRETS); return got; }

// Every action that opens a screen, with words that should show. A new action has to be added to one of these two lists, or this test fails.
const SCREENS = { menu: 'Menu', help: 'Help', walk: 'Welcome', privacy: 'Privacy', backups: 'Backup', look: 'Colors and text size', reminders: 'Break reminders', setsize: 'Cards in a set', range: 'Number range', credits: 'About this app', news: 'What’s new', install: 'Put it on your phone', share: 'Share this app', erase: '', setaside: '', tasks: '', vote: '', beta: '', betanew: '' };
const NOT_SCREENS = ['read', 'block', 'feedback', 'close', 'askyes', 'grown', 'sharelink', 'installnow', 'apps', 'later', 'reload', 'update', 'check', 'taskdone', 'tasklater', 'saveraw', 'backup', 'bringback', 'walkstep', 'walkall', 'pickrange', 'betagood', 'betabad', 'mode', 'topic', 'pick', 'solve', 'box', 'op', 'num', 'wipe', 'gosolve', 'level', 'resume', 'again', 'home', 'key', 'erase1', 'hear', 'coins', 'next', 'pickremind', 'pickset', 'count', 'countone', 'showme', 'checkit', 'voice', 'feel', 'easier', 'warmup', 'remind', 'unremind'];

test('no screen shows a made-up private detail in the picture', async ({ page, site }) => {
  test.setTimeout(90000); await start(page, site); const list = await picture(page); none(list, 'Home'); expect(list.words).toContain('Counting');
  const names = await page.evaluate(() => Object.keys(Kit.ACTIONS)); expect(names.filter(n => !(n in SCREENS) && !NOT_SCREENS.includes(n)), 'screens that nobody added to this test').toEqual([]);
  for (const [name, words] of Object.entries(SCREENS)) {
    if (!names.includes(name)) continue; await page.evaluate(n => Kit.ACTIONS[n](), name); await page.waitForTimeout(60); const got = await picture(page); none(got, name); if (words) expect(got.words, name).toContain(words); await page.evaluate(() => { for (const d of document.querySelectorAll('dialog[open]')) d.close(); });
  }
  await page.waitForTimeout(500); await page.evaluate(() => { Working.off(); for (const d of document.querySelectorAll('dialog[open]')) d.close(); }); await page.evaluate(() => Kit.ask('Delete this?', 'Zelda Quimby', 'Delete', () => {})); await expect(page.locator('#ksheet')).toContainText('Zelda Quimby'); none(await picture(page), 'Delete this?'); // a question that names what is typed
});

test('a card shows in the picture, with the numbers typed on it', async ({ page, site }) => {
  await watch(page); await withInbox(site); await site.open(page); await page.locator('[data-do="level"][data-level="2"]').click(); for (const d of ['8', '6', '4']) await page.locator(`[data-do="key"][data-n="${d}"]`).click();
  const got = await picture(page); for (const words of ['Count forward', '864', 'Card 1 of']) expect(got.words).toContain(words);
});

test('a new sheet is covered until it says it is safe, and private parts stay covered inside it', async ({ page, site }) => {
  await start(page, site); const sheet = (safe, extra = '') => page.evaluate(([s, x, html]) => { Kit.open('DUCK42', html + x); if (s) Kit.allSafe(); }, [safe, extra, `<p>Zelda Quimby</p><img src="${PHOTO}" width="40" height="40"><svg width="40" height="40" viewBox="0 0 4 4"><path d="M0 0h4v4H0z"/></svg><label class="field">Name<input value="987 Marmalade Lane"></label><div contenteditable>$482.17</div>`]);
  await sheet(false); none(await picture(page), 'covered'); await page.evaluate(() => Kit.open('Plain', '<p>zelda@example.com</p>')); none(await picture(page), 'after a safe sheet');
  await sheet(true, '<p data-private>zelda@example.com</p>'); const open = await picture(page); expect(open.words).toContain('DUCK42'); expect(open.words).toContain('Zelda Quimby'); expect(open.photos).toBe(1); for (const s of ['987 Marmalade Lane', '$482.17', 'zelda@example.com']) expect(open.words).not.toContain(s);
  await page.evaluate(() => Kit.open('Plain', '<p>Zelda Quimby</p>')); none(await picture(page), 'the next sheet starts covered');
});

test('an app that shows nothing private can leave the picture open, and closed sections stay out', async ({ page, site }) => {
  covered(site); site.edit('version.js', 'self.APP = {\n', "self.APP = {\n  pictures: 'open', leaveOut: '.quiet',\n"); await watch(page); await withInbox(site); await site.open(page); await page.evaluate(all => { for (const t of all) { const p = document.createElement('p'); p.textContent = t; document.querySelector('#main').append(p); } }, SECRETS); await page.evaluate(() => Kit.open('Open', '<p>Shown words</p><p data-private>DUCK42</p><p class="quiet">Left out</p><details><summary>More</summary><p>Tucked away</p></details>')); const got = await picture(page);
  expect(got.words).toContain('Zelda Quimby'); expect(got.words).toContain('Shown words'); for (const s of ['DUCK42', 'Left out', 'Tucked away']) expect(got.words.replace(/^.*?Shown words/, '')).not.toContain(s);
  await page.evaluate(() => Kit.ACTIONS.feedback()); await expect(page.locator('#kfeed .shot')).not.toContainText('covered');
});

test('the form explains the picture, and sends it only when ticked', async ({ page, site }, info) => {
  const got = await start(page, site); await page.locator('header [aria-label=Feedback]').click(); const form = page.locator('#kfeed'); await expect(form).toContainText('Words and photos are covered.'); await expect(form).toContainText('Add the picture only if it helps show what you’re telling us about.'); await expect(form.getByRole('checkbox', { name: /Add this picture/ })).not.toBeChecked();
  const size = await form.locator('.thumb').boundingBox(); expect(Math.min(size.width, size.height), 'the small picture is big enough for a finger').toBeGreaterThanOrEqual(44);
  const src = await form.locator('.thumb img').getAttribute('src'); fs.writeFileSync(path.join(info.outputDir, '..', `picture-${info.project.name}.jpg`), Buffer.from(src.split(',')[1], 'base64'));
  await page.getByRole('textbox', { name: 'Comment' }).fill('Look at this'); await form.getByRole('checkbox', { name: /Add this picture/ }).check(); await page.getByRole('button', { name: 'Send', exact: true }).click(); await expect.poll(() => got.length).toBe(1); expect(got[0].picture).toBe(src); expect(src.length).toBeLessThanOrEqual(45000); await expect.poll(() => saved(page, `${site.app.id}.outbox`)).toEqual([]); // emptied a moment after the answer comes back
});

test('the picture has the page’s own background, not black', async ({ page, site }) => {
  await start(page, site); const got = await picture(page); const [r, g, b] = await page.evaluate(async src => { const i = new Image(); i.src = src; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const pen = c.getContext('2d'); pen.drawImage(i, 0, 0); return [...pen.getImageData(Math.round(i.width / 2), i.height - 4, 1, 1).data]; }, got.shot); expect(Math.min(r, g, b)).toBeGreaterThan(200);
});

test('drawings are cut to their outline, as on the page', async ({ page, site }) => {
  await start(page, site); await page.evaluate(() => { const d = document.createElement('div'); d.dataset.safe = ''; d.style = 'position:fixed;inset:0;z-index:9;background:#fff'; d.innerHTML = '<svg width="200" height="200" viewBox="0 0 100 100"><clipPath id="round"><circle cx="50" cy="50" r="40"/></clipPath><g clip-path="url(#round)"><path d="M0 0H100V100H0Z" fill="#ff0000"/></g></svg>'; document.body.append(d); });
  const got = await picture(page), at = (x, y) => page.evaluate(async ([src, x, y]) => { const i = new Image(); i.src = src; await i.decode(); const c = document.createElement('canvas'), k = i.width / innerWidth; c.width = i.width; c.height = i.height; const pen = c.getContext('2d'); pen.drawImage(i, 0, 0); return [...pen.getImageData(Math.round(x * k), Math.round(y * k), 1, 1).data]; }, [got.shot, x, y]);
  const middle = await at(100, 100), corner = await at(8, 8); expect(middle[0]).toBeGreaterThan(200); expect(middle[1]).toBeLessThan(80); expect(Math.min(...corner)).toBeGreaterThan(200);
});

test('without snapshot.js there is no picture', async ({ page, site }) => {
  site.edit('index.html', '<script src="snapshot.js"></script>\n', ''); await withInbox(site); await site.open(page); await page.locator('header [aria-label=Feedback]').click(); await expect(page.locator('#kfeed .stars')).toBeVisible(); await expect(page.locator('#kfeed .shot')).toHaveCount(0);
});

/* The colors in the picture at some places on the page. */
const colors = (page, shot, places) => page.evaluate(async ([src, all]) => { const i = new Image(); i.src = src; await i.decode(); const c = document.createElement('canvas'), k = i.width / innerWidth; c.width = i.width; c.height = i.height; const pen = c.getContext('2d'); pen.drawImage(i, 0, 0); return all.map(([x, y]) => [...pen.getImageData(Math.round(x * k), Math.round(y * k), 1, 1).data].slice(0, 3)); }, [shot, places]);
const close = (got, want, where) => got.forEach((v, i) => expect(Math.abs(v - want[i]), `${where}: ${got} should be near ${want}`).toBeLessThan(45));
const board = (page, html, safe = true) => page.evaluate(([inside, ok]) => { document.querySelector('#board')?.remove(); const d = document.createElement('div'); d.id = 'board'; if (ok) d.dataset.safe = ''; d.style = 'position:fixed;inset:0;z-index:9;background:#fff;color:#000;color-scheme:light'; d.innerHTML = inside; for (const e of d.querySelectorAll('[data-css]')) e.style.cssText = e.dataset.css; document.body.append(d); }, [html, safe]);
const at = (x, y, w, h, more) => `position:absolute;margin:0;left:${x}px;top:${y}px;width:${w}px;height:${h}px;${more}`;

test('colors that blend or change partway are painted, as on the page', async ({ page, site }) => {
  await start(page, site);
  await board(page, `<i data-css="${at(20, 20, 200, 40, 'background:linear-gradient(90deg, #ff0000 50%, #0000ff 0)')}"></i><i data-css="${at(20, 80, 200, 40, 'background:linear-gradient(90deg, #ff0000 0 25%, #00aa00 0 75%, #0000ff 0)')}"></i><i data-css="${at(20, 140, 40, 200, 'background:linear-gradient(#ffffff, #000000)')}"></i><i data-css="${at(100, 140, 100, 100, 'background:linear-gradient(to left, #0000ff 20px, #ff0000 20px)')}"></i>
    <i data-css="${at(20, 360, 100, 40, 'background:radial-gradient(#ff0000, #0000ff) #00aa00')}"></i><i data-css="${at(140, 360, 100, 40, `background:url(${PHOTO}) #00aa00`)}"></i>`);
  const { shot } = await picture(page), [half, rest, first, middle, last, top, low, left, right, round, photo] = await colors(page, shot, [[60, 40], [180, 40], [40, 100], [120, 100], [200, 100], [40, 150], [40, 330], [140, 190], [193, 190], [70, 380], [190, 380]]);
  close(half, [255, 0, 0], 'first half'); close(rest, [0, 0, 255], 'second half'); close(first, [255, 0, 0], 'first quarter'); close(middle, [0, 170, 0], 'middle'); close(last, [0, 0, 255], 'last quarter'); close(top, [242, 242, 242], 'top of a blend'); close(low, [13, 13, 13], 'bottom of a blend'); close(left, [255, 0, 0], 'left'); close(right, [0, 0, 255], 'right');
  close(round, [0, 170, 0], 'a kind it can’t paint keeps its plain color'); close(photo, [0, 170, 0], 'a photo is never painted');
});

test('the theme colors show in the picture of Colors and text size', async ({ page, site }) => {
  await start(page, site); await page.evaluate(() => Kit.ACTIONS.look()); await page.waitForTimeout(60);
  const places = await page.evaluate(() => [...document.querySelectorAll('#ksheet .looks i')].flatMap(i => { const r = i.getBoundingClientRect(); return [[r.left + r.width * .25, r.top + r.height / 2], [r.right - 5, r.top + r.height / 2]]; })); expect(places.length).toBeGreaterThanOrEqual(4);
  const got = await colors(page, (await picture(page)).shot, places); for (let i = 0; i < got.length; i += 2) expect(Math.hypot(...got[i].map((v, n) => v - got[i + 1][n])), `theme ${i / 2 + 1} has two colors`).toBeGreaterThan(60);
});

test('checkboxes and round choices show, and whether they are ticked only in a safe part', async ({ page, site }) => {
  await start(page, site); const boxes = `<input type="checkbox" checked data-css="${at(20, 20, 40, 40, 'accent-color:#0000cc')}"><input type="checkbox" data-css="${at(80, 20, 40, 40, 'accent-color:#0000cc')}"><input type="radio" checked data-css="${at(20, 80, 40, 40, 'accent-color:#0000cc')}"><input type="radio" data-css="${at(80, 80, 40, 40, 'accent-color:#0000cc')}">`;
  const see = async () => { const { shot } = await picture(page); const dark = await page.evaluate(async src => { const i = new Image(); i.src = src; await i.decode(); const c = document.createElement('canvas'), k = i.width / innerWidth; c.width = i.width; c.height = i.height; const pen = c.getContext('2d'); pen.drawImage(i, 0, 0); return [[20, 20], [80, 20], [20, 80], [80, 80]].map(([x, y]) => { const d = pen.getImageData(Math.round(x * k), Math.round(y * k), Math.round(40 * k), Math.round(40 * k)).data; let ink = 0, blue = 0; for (let n = 0; n < d.length; n += 4) { if (Math.min(d[n], d[n + 1], d[n + 2]) < 190) ink++; if (d[n + 2] > 150 && d[n] < 110 && d[n + 1] < 110) blue++; } return [ink, blue]; }); }, shot); return dark; };
  await board(page, boxes); let [box, empty, dot, ring] = await see(); for (const [ink] of [box, empty, dot, ring]) expect(ink, 'the outline shows').toBeGreaterThan(20); expect(box[1]).toBeGreaterThan(200); expect(dot[1]).toBeGreaterThan(60); expect(empty[1]).toBeLessThan(10); expect(ring[1]).toBeLessThan(10);
  await board(page, boxes, false); [box, empty, dot, ring] = await see(); for (const [ink, blue] of [box, empty, dot, ring]) { expect(ink, 'the outline shows').toBeGreaterThan(20); expect(blue, 'a tick could be private').toBeLessThan(10); }
  const ticked = [box, empty, dot, ring]; await board(page, boxes.replaceAll(' checked', ''), false); expect(await see(), 'ticked and not ticked look exactly the same').toEqual(ticked);
});

test('a reminder typed in an earlier version stays covered, and ready-made ones show', async ({ page, site }) => {
  await watch(page); await withInbox(site);
  await site.open(page, { [site.key]: JSON.stringify({ schema: 6, set: 5, mode: 'guide', voice: false, done: Object.fromEntries(Array.from({ length: 18 }, (_, i) => [i + 1, 0])), place: null, reminders: ['Zelda Quimby'] }) });
  await page.evaluate(() => Kit.ACTIONS.reminders()); await expect(page.locator('#ksheet .reminders li')).toContainText('Zelda Quimby');
  const got = await picture(page); expect(got.words).toContain('Get a drink of water.'); expect(got.words).not.toContain('Zelda');
  await page.keyboard.press('Escape'); await page.getByRole('button', { name: /^Count things/ }).click();
  for (let i = 1; i <= 5; i++) { const n = await page.locator('.blocks button').count(); for (const d of String(n)) await page.locator(`[data-do="key"][data-n="${d}"]`).click(); await page.getByRole('button', { name: 'Check' }).click(); await page.getByRole('button', { name: 'Next' }).click(); }
  await expect(page.locator('#main')).toContainText('Zelda Quimby'); const rest = await picture(page); expect(rest.words).toContain('Set finished'); expect(rest.words).not.toContain('Zelda');
});
