import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const { chromium } = await import(process.env.JOURNEY_PLAYWRIGHT_MODULE || 'playwright');
const mime = { html:'text/html', css:'text/css', js:'text/javascript', json:'application/json', svg:'image/svg+xml', woff2:'font/woff2' };
const server = createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname;
  try {
    if (!/^\/(wing-2|assets\/journey-v2)\/[\w./-]*$/.test(path)) throw Error();
    const file = path === '/wing-2/' ? path + 'index.html' : path;
    res.setHeader('Content-Type', mime[file.split('.').at(-1)] || 'application/octet-stream');
    res.end(await readFile(new URL('..' + file, import.meta.url)));
  } catch {
    res.writeHead(404).end();
  }
});
const browser = await chromium.launch({ channel:'chrome', args:['--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
try {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const url = 'http://127.0.0.1:' + server.address().port + '/wing-2/';
  for (const width of [1440, 768, 390, 320]) {
    const page = await browser.newPage({viewport:{width,height:880}, reducedMotion:width === 1440 ? 'no-preference' : 'reduce'});
    page.setDefaultTimeout(6000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(url);
    await page.waitForSelector('.row');
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await page.locator('.row').count(),3);
    assert.equal(await page.locator('.feature').count(),3);
    assert.equal(await page.locator('h1').textContent(), 'Muhammad Hazwan Bin Ismail');
    assert.equal(await page.locator('#links a').count(),5);
    if (width !== 1440) assert.equal(await page.locator('.glyph').count(),0);
    await page.locator('#mode').click();
    assert.equal(await page.locator('body').getAttribute('data-mode'),'Posterized');
    await page.locator('nav a').nth(1).click();
    await page.waitForFunction(() => Math.abs(document.querySelector('#projects').getBoundingClientRect().top - document.querySelector('header').offsetHeight) < 2);
    const row = page.locator('.row').nth(1);
    if (width > 760) {
      await row.hover();
      await page.waitForSelector('#float.show canvas');
    }
    await row.focus();
    await page.keyboard.press('Enter');
    await page.waitForSelector('dialog[open]');
    assert.equal(await page.locator('#title').innerText(), 'Ascension');
    assert.equal(await page.evaluate(() => Math.max(...[document.documentElement,document.querySelector('dialog'),document.querySelector('header')].map(el=>el.scrollWidth-el.clientWidth))),0);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.activeElement.matches('.row'));
    await page.route('**/ascension.json', route => route.abort(), {times:1});
    await page.reload();
    await page.locator('#projects .notice button').click();
    await page.waitForSelector('#list .row:nth-child(3)');
    await page.route('**/settings.json', async route => {
      const data = await (await route.fetch()).json();
      data.copy.hero.name = 'New <name>';
      data.copy.metadata.title = 'New title';
      data.appearance.colors.text = '#ff0088';
      data.featured = [];
      await route.fulfill({json:data});
    });
    await page.reload();
    await page.waitForSelector('.row');
    assert.equal(await page.title(),'New title');
    assert.equal(await page.locator('h1').textContent(),'New <name> Bin Ismail');
    assert.equal(await page.locator('.feature').count(),0);
    assert.equal(await page.locator('body').evaluate(el=>getComputedStyle(el).color),'rgb(255, 0, 136)');
    assert.deepEqual(errors,[]);
    console.log(width,'passed');
    await page.close();
  }
} finally {
  await browser.close();
  server.close();
}
