import assert from 'node:assert/strict'
import {splitMarkdown,Markdown,CodeBlock} from '@aideal/ui'
import {createElement as h} from 'react'
import {renderToStaticMarkup as render} from 'react-dom/server'
const code='  <button>取消</button>  '
const partial=['备注','```tsx',code].join('\r\n')
const complete=partial+'\r\n```'
assert.equal(splitMarkdown(complete)[1].value,code)
assert.equal(splitMarkdown(partial)[1].pending,true)
const show=source=>render(h(Markdown,{onCopyCode:()=>{}},source))
assert.doesNotMatch(show(partial),/<button/)
assert.match(show(complete),/复制代码/)
assert.match(show(complete),/&lt;button&gt;/)
assert.doesNotMatch(show('<img alt="示例">'),/<img/)
assert.doesNotMatch(render(h(CodeBlock,{lang:'tsx'},code)),/复制代码/)
