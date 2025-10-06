import assert from 'node:assert/strict'
import {placeLayer} from '@aideal/ui'
const viewport = {width:360,height:640}
for (const left of [0,320]) for (const top of [0,560]) {
  const anchor = {left,top,right:left+40,bottom:top+40}
  const p = placeLayer(anchor,{width:140,height:180},viewport)
  assert.equal(p.top,top ? 372 : 48)
  assert.equal(p.left,left ? 220 : 0)
  assert.equal(p.side,top ? 'top' : 'bottom')
  const big = placeLayer(anchor,{width:900,height:900},viewport)
  assert.equal(big.left,0)
  assert.equal(big.maxWidth,360)
  assert.ok(big.top+big.maxHeight<=640)
}
