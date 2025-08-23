import assert from 'node:assert/strict'
import {contrast,checkText} from '../packages/tokens/contrast.mjs'
import {readFileSync} from 'node:fs'
const css=readFileSync('packages/ui/dist/style.css','utf8')
for(const name of ['light','dark']){
  const vars=css.split('[data-theme='+name+']{')[1].split('}')[0]
  const val=k=>vars.split('--ad-'+k+':')[1].split(';')[0]
  for(const k of ['ink','error'])checkText(name+k,val(k),val('surface'))
}
assert.deepEqual([contrast('#ffffff','#000000'),contrast('#808080','#808080'),contrast('#000000','#ffffff')],[21,1,21])
