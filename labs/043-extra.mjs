import assert from 'node:assert/strict'
import {createElement as h} from 'react'
import {renderToStaticMarkup as render} from 'react-dom/server'
import {ColorPicker,normalizeSwatch} from '@aideal/ui'
assert.equal(normalizeSwatch('#0a3b4c'),'#0A3B4C')
assert.throws(()=>normalizeSwatch('#AB'),/RRGGBB/)
const page = render(h(ColorPicker,{label:'主操作色',value:'#155EEF',showText:true,
  presets:['#155eef','#155EEF','#0D7857']}))
assert.equal(page.match(/<button/g).length,2)
assert.match(page,/type="color".*value="#155eef"/)
assert.match(page,/type="text".*value="#155EEF"/)
assert.match(page,/aria-pressed="true"/)
assert.throws(()=>render(h(ColorPicker,{label:'主色',presets:['#0']})),/格式/)
assert.doesNotMatch(render(h(ColorPicker,{label:'主色'})),/type="text"/)
