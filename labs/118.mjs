import assert from 'node:assert/strict'
import {SourceProgress,resolveSource} from '@aideal/ui'
import {createElement as h} from 'react'
import {renderToStaticMarkup as render} from 'react-dom/server'
const v='0.1.0', a={id:'Button',version:v,title:'按钮'}
const cards=[a,{...a,id:'Modal',title:'弹窗'},{...a,version:'0.0.1'}]
const link=resolveSource(cards,v,a.id)
assert.equal(link.href,'/ai/0.1.0/Button.json')
assert.deepEqual(resolveSource([...cards].reverse(),v,a.id),link)
assert.equal(resolveSource(cards.slice(1),v,a.id),undefined)
assert.equal(resolveSource([...cards,a],v,a.id),undefined)
const html=render(h(SourceProgress,{version:v,cards,ids:['Button','https://example.org'],stage:'查证结束'}))
assert.match(html,/来源未核实/)
assert.equal((html.match(/<a /g)||[]).length,1)

await import('./118-extra.mjs')
