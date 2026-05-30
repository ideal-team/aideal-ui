import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, cpSync, rmSync, lstatSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
const base = mkdtempSync(join(tmpdir(),'aideal-ship-'))
const pkg = join(base,'producer')
const read = p => JSON.parse(readFileSync(p,'utf8'))
const npm = (cwd,...args) => execFileSync('npm',[...args,'--offline','--ignore-scripts','--no-audit','--no-fund'],{cwd,encoding:'utf8'})
try {
  mkdirSync(pkg)
  cpSync('packages/ui/dist',join(pkg,'dist'),{recursive:true})
  const manifest = read('packages/ui/package.json')
  const files = new Map()
  const tags = {next:'0.2.0-next.0',latest:'0.2.0'}
  for(const version of Object.values(tags)){
    writeFileSync(join(pkg,'package.json'),JSON.stringify({...manifest,version}))
    const [pack] = JSON.parse(npm(pkg,'pack','--json','--pack-destination',base))
    assert.equal(pack.version,version)
    for(const {path} of pack.files) {
      assert.match(path,/^(package\.json|dist\/[^.][\w./-]*\.(?:js|mjs|cjs|ts|cts|mts|css|json))$/)
    }
    files.set(version,join(base,pack.filename))
  }
  for(const [channel,target] of [['next','0.2.0-next.0'],['latest','0.2.0']]){
    const app = join(base,channel)
    mkdirSync(app)
    writeFileSync(join(app,'package.json'),'{"private":true}')
    npm(app,'install','--legacy-peer-deps',files.get(tags[channel]))
    const ui = join(app,'node_modules/@aideal/ui')
    assert.equal(lstatSync(ui).isSymbolicLink(),false)
    assert.equal(read(join(ui,'package.json')).version,target)
    for(const file of ['index.d.ts','index.js','style.css']) assert.ok(readFileSync(join(ui,'dist',file)).length)
  }
} finally {
  rmSync(base,{recursive:true,force:true})
}
