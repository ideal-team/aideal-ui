import assert from 'node:assert/strict'
import {mkdtempSync,cpSync,mkdirSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
const dir=mkdtempSync(join(tmpdir(),'ad-types-'))
try {
  const dest=join(dir,'node_modules')
  mkdirSync(dest)
  for(const name of ['@types/react','csstype','react'])cpSync('node_modules/'+name,join(dest,name),{recursive:true,dereference:true})
  cpSync('packages/ui',join(dest,'@aideal/ui'),{recursive:true,filter:s=>!s.endsWith('/src')&&!s.endsWith('node_modules')})
  writeFileSync(join(dir,'package.json'),'{"type":"module"}')
  function check(prop){
    writeFileSync(join(dir,'accept.tsx'),"import {Button} from '@aideal/ui'\nconst x=<Button "+prop+">提交</Button>")
    return spawnSync(process.execPath,[process.cwd()+'/node_modules/typescript/bin/tsc','--strict','--noEmit','--module','NodeNext','--target','ES2022','--jsx','react-jsx','accept.tsx'],{cwd:dir,encoding:'utf8'})
  }
  const ok=check('htmlType="submit"')
  assert.equal(ok.status,0,ok.stdout)
  const bad=check('ghostField')
  assert.notEqual(bad.status,0)
  assert.match(bad.stdout,/accept.tsx\(2,.*TS(2322|2769)/)
  assert.match(bad.stdout,/ghostField/)
}finally{rmSync(dir,{recursive:true,force:true})}
