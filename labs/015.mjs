import assert from 'node:assert/strict'
import {contrast,checkText,ramp} from '../packages/tokens/contrast.mjs'
import {tokens} from '../packages/tokens/source.mjs'
assert.equal(contrast('#ffffff','#000000'),21)
assert.equal(contrast(tokens.blue,tokens.blue),1)
for(const hex of [tokens.blue,tokens.green]){
  const shades=ramp(hex)
  checkText('确认 / 默认','#ffffff',shades[2])
  checkText('确认 / 悬停','#ffffff',shades[1])
  checkText('暗色主题 / 强调','#101820',shades[4])
  console.table(shades.map(bg=>({bg,white:contrast('#ffffff',bg)})))
}
assert.throws(()=>checkText('确认 / 悬停','#ffffff','#fff9aa'),/悬停.*fff9aa/)
