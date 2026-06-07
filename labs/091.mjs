import assert from 'node:assert/strict'
import {migrate} from '../tools/migrate.mjs'
import {createElement as h} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {ActionLabel} from '@aideal/ui'
const show = props=>renderToStaticMarkup(h(ActionLabel,{icon:'✓',...props},'完成'))
assert.equal(show({iconPosition:'end'}),show({iconPlacement:'end'}))
assert.notEqual(show({}),show({iconPlacement:'end'}))
const input = `import {ActionLabel as A} from '@aideal/ui'
const x=<A iconPosition="end" icon="✓">完成</A>
const y=<A {...more} iconPosition="end"/>
const z=<Other iconPosition="start"/>`
const changed=migrate(input)
assert.deepEqual(changed.review,[3])
assert.equal(changed.text,input.replace('iconPosition','iconPlacement'))
assert.deepEqual(migrate(changed.text),changed)
