import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';

const chrome = existsSync('/Applications/Google Chrome.app') ? 'chrome' : undefined;
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || (process.env.CI ? undefined : chrome),
});
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 850 },
    reducedMotion: 'no-preference',
  });
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route(/^https?:/, (route) => route.abort());
  await page.goto(pathToFileURL('docs-dist/index.html').href + '#/api/BorderBeam');
  const example = page.locator('.lib-live');
  const host = example.locator('.ai-border-beam-host');
  const layers = host.locator(':scope > .ai-border-beam');
  await layers.first().waitFor();
  assert.equal(await layers.count(), 2);
  const style = () =>
    layers.first().evaluate((el) => {
      const layer = getComputedStyle(el);
      const moving = getComputedStyle(el, '::before');
      return {
        offset: moving.offsetDistance,
        play: moving.animationPlayState,
        line: layer.paddingTop,
        radius: layer.borderTopLeftRadius,
        hit: layer.pointerEvents,
        path: moving.offsetPath,
        animations: el.getAnimations({ subtree: true }).length,
      };
    });
  const start = await style();
  assert.equal(start.hit, 'none');
  assert.equal(start.path, 'border-box');
  assert.equal(start.play, 'running');
  assert.equal(start.line, '3px');
  await page.waitForFunction((initial) => {
    const layer = document.querySelector('.lib-live .ai-border-beam');
    return layer && getComputedStyle(layer, '::before').offsetDistance !== initial;
  }, start.offset);
  await host.evaluate((el) => {
    el.style.borderRadius = '24px';
  });
  assert.equal((await style()).radius, '24px');

  // Check the physical hit target inside the top border, not just the button's center.
  await host.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  const box = await host.boundingBox();
  assert.ok(box);
  await page.mouse.click(box.x + box.width / 2, box.y + 2);
  await example.getByText('已复核', { exact: true }).waitFor();
  assert.equal(await layers.count(), 0);
  await page.keyboard.press('Tab');
  await page.keyboard.press('Shift+Tab');
  assert(
    await host.evaluate((el) => el === document.activeElement && el.matches(':focus-visible')),
  );
  await page.keyboard.press('Enter');
  await example.getByText('等待复核', { exact: true }).waitFor();
  assert.equal(await layers.count(), 2);
  assert(
    await host.evaluate((el) => {
      const css = getComputedStyle(el);
      return (
        el === document.activeElement &&
        parseFloat(css.outlineWidth) >= 2 &&
        parseFloat(css.outlineOffset) >= 2
      );
    }),
  );

  await example.getByRole('button', { name: '暂停光束' }).click();
  const twoFrames = () =>
    page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    );
  await twoFrames();
  const paused = await style();
  assert.equal(paused.play, 'paused');
  await twoFrames();
  assert.equal((await style()).offset, paused.offset);
  await example.getByRole('button', { name: '继续光束' }).click();
  assert.equal((await style()).play, 'running');
  for (const media of [
    { reducedMotion: 'reduce' },
    { reducedMotion: 'no-preference', forcedColors: 'active' },
  ]) {
    await page.emulateMedia(media);
    await layers.first().waitFor({ state: 'hidden' });
    assert.equal((await style()).animations, 0);
    assert(await host.isVisible());
  }
  assert.deepEqual(errors, []);
  console.log(
    'BorderBeam verified movement, shape, pointer, keyboard, pause and media preferences',
  );
} finally {
  await browser.close();
}
