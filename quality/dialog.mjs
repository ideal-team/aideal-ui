import { withPage, refundPage, focusIs } from './browser.mjs'
import assert from 'node:assert/strict'

await withPage(async page => {
  for (const broken of [false, true]) {
    await refundPage(page)
    await page.evaluate(leak => { window.closeBoth = leak }, broken)
    await page.getByRole('button', { name: '预览退款' }).click()
    await page.getByRole('button', { name: '核对门店' }).click()
    assert.equal(await page.locator('dialog:modal').count(), 2)
    await page.keyboard.press('Escape')
    await page.getByRole('dialog', { name: '门店资料' }).waitFor({ state: 'detached' })
    const left = await page.locator('dialog:modal').count()
    assert.equal(left, broken ? 0 : 1)
    if (!broken) {
      await focusIs(page, '核对门店')
      assert.equal(await page.evaluate(() => document.documentElement.style.overflow), 'hidden')
      await page.keyboard.press('Escape')
      await focusIs(page, '预览退款')
      assert.equal(await page.evaluate(() => document.documentElement.style.overflow), '')
    }
    console.log(broken ? '故障对照' : '正常路径', '按一次 Escape 后仍打开', left)
  }
})
