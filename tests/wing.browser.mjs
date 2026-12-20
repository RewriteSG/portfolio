import assert from 'node:assert/strict';
const { chromium } = await import(process.env.JOURNEY_PLAYWRIGHT_MODULE || 'playwright');
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  for (const [width, height, state] of [
    [1280, 800, 'interactive'], [390, 844, 'interactive'], [320, 844], [390, 844], [760, 1024],
    [761, 1024], [844, 390], [1920, 1080], [390, 844, 'offline-js']
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      reducedMotion: state === 'interactive' ? 'no-preference' : 'reduce',
      javaScriptEnabled: state !== 'offline-js'
    });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', msg => { if (['warning', 'error'].includes(msg.type())) console.log(msg.text()); });
    await page.goto(new URL('/wing/', process.env.JOURNEY_BASE_URL || 'http://127.0.0.1:4186/').href);
    await page.waitForLoadState('networkidle');
    await page.evaluate(() => document.fonts.ready);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    console.log(width, height, state || 'static', overflow, await page.locator('.body > canvas').count());
    assert.equal(overflow, 0);
    assert.deepEqual(errors, []);
    if (process.env.OUT) await page.screenshot({ path: process.env.OUT + '/' + width + (state || '') + '.png', animations: 'disabled' });
    if (state === 'interactive') {
      await page.mouse.move(width - 2, 305);
      await page.waitForSelector('.live canvas', { timeout: 3000 });
      assert.equal(await page.locator('.row').count(), 3);
      const start = await page.locator('.actor, .wing i').evaluateAll(nodes =>
        nodes.map(node => node.style.transform));
      for (const [x, y] of [[20, 30], [width - 30, 30], [20, 700], [width - 45, 550]]) {
        await page.mouse.move(x, y);
        await page.waitForTimeout(180);
        const error = await page.evaluate(([x, y]) => {
          const rect = document.querySelector('.actor').getBoundingClientRect();
          const dx = x - rect.left - rect.width / 2;
          const dy = y - rect.top - rect.height / 2;
          const m = new DOMMatrix(getComputedStyle(document.querySelector('.gun')).transform);
          return 1 - (m.a * dx + m.b * dy) / Math.hypot(dx, dy);
        }, [x, y]);
        assert.ok(error < .0001, String(error));
      }
      const end = await page.locator('.actor, .wing i').evaluateAll(nodes =>
        nodes.map(node => node.style.transform));
      assert.ok(end.every((value, i) => value !== start[i]));
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
      assert.equal(await page.locator('.ring').evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(239, 246, 246)');
      await page.mouse.move(2, height - 2);
      for (const axis of ['x', 'y']) {
        const label = page.locator('.guides .' + axis);
        const value = axis === 'x' ? 2 : height - 2;
        assert.equal(await label.innerText(), axis.toUpperCase() + ' ' + String(value).padStart(4, '0'));
        const rect = await label.boundingBox();
        assert.ok(rect.x >= 0 && rect.y >= 0 && rect.x + rect.width <= width && rect.y + rect.height <= height);
      }
      await page.waitForTimeout(3300);
      await page.mouse.move(35, 165);
      await page.waitForTimeout(3300);
      await page.mouse.move(width - 45, 165);
      await page.waitForTimeout(220);
      if (process.env.OUT) await page.screenshot({ path: process.env.OUT + '/flow' + width + '.png' });
      // Sample the middle of the trail, away from the settling cursor.
      const center = () => page.locator('.smoke').evaluate(el => {
        const w = Math.floor(el.width / 3);
        const pixels = el.getContext('2d').getImageData(w, 0, w, el.height).data;
        // Compare sections independently because opposite swirls can cancel out.
        const totals = [0, 0, 0], sums = [0, 0, 0];
        for (let i = 3; i < pixels.length; i += 4) {
          const section = Math.floor((i % (4 * w)) * 3 / (4 * w));
          totals[section] += pixels[i];
          sums[section] += pixels[i] * Math.floor(i / (4 * w));
        }
        return sums.map((sum, i) => sum / totals[i]);
      });
      const first = await center();
      await page.waitForTimeout(300);
      const second = await center();
      console.log('Resting pointer, smoke center', first, second);
      assert.ok(first.some((value, i) => Math.abs(value - second[i]) > .25));
      await page.waitForTimeout(2850);
      assert.ok(await page.locator('.smoke').evaluate(el =>
        el.getContext('2d').getImageData(0, 0, el.width, el.height).data.every(value => !value)));
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.waitForSelector('.body > canvas', { state: 'detached' });
    }
    assert.equal(await page.locator('.body > canvas').count(), 0);
    assert.ok(await page.locator('.body img').isVisible());
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}
