import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const base=mkdtempSync(join(tmpdir(),'label-demo-'))
const read=name=>readFileSync(join(base,name),'utf8')
function point(version){
  const link=version+'/label.html'
  assert.match(read(link),new RegExp(version.replaceAll('.','\\.')))
  writeFileSync(join(base,'index.html'),'<a href="'+link+'">当前文档</a>')
}
try{
  for(const [v,body] of [['0.1.0','iconPosition'],['0.2.0','iconPosition 迁到 iconPlacement']]){
    mkdirSync(join(base,v))
    writeFileSync(join(base,v,'label.html'),'<meta charset="utf-8"><h1>演练 '+v+'</h1><p>'+body+'</p>')
  }
  const saved=read('0.1.0/label.html')
  point('0.2.0')
  assert.match(read('index.html'),/0\.2\.0/)
  assert.doesNotMatch(saved,/iconPlacement/)
  point('0.1.0')
  assert.match(read('index.html'),/0\.1\.0/)
  assert.equal(read('0.1.0/label.html'),saved)
  assert.match(read('0.2.0/label.html'),/iconPlacement/)
} finally {rmSync(base,{recursive:true,force:true})}
