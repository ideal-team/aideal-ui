import { openComponentChecks } from './test-site.mjs';
import assert from 'node:assert/strict';
import { waitForVirtualLayout } from './virtual-layout.mjs';
import { reviewContrast } from './review-contrast.mjs';

// Exercise the rows after measurement, including items initially outside the window.
export async function checkMeasuredRows(page) {
  await openComponentChecks(page);
  const values = [];
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 840 });
    const region = page.getByRole('list', { name: '异常记录', exact: true });
    await region.waitFor();
    for (const theme of ['dark', 'light']) {
      if ((await page.locator('.lib-site').getAttribute('data-ai-mode')) !== theme) {
        await page.getByRole('button', { name: '切换明暗主题', exact: true }).click();
      }
      await page.locator('.lib-site[data-ai-mode="' + theme + '"]').waitFor();
      await region.evaluate((el) => {
        el.scrollTop = 0;
      });
      await waitForVirtualLayout(page);
      for (let index = 0; index <= 10; index++) {
        const target =
          '.ai-virtual[aria-label="异常记录"] > [role="presentation"] > [aria-posinset="' +
          (index + 1) +
          '"]';
        const row = page.locator(target);
        await row.evaluate((el) => {
          el.parentElement.parentElement.scrollTop = el.offsetTop;
        });
        await waitForVirtualLayout(page);
        const { delta, overlaps, text } = await row.evaluate((el) => {
          const list = el.parentElement.parentElement;
          const rect = el.getBoundingClientRect();
          const adjacent = el.nextElementSibling?.getBoundingClientRect();
          return {
            delta: rect.top - list.getBoundingClientRect().top - list.clientTop,
            overlaps: adjacent && rect.bottom > adjacent.top + 0.5,
            text: el.textContent,
          };
        });
        assert.equal(parseInt(text), index);
        assert(Math.abs(delta) <= 1, 'Unexpected row offset ' + delta);
        assert.equal(overlaps, false);
        const sample = { target: [target + ' > div'] };
        await reviewContrast(page, [{ id: 'color-contrast', nodes: [sample] }]);
        assert(sample.review.passed, JSON.stringify(sample));
        values.push(sample.review.ratio);
      }
    }
  }
  console.log(
    'Measured list:',
    values.length,
    'aligned rows, minimum contrast',
    Math.min(...values).toFixed(2),
  );
}
