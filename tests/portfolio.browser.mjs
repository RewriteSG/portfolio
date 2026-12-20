import assert from 'node:assert/strict';
const { chromium } = await import(process.env.JOURNEY_PLAYWRIGHT_MODULE || 'playwright');
const browser = await chromium.launch({channel: 'chrome', args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try {
  for (const width of [1280,390,320,519,520,521,699,700,760,761,844,899,900,901,1920]) {
    const touch = width === 390;
    const height = [699,700,844].includes(width) ? 390 : width === 1920 ? 1080 : width < 600 ? 844 : 800;
    const page = await browser.newPage({viewport: {width,height}, hasTouch: touch,
      reducedMotion: touch || width === 1280 ? 'no-preference' : 'reduce'});
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    const capture = async name => {
      if (process.env.OUT) await page.screenshot({path: process.env.OUT + '/' + name + width + '.png',animations:'disabled'});
    };
    await page.goto(new URL('/wing/', process.env.JOURNEY_BASE_URL || 'http://127.0.0.1:4186/').href);
    await page.waitForSelector('.row');
    await page.evaluate(() => document.fonts.ready);
    const check = async () => {
      assert.deepEqual(errors, []);
      const overflow = await page.evaluate(() => Math.max(...[document.documentElement,...document.querySelectorAll('dialog[open],header')].map(el=>el.scrollWidth-el.clientWidth)));
      assert.equal(overflow, 0, 'Overflow at ' + width);
    };
    await check();
    assert.equal(await page.locator('#sound').getAttribute('aria-pressed'), 'false');
    await page.locator('#mode').click();
    assert.equal(await page.locator('body').getAttribute('data-mode'),'Posterized');
    await check();
    await page.locator('#mode').click();
    assert.equal(await page.locator('body').getAttribute('data-mode'),'Voxelized');
    if (width !== 1280 && !touch) {
      await page.waitForSelector('.still-effect canvas[width=\"36\"]');
      assert.ok(await page.locator('.still-effect canvas').evaluate(el => el.getContext('2d').getImageData(18,18,1,1).data[3] > 0));
    }
    await capture('mode');
    await page.locator('#mode').click();
    assert.equal(await page.locator('.feature').count(), 3);
    if (touch || width === 1280) {
      const sample = fraction => page.evaluate(async fraction => {
        scrollTo({top: innerHeight * fraction, behavior:'instant'});
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        return document.querySelector('.actor').getBoundingClientRect().top;
      }, fraction);
      const middle = await sample(.23);
      assert.ok(await sample(.62) < 0);
      assert.ok(Math.abs(await sample(.23) - middle) < 1);
      await sample(0);
    }
    if (width === 1280) {
      await page.locator('#sound').click();
      assert.equal(await page.locator('#sound').getAttribute('aria-pressed'),'true');
      await page.locator('#sound').click();
    }
    await page.locator('nav a').first().click();
    await page.waitForFunction(() => Math.abs(document.querySelector('#showcase').getBoundingClientRect().top - document.querySelector('header').offsetHeight) < 2);
    await capture('gallery');
    await page.locator('nav a').nth(1).click();
    await page.waitForFunction(() => Math.abs(document.querySelector('#projects').getBoundingClientRect().top - document.querySelector('header').offsetHeight) < 2);
    await capture('projects');
    const row = page.locator('.row').nth(1);
    await row.evaluate(el => el.scrollIntoView({block:'center',behavior:'instant'}));
    if (width > 760) {
      await row.hover();
      await page.waitForSelector('#float.show canvas');
      if (width === 1280) await capture('hover');
    }
    const before = await page.evaluate(() => scrollY);
    if (touch) await row.tap();
    else await row.click();
    await page.waitForSelector('dialog[open]');
    assert.equal(await page.locator('#title').innerText(), 'Ascension');
    await check();
    await capture('detail');
    if (touch) await page.locator('#close').tap();
    else await page.keyboard.press('Escape');
    await page.waitForTimeout(120);
    const after = await page.evaluate(() => scrollY);
    assert.ok(Math.abs(before-after)<3, 'Scroll changed ' + width + ' ' + before + ' to ' + after);
    await page.locator('#about').evaluate(el => el.scrollIntoView({behavior:'instant'}));
    await check();
    await capture('about');
    assert.ok(await page.locator('#object canvas').isVisible());
    assert.equal(await page.locator('#links a').count(),1);
    console.log(width,'passed');
    await page.close();
  }
} finally { await browser.close(); }
