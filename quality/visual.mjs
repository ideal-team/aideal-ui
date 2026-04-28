import { withPage, refundPage } from './browser.mjs'
import { pixelBounds } from './pixels.mjs'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'

mkdirSync('artifacts', { recursive: true })
await withPage(async page => {
  await refundPage(page)
  await page.addStyleTag({ content:
    '*{font-family:system-ui,sans-serif!important;animation:none!important;transition:none!important}button[type=submit]{position:relative}' })
  await page.evaluate(async () => {
    const main = document.querySelector('main')
    main.className = 'ad-scope'
    main.dataset.theme = 'dark'
    await document.fonts.ready
  })
  const capture = async key => (await page.screenshot({
    path: 'artifacts/' + key + '.png', caret: 'hide', animations: 'disabled',
  })).toString('base64')
  await page.addScriptTag({ content: "window.pixelBounds = " + pixelBounds.toString() })
  const base = await capture('base')
  for (const fault of ['color', 'cover']) {
    const style = await page.addStyleTag({ content: fault === 'color'
      ? 'h1{color:#152338}' : 'button[type=submit]::after{content:"";position:absolute;inset:0;background:white}' })
    const changed = await capture(fault)
    const box = await page.evaluate(async ([a, b]) => {
      async function decode(src) {
        const img = new Image()
        img.src = 'data:image/png;base64,' + src
        await img.decode()
        const canvas = document.createElement('canvas')
        canvas.width = img.width; canvas.height = img.height
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0)
        return ctx.getImageData(0, 0, img.width, img.height).data
      }
      const before = await decode(a), after = await decode(b)
      return window.pixelBounds(before, after, innerWidth)
    }, [base, changed])
    const target = await page.locator(fault === 'color' ? 'h1' : 'fieldset').boundingBox()
    if (fault === 'cover') {
      const submit = await page.locator('button[type=submit]').boundingBox()
      assert.ok(box && box.x <= submit.x + submit.width / 2 && box.x + box.width >= submit.x + submit.width / 2)
    }
    console.log(fault, target, box)
    assert.ok(box && box.x >= Math.floor(target.x) && box.y >= Math.floor(target.y))
    assert.ok(box.x + box.width <= Math.ceil(target.x + target.width))
    assert.ok(box.y + box.height <= Math.ceil(target.y + target.height))

    await style.evaluate(el => el.remove())
  }
}, 390)
