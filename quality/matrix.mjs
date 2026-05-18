import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, lstatSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { withPage, mount } from './browser.mjs'
import { validateRelease } from './compat.mjs'

const root = mkdtempSync(join(tmpdir(), 'ad-matrix-'))
function npm(cwd, ...args) {
  return execFileSync('npm', [...args, '--ignore-scripts', '--no-audit', '--no-fund'], { cwd, encoding: 'utf8' })
}
try {
  const [pack] = JSON.parse(npm('packages/ui', 'pack', '--json', '--pack-destination', root))
  for (const version of ['19.1.0', '19.2.3']) {
    const dir = join(root, version)
    mkdirSync(dir)
    writeFileSync(join(dir, 'package.json'), JSON.stringify({
      name: 'isolated-app', private: true, type: 'module',
      dependencies: { '@aideal/ui': 'file:../' + pack.filename, react: version, 'react-dom': version },
    }))
    npm(dir, 'install')
    const ui = join(dir, 'node_modules/@aideal/ui')
    assert.equal(lstatSync(ui).isSymbolicLink(), false)
    const manifest = JSON.parse(readFileSync(join(ui, 'package.json'), 'utf8'))
    validateRelease(manifest, pack.files.map(f => f.path))
    for (const width of [360, 1024]) {
      await withPage(async page => {
        await mount(page, { stdin: { loader: 'jsx', resolveDir: dir, contents: `
          import {version, useState} from 'react'
          import {createRoot} from 'react-dom/client'
          import {Button} from '@aideal/ui'
          import '@aideal/ui/style.css'
          function App(){
            const [count, set] = useState(0)
            return <form onSubmit={e => { e.preventDefault(); set(n => n + 1) }}>
              <label>编号<input defaultValue="A17" /></label>
              <Button>预览</Button><Button htmlType="submit">申请</Button>
              <output>{version + ' / ' + count}</output>
            </form>
          }
          createRoot(document.getElementById('app')).render(<App />)
        ` } })
        await page.getByLabel('编号').waitFor()
        await page.keyboard.press('Tab')
        await page.keyboard.press('Enter')
        await page.getByText(version + ' / 1', { exact: true }).waitFor()
        assert.ok(await page.locator('.ad-button').first().evaluate(el =>
          getComputedStyle(el).getPropertyValue('--ad-accent').trim() !== '' &&
          document.documentElement.scrollWidth <= innerWidth))
        console.log(version, width, pack.filename, '通过')
      }, width)
    }
  }
} finally { rmSync(root, { recursive: true, force: true }) }
