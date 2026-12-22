import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const { chromium } = await import(process.env.JOURNEY_PLAYWRIGHT_MODULE || 'playwright');

function playerOnRange() {
  const canvas = document.querySelector('#object canvas');
  const [red, green, blue, alpha] = canvas.getContext('2d').getImageData(
    canvas.width * .1, canvas.height * .75, 1, 1
  ).data;
  return document.querySelector('.flight').hidden &&
    red === 255 && green === 132 && blue === 107 && alpha === 255;
}

const mime = { mp4:'video/mp4', jpg:'image/jpeg', html:'text/html', css:'text/css', js:'text/javascript', json:'application/json', svg:'image/svg+xml', woff2:'font/woff2' };
const server = createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname;
  try {
    if (!/^\/(?:[\w.-]+|assets\/[\w./-]+)?$/.test(path)) throw Error();
    const file = path === '/' ? path + 'index.html' : path;
    res.setHeader('Content-Type', mime[file.split('.').at(-1)] || 'application/octet-stream');
    const contents = await readFile(new URL('..' + file, import.meta.url));
    if (file === '/settings.json') {
      const json = JSON.parse(contents);
      // Exercise the original single-game and placeholder scenarios independently of the live catalog.
      if (!req.url.includes('catalog=live')) {
        json.projects = ['squarefall.json', 'ascension.json', 'overdrive.json'];
        json.featured = ['squarefall.json'];
      }
      json.scroll = { ...json.scroll, wheelMultiplier: .8 };
      res.end(JSON.stringify(json));
    } else {
      res.end(contents);
    }
  } catch {
    res.writeHead(404).end();
  }
});
const browser = await chromium.launch({ channel:'chrome', args:['--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
try {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const url = 'http://127.0.0.1:' + server.address().port + '/';
  const custom = await browser.newPage({ viewport: { width: 390, height: 800 } });
  await custom.route('**/settings.json', async route => {
    const response = await route.fetch();
    const json = await response.json();
    json.scroll = { wheelMultiplier: .5, wheelGlideMs: 120, transitionDistance: 1.5 };
    await route.fulfill({ response, json });
  });
  await custom.goto(url);
  await custom.waitForSelector('#home.camera-route');
  assert.equal(await custom.locator('#home').evaluate(el => getComputedStyle(el).marginBottom), '792px');
  await custom.mouse.wheel(0, 120);
  await custom.waitForFunction(() => scrollY === 60, null, { timeout: 5000 });
  await custom.evaluate(() => scrollTo(0, 0));
  await custom.mouse.wheel(0, 20);
  await custom.waitForFunction(() => scrollY === 10);
  await custom.unroute('**/settings.json');
  await custom.route('**/settings.json', async route => {
    const response = await route.fetch();
    const json = await response.json();
    json.scroll = { wheelMultiplier: 0 };
    await route.fulfill({ response, json });
  });
  await custom.reload();
  await custom.waitForSelector('#home.camera-route');
  await custom.evaluate(() => scrollTo(0, 0));
  await custom.waitForFunction(() => scrollY === 0);
  await custom.mouse.wheel(0, 120);
  await custom.mouse.wheel(0, 20);
  await custom.waitForTimeout(450);
  assert.equal(await custom.evaluate(() => scrollY), 0);
  await custom.close();
  console.log('Custom scroll distance and wheel multiplier passed');
  for (const width of [1440, 768, 390, 320]) {
    const page = await browser.newPage({viewport:{width,height:880}, reducedMotion:width === 1440 ? 'no-preference' : 'reduce'});
    page.setDefaultTimeout(6000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(url);
    await page.waitForSelector('.feature');
    await page.evaluate(() => document.fonts.ready);
    assert.ok(await page.locator('.scroll').evaluate(link => {
      const button = link.getBoundingClientRect();
      return button.bottom <= innerHeight && button.top >= document.querySelector('#home p').getBoundingClientRect().bottom;
    }));
    // Each boundary should dissolve into the next surface in either motion mode.
    const edges = await page.locator('.pixel-edge').evaluateAll(canvases => canvases.map(canvas => {
      const context = canvas.getContext('2d');
      const pixel = y => Array.from(context.getImageData(0, y, 1, 1).data);
      return [pixel(0), pixel(canvas.height - 1)];
    }));
    const indigo = [32, 36, 74, 255];
    const ivory = [255, 247, 233, 255];
    assert.deepEqual(edges, [[indigo, ivory], [ivory, indigo], [indigo, ivory]]);
    // A static font declared as 100–900 still reports different computed weights.
    // Measure the same glyphs at each weight to catch that regression.
    const ink = await page.evaluate(async () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      const totals = [];
      for (const weight of [400, 620, 680, 900]) {
        const font = weight + ' 42px Raleway';
        const faces = await document.fonts.load(font, 'Hazwan');
        if (!faces.length) throw Error('Missing Raleway face');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.font = font;
        ctx.fillText('Hazwan', 0, 60);
        const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        let alpha = 0;
        for (let i = 3; i < pixels.length; i += 4) alpha += pixels[i];
        totals.push(alpha);
      }
      return totals;
    });
    console.log(width, 'Raleway coverage', ink);
    assert.ok(ink.every((value, i) => value > (ink[i - 1] ?? 0)));
    assert.equal(await page.locator('.feature').count(), 1);
    const feature = page.getByRole('button', { name: /^Amalgation View case study →$/ });
    assert.equal(await feature.count(), 1);
    assert.ok(await feature.evaluate(el => document.getElementById(el.getAttribute('aria-describedby')) === el.querySelector('.summary')));
    assert.equal(await page.locator('#projects').isVisible(), false);
    assert.equal(await page.locator('nav a[href="#projects"]').isVisible(), false);
    assert.equal(await page.locator('#links a').getAttribute('href'), 'https://github.com/RewriteSG');
    assert.match(await page.locator('.feature video').getAttribute('poster'), /amalgation-editor.jpg$/);
    // Wheel and fine input share interpolation; zoom stays native.
    const wheel = (deltaY, ctrlKey = false) => page.evaluate(([deltaY, ctrlKey]) =>
      document.body.dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY, ctrlKey })),
      [deltaY, ctrlKey]);
    assert.equal(await wheel(5), false);
    await page.waitForFunction(() => scrollY === 4);
    await page.evaluate(() => scrollTo(0, 0));
    assert.equal(await wheel(120, true), true);
    assert.equal(await wheel(120), false);
    if (width === 1440) {
      await page.waitForFunction(() => scrollY > 0 && scrollY < 96);
      await page.waitForFunction(() => scrollY === 96);
      await page.evaluate(() => scrollTo(0, 0));
      const trace = await page.evaluate(async () => {
        const step = deltaY => document.body.dispatchEvent(new WheelEvent('wheel',
          { bubbles: true, cancelable: true, deltaY }));
        const positions = [];
        step(60);
        for (let i = 0; i < 50; i++) {
          await new Promise(requestAnimationFrame);
          if (i === 3 || i === 6) step(60);
          positions.push(scrollY);
        }
        return positions;
      });
      assert.ok(new Set(trace.filter(y => y > 0 && y < 144)).size >= 5, JSON.stringify(trace));
      assert.ok(trace.every((y, i) => !i || y >= trace[i - 1]), JSON.stringify(trace));
      await page.waitForFunction(() => scrollY === 144);
      await page.evaluate(() => scrollTo(0, 96));
      await page.evaluate(() => {
        const step = deltaY => document.body.dispatchEvent(new WheelEvent('wheel',
          { bubbles: true, cancelable: true, deltaY }));
        step(120);
        step(-120);
      });
      await page.waitForFunction(() => scrollY === 0);
    }
    if (width === 1440) {
      await page.evaluate(() => scrollTo(0, innerHeight * .6));
      await page.waitForSelector('.tracking-flight .flight span');
      const pilot = page.locator('.flight span');
      const closeup = await pilot.boundingBox();
      assert.ok(closeup.width > 0 && closeup.width <= 150 && closeup.x > 0 && closeup.y > 80);
      assert.equal(await pilot.locator('i').evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(255, 132, 107)');
      await page.evaluate(() => scrollTo(0, 0));
      await page.waitForSelector('.flight', {state: 'hidden'});
    }
    await page.locator('.scroll').click();
    await page.waitForFunction(() => Math.abs(document.querySelector('#showcase').getBoundingClientRect().top - document.querySelector('header').offsetHeight) < 2);
    if (width === 1440) {
      await page.waitForSelector('#gallery canvas[data-wave]');
      await page.waitForFunction(() => {
        const canvas = document.querySelector('#gallery .encounter');
        return !canvas.style.filter && canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data.some(Boolean);
      });
      await page.waitForFunction(() => document.querySelector('.feature video').currentTime > 0);
    } else {
      assert.ok(await page.locator('.feature video').evaluate(async video => {
        const still = new Image();
        still.src = video.poster;
        await still.decode();
        return video.paused && still.naturalWidth > 0;
      }));
    }
    if (width === 390) {
      await page.route('**/amalgation-highlight.mp4', route => route.abort(), { times: 1 });
    }
    const clip = await page.locator('.feature video').elementHandle();
    if (width === 1440) {
      await page.waitForFunction(() => document.querySelector('.feature video').currentTime >= 4);
    }
    const galleryY = await page.evaluate(() => scrollY);
    const beforeOpen = await clip.evaluate(video => video.currentTime);
    await page.locator('.feature').click();
    assert.ok(await clip.evaluate(video => video === document.querySelector('#player video')));
    if (width === 1440) {
      await page.waitForFunction(() => !document.querySelector('#player video').paused);
      assert.ok(await clip.evaluate(video => video.currentTime) >= beforeOpen);
    }
    assert.equal(await page.locator('#title').innerText(), 'Amalgation');
    assert.equal(await page.locator('#built p').count(), 3);
    assert.equal(await page.locator('#built h3').count(), 3);
    assert.equal(await page.locator('#built code').innerText(), 'GetComponentInChildren');
    assert.ok(await page.locator('#built-heading').isHidden());
    assert.equal(await page.locator('#actions a').count(), 2);
    assert.equal(await page.locator('#actions a').first().getAttribute('href'), 'assets/Recording-2026-12-20-171605.mp4');
    if (width === 390) {
      await page.waitForSelector('#recover');
      assert.equal(await page.getByRole('button', { name: 'Retry', exact: true }).count(), 1);
      await page.locator('#recover').press('Enter');
      await page.waitForFunction(() => document.querySelector('#player video').currentTime > 0);
      assert.ok(await page.locator('#recover').isHidden());
      assert.ok(await clip.evaluate(video => document.activeElement === video && video.controls));
    }
    assert.match(await page.locator('.credit').innerText(), /Body editor/);
    for (const [step, time] of [['Select', 4.4], ['Align', 6.4], ['Attach', 8.4]]) {
      await page.getByRole('button', { name: step, exact: true }).click();
      await page.waitForFunction(t => {
        const frame = document.querySelector('.closeup');
        return frame && !frame.seeking && Math.abs(frame.currentTime - t) < .1 && frame.videoWidth;
      }, time);
      assert.equal(await page.locator('.stages [aria-pressed=true]').innerText(), step);
      assert.ok(await clip.evaluate(video => video.paused && video.hidden));
    }
    await page.locator('#resume').click();
    await page.waitForFunction(() => !document.querySelector('#player video').paused);
    assert.ok(await clip.evaluate(video => !video.hidden));
    await page.getByRole('button', { name: 'Pause clip' }).click();
    assert.ok(await clip.evaluate(video => video.paused));
    const pausedAt = await clip.evaluate(video => video.currentTime);
    await page.goBack();
    await page.waitForSelector('.feature video');
    assert.ok(await clip.evaluate(video => video.paused));
    await page.goForward();
    await page.waitForSelector('dialog[open] #player video');
    assert.ok(await clip.evaluate((video, time) => video.paused && video.currentTime === time, pausedAt));
    await page.getByRole('button', { name: 'Play clip' }).click();
    await page.getByRole('button', { name: 'Align', exact: true }).click();
    await page.waitForSelector('.closeup');
    await page.locator('dialog').evaluate(el => el.scrollTop = el.scrollHeight);
    const player = await page.locator('#player').boundingBox();
    assert.ok(player.y >= 0 && player.y + player.height <= page.viewportSize().height);
    assert.ok(await page.locator('#actions').evaluate(el => el.getBoundingClientRect().bottom <= innerHeight));
    assert.equal(new URL(page.url()).hash, '#case/amalgation');
    const reading = await page.locator('dialog').evaluate(el => el.scrollTop);
    await page.goBack();
    await page.waitForFunction(() => !document.querySelector('dialog').open &&
      document.activeElement.matches('.feature'));
    assert.ok(Math.abs(await page.evaluate(() => scrollY) - galleryY) < 2);
    await page.goForward();
    await page.waitForSelector('dialog[open] .closeup');
    assert.equal(await page.locator('.stages [aria-pressed=true]').innerText(), 'Align');
    assert.ok(Math.abs(await page.locator('dialog').evaluate(el => el.scrollTop) - reading) < 2);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.activeElement.matches('.feature') &&
      document.querySelector('.feature video') !== null);
    assert.ok(await clip.evaluate(video => video === document.querySelector('.feature video') &&
      !video.controls && video.muted));
    assert.equal(await page.locator('.brand svg, #mode').count(), 0);
    assert.equal(await page.locator('.brand').innerText(), 'Hazwan');
    assert.equal(await page.locator('#sound').count(), 1);

    // Follow the same character in either scroll direction. Still mode keeps the range usable.
    const flight = page.locator('.flight');
    const midRoute = await page.evaluate(() => {
      const top = id => document.getElementById(id).getBoundingClientRect().top + scrollY;
      return (top('showcase') + top('about')) / 2 - document.querySelector('header').offsetHeight;
    });
    await page.evaluate(y => scrollTo(0, y), midRoute);
    await flight.waitFor({ state: width === 1440 ? 'visible' : 'hidden' });
    assert.equal(await flight.evaluate(el => getComputedStyle(el).pointerEvents), 'none');
    await page.locator('nav a[href="#about"]').click();
    await page.waitForFunction(() => Math.abs(document.querySelector('#about').getBoundingClientRect().top - document.querySelector('header').offsetHeight) < 2);
    const rangeReady = () => page.waitForFunction(playerOnRange);
    await rangeReady();
    if (width === 1440) {
      await page.evaluate(y => scrollTo(0, y), midRoute);
      await flight.waitFor({ state: 'visible' });
      await page.locator('#about').evaluate(el => el.scrollIntoView());
      await rangeReady();
    }
    let hits = 0;
    for (const [flash, knockback, result] of [[true,true,'flash + knockback'], [true,false,'flash'], [false,true,'knockback'], [false,false,'no effects']]) {
      await page.locator('#flash').setChecked(flash);
      await page.locator('#knockback').setChecked(knockback);
      await page.locator('#fire').click();
      await page.waitForSelector('#fire:not([aria-disabled])');
      assert.equal(await page.locator('#hits').innerText(), 'Hit ' + ++hits + ' · ' + result);
    }
    await page.locator('#aim').press('End');
    await page.locator('#fire').click();
    await page.waitForSelector('#fire:not([aria-disabled])');
    assert.match(await page.locator('#hits').innerText(), /^Miss 1/);
    assert.equal(await page.locator('#score').innerText(), 'Shots 5 · Hits 4 · Misses 1');
    assert.equal(await page.locator('#angle').innerText(), '18°');
    if (width === 1440) {
      await page.locator('nav a[href="#contact"]').click();
      await page.waitForSelector('#links canvas[data-wave]');
      await flight.waitFor({ state: 'hidden' });
      await page.locator('footer a').click();
      await page.waitForSelector('.tracking-flight .flight');
      await page.waitForFunction(() => scrollY === 0 && document.querySelector('.flight').hidden);
      assert.ok(await page.locator('.wing').isVisible());
    }
    await page.goto(url + '?entry#about');
    await page.waitForSelector('.feature');
    await page.waitForFunction(() => Math.abs(document.querySelector('#about').getBoundingClientRect().top -
      document.querySelector('header').offsetHeight) < 2);
    await rangeReady();
    await page.goto(url + '?shared#case/amalgation');
    await page.waitForSelector('dialog[open]');
    await page.reload();
    await page.waitForSelector('dialog[open]');
    await page.locator('#close').click();
    await page.waitForFunction(() => document.activeElement.matches('.feature') && !document.querySelector('dialog').open);
    assert.equal(new URL(page.url()).hash, '#showcase');
    // Exercise the archive and sample labels with all editor examples enabled.
    await page.route('**/settings.json', async route => {
      const data = await (await route.fetch()).json();
      data.showPlaceholders = true;
      data.featured = data.projects;
      await route.fulfill({ json: data });
    });
    await page.reload();
    await page.waitForSelector('.row');
    assert.equal(await page.locator('.row').count(),3);
    assert.match(await page.locator('.row').nth(1).innerText(), /Placeholder/);
    assert.equal(await page.locator('.feature').count(),3);
    assert.equal(await page.locator('h1').textContent(), 'Muhammad Hazwan Bin Ismail');
    assert.equal(await page.locator('#links a').count(),1);
    if (width !== 1440) assert.equal(await page.locator('.glyph').count(),0);
    await page.locator('nav a').nth(1).click();
    await page.waitForFunction(() => Math.abs(document.querySelector('#projects').getBoundingClientRect().top - document.querySelector('header').offsetHeight) < 2);
    const row = page.locator('.row').nth(1);
    if (width > 760) {
      await row.hover();
      assert.equal(await page.locator('#float.show').count(), 0);
      assert.ok(await row.locator('.media canvas').isVisible());
    }
    await row.focus();
    await page.keyboard.press('Enter');
    await page.waitForSelector('dialog[open]');
    assert.equal(await page.locator('#title').innerText(), 'Ascension');
    assert.ok(await page.locator('#attachment').isHidden());
    assert.equal(await page.locator('#built p').count(), 1);
    assert.ok(await page.locator('#built-heading').isVisible());
    assert.equal(await page.evaluate(() => Math.max(...[document.documentElement,document.querySelector('dialog'),document.querySelector('header')].map(el=>el.scrollWidth-el.clientWidth))),0);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.activeElement.matches('.row'));
    await page.route('**/ascension.json', route => route.abort(), {times:1});
    await page.reload();
    await page.waitForSelector('#projects .notice button');
    await page.locator('nav a[href="#projects"]').click();
    await page.waitForFunction(() => Math.abs(document.querySelector('#projects').getBoundingClientRect().top - document.querySelector('header').offsetHeight) < 2);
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
  // The gallery can fail before the modal ever takes ownership of the video.
  const landscape = await browser.newPage({viewport: {width: 568, height: 320}, isMobile: true, hasTouch: true});
  landscape.setDefaultTimeout(8000);
  await landscape.route('**/amalgation-highlight.mp4', route => route.abort(), {times: 1});
  await landscape.goto(url);
  await landscape.waitForSelector('.feature');
  await landscape.evaluate(() => document.fonts.ready);
  assert.ok(await landscape.locator('.scroll').evaluate(link =>
    link.getBoundingClientRect().bottom <= innerHeight &&
    link.getBoundingClientRect().top >= document.querySelector('#home p').getBoundingClientRect().bottom));
  await landscape.locator('.scroll').click();
  await landscape.waitForSelector('.feature .media-error');
  await landscape.locator('.feature').click();
  await landscape.getByRole('button', {name: 'Retry', exact: true}).press('Enter');
  await landscape.waitForFunction(() => document.querySelector('#player video').currentTime > 0);
  assert.ok(await landscape.locator('#player video').evaluate(video => video.controls && document.activeElement === video));
  await landscape.keyboard.press('Escape');
  await landscape.waitForSelector('dialog', {state:'hidden'});
  await landscape.locator('nav a[href="#contact"]').click();
  await landscape.waitForFunction(() => Math.abs(document.querySelector('#contact').getBoundingClientRect().top -
    document.querySelector('header').offsetHeight) < 2 && !document.body.classList.contains('tracking-flight'));
  assert.ok(await landscape.locator('#links a').evaluate(el => el.getBoundingClientRect().bottom <= innerHeight));
  await landscape.setViewportSize({width:390,height:844});
  await landscape.locator('#about').evaluate(el => el.scrollIntoView());
  await landscape.waitForFunction(playerOnRange);
  await landscape.evaluate(() => scrollBy(0, -innerHeight * .4));
  await landscape.waitForSelector('.flight span');
  await landscape.emulateMedia({reducedMotion:'reduce'});
  await landscape.waitForFunction(() => document.querySelector('.flight').hidden);
  await landscape.close();
  console.log('Landscape, gallery retry, phone landing and motion preference passed');
  for (const width of [1440, 390]) {
    const catalog = await browser.newPage({ viewport: { width, height: 844 }, reducedMotion: 'reduce' });
    await catalog.route('**/settings.json', async route => {
      await route.fulfill({ response: await route.fetch({ url: url + 'settings.json?catalog=live' }) });
    });
    await catalog.goto(url + '#projects');
    await catalog.waitForSelector('.row:nth-child(7)');
    assert.equal(await catalog.locator('.row').count(), 7);
    assert.equal(await catalog.locator('.feature').count(), 2);
    for (const project of ['hazone', 'lkyta', 'project-m', 'quicc-maff-tower-defense', 'plunderer', 'to-fall']) {
      await catalog.locator(`.row[data-project="${project}.json"]`).click();
      await catalog.waitForSelector('dialog[open]');
      assert.ok(await catalog.locator('#player :is(video,img)').count());
      await catalog.locator('#project-gallery summary').click();
      assert.ok(await catalog.locator('#project-photos a').count() > 0);
      assert.ok(await catalog.locator('#project-gallery').evaluate(el => el.open));
      await catalog.keyboard.press('Escape');
      await catalog.waitForSelector('dialog', { state: 'hidden' });
    }
    await catalog.close();
    console.log(width, 'live project catalog passed');
  }
} finally {
  await browser.close();
  server.close();
}
