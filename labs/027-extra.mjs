import assert from 'node:assert/strict'
import {createElement as h} from 'react'
import {renderToStaticMarkup as render} from 'react-dom/server'
import {Portal} from '@aideal/ui'
assert.equal(render(h(Portal,null,'说明')),'')
assert.equal(render(h(Portal,{disabled:true},'说明')),'说明')
assert.equal(render(h(Portal,{container:null},'说明')),'')
