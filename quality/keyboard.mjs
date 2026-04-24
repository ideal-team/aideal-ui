import { createRequire } from 'node:module'
import { withPage, refundPage, focusIs } from './browser.mjs'
import assert from 'node:assert/strict'
const require = createRequire(import.meta.url)
await withPage(async page => {
  await refundPage(page)
  await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') })
  const scan = async () => page.evaluate(async () => {
    const r = await window.axe.run(document)
    return { failures: r.violations.map(v => [v.id, v.nodes.map(n => n.target)]),
      review: r.incomplete.map(v => v.id) }
  })
  const initial = await scan()
  console.log('自动扫描', initial)
  assert.deepEqual(initial.failures, [])
  const press = key => page.keyboard.press(key)
  await press('Tab')
  assert.equal(await page.getByLabel('查询订单').evaluate(el => document.activeElement === el), true)
  await press(process.platform === 'darwin' ? 'Meta+A' : 'Control+A')
  await page.keyboard.type('B04')
  await press('Tab')
  await focusIs(page, '预览退款')
  await press('Enter')
  await focusIs(page, '关闭确认退款')
  await press('Tab')
  await focusIs(page, '核对门店')
  await press('Enter')
  await focusIs(page, '关闭门店资料')
  await press('Escape')
  await focusIs(page, '核对门店')
  await press('Escape')
  await focusIs(page, '预览退款')
  await press('Tab')
  await focusIs(page, '提交申请')
  await press('Enter')
  await page.getByText('已登记 B04').waitFor()
  console.log('纯键盘提交 B04，读屏器人工复核仍待进行')
})
