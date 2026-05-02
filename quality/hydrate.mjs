import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { withPage, mount } from './browser.mjs'
import { Preview } from './preview.mjs'

await withPage(async page => {
  for (const drift of [false, true]) {
    const html = renderToString(h(Preview, { prefix: 'order' }))
    await mount(page, {
      stdin: { resolveDir: process.cwd(), contents: `
        import { hydrateRoot } from 'react-dom/client'
        import { createElement as h } from 'react'
        import { Preview } from './quality/preview.mjs'
        window.recovered = []
        const app = document.getElementById('app')
        window.original = app.firstElementChild
        hydrateRoot(app, h(Preview, { prefix: '${drift ? "client" : "order"}' }), {
          onRecoverableError(err) { window.recovered.push(err.message) }
        })
      ` },
    }, html)
    await page.waitForFunction(() => document.querySelector('section')?.dataset.ready === 'yes')
    await page.getByRole('button', { name: '预览订单' }).click()
    await page.getByText('预览 1 次').waitFor()
    const status = await page.evaluate(() => ({
      kept: window.original === document.querySelector('section'),
      errors: window.recovered.length, bound: document.querySelector('label').control?.id,
    }))
    assert.equal(status.kept, !drift)
    assert.equal(status.errors > 0, drift)
    assert.ok(status.bound.startsWith(drift ? 'client' : 'order'))
    console.log(drift ? '前缀与文本漂移' : '服务端与客户端一致', status)
  }
})
