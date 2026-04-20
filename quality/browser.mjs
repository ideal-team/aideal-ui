import { chromium } from 'playwright-core'
import { build } from 'esbuild'
import assert from 'node:assert/strict'

export async function withPage(check, width = 768) {
  const config = process.env.AD_CHROME
    ? { executablePath: process.env.AD_CHROME }
    : { channel: process.env.AD_CHANNEL ?? 'chrome' }
  const browser = await chromium.launch({ headless: true, ...config })
  try {
    console.log('浏览器', browser.version(), width)
    const page = await browser.newPage({
      viewport: { width, height: 700 }, deviceScaleFactor: 1,
      locale: 'zh-CN', timezoneId: 'Asia/Shanghai', reducedMotion: 'reduce',
    })
    page.setDefaultTimeout(15000)
    const errors = []
    page.on('pageerror', err => errors.push(err.message))
    await check(page)
    assert.deepEqual(errors, [])
  } finally { await browser.close() }
}

export async function mount(page, options, html = '') {
  const result = await build({
    bundle: true, write: false, outdir: 'artifacts', jsx: 'automatic',
    define: { 'process.env.NODE_ENV': '"production"' }, ...options,
  })
  await page.setContent('<!doctype html><html lang="zh-CN"><meta charset="utf-8">' +
    '<title>退款流程练习</title><div id="app">' + html + '</div></html>')
  for (const file of result.outputFiles.filter(x => x.path.endsWith('.css')))
    await page.addStyleTag({ content: file.text })
  await page.addScriptTag({ content: result.outputFiles.find(x => x.path.endsWith('.js')).text })
}

export async function refundPage(page) {
  await mount(page, { entryPoints: ['quality/refund.jsx'] })
  await page.getByLabel('查询订单').waitFor()
}

export function focusIs(page, name) {
  return page.waitForFunction(text => document.activeElement?.textContent === text, name)
}
