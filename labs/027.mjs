import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'
import {LayerPortal,copyLayerTheme} from '@aideal/ui'
function theme(accent,direction) {
  return {direction,getPropertyValue:key => key==='--ad-accent'?accent:'8px'}
}
function style(){return {setProperty(k,v){this[k]=v},removeProperty(k){delete this[k]}}}
const light = style(), dark = style()
copyLayerTheme(theme('blue','ltr'),light)
copyLayerTheme(theme('white','rtl'),dark)
assert.equal(dark.direction,'rtl')
assert.equal(light['--ad-accent'],'blue')
copyLayerTheme(theme('','ltr'),light)
assert.equal(light['--ad-accent'],undefined)
assert.equal(dark['--ad-accent'],'white')
assert.equal(render(h(LayerPortal,{anchor:null},'新层')),'')

await import('./027-extra.mjs')
