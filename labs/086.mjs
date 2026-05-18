import assert from 'node:assert/strict'
import { validateRelease } from '../quality/compat.mjs'
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
const manifest = JSON.parse(readFileSync('packages/ui/package.json', 'utf8'))
const [pack] = JSON.parse(execFileSync('npm', ['pack', '--json', '--dry-run', '--offline', '--ignore-scripts'],
  { cwd: 'packages/ui', encoding: 'utf8' }))
const files = pack.files.map(f => f.path)
validateRelease(manifest, files)
assert.throws(() => validateRelease(manifest, files.filter(path => !path.endsWith('.css'))), /遗漏样式文件/)
delete manifest.exports['./style.css']
assert.throws(() => validateRelease(manifest, files), /缺少样式入口/)
