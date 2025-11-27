import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'
import {otpDraft,fullColor,fillMention,InputOTP,ColorField} from '@aideal/ui'
assert.equal(otpDraft('004-219'),'004219')
assert.equal(otpDraft('0042199'),undefined)
assert.equal(otpDraft('42A'),undefined)
assert.equal(fullColor('#0A'),undefined)
assert.equal(fullColor('#0a3b4c'),'#0A3B4C')
assert.deepEqual(fillMention('请 @小 核对金额',4,'小李'),{text:'请 @小李 核对金额',caret:5})
assert.equal(fillMention('a@b.cn',3,'小李'),undefined)
assert.match(render(h(InputOTP,{label:'验证码',value:'004219',onChange(){}})),/value="004219"/)
assert.match(render(h(ColorField,{initial:'#0A',onApply(){}})),/disabled=""/)

await import('./043-extra.mjs')
