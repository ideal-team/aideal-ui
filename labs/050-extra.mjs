import assert from 'node:assert/strict'
import {createElement as h} from 'react'
import {renderToStaticMarkup as render} from 'react-dom/server'
import {Alert,Button,Empty,Spin,ErrorBoundary} from '@aideal/ui'
assert.match(render(h(Alert,{message:'草稿已保存'})),/role="status"/)
assert.match(render(h(Alert,{type:'error',message:'保存失败',onClose(){}})),/role="alert".*关闭提示/)
const empty = render(h(Empty,{description:'所选日期内没有退款'},h(Button,null,'清除日期条件')))
assert.match(empty,/没有退款.*清除日期条件/)
const pending = render(h(Spin,{tip:'正在刷新'},'上次结果'))
assert.match(pending,/正在刷新.*aria-busy="true".*上次结果/)
assert.doesNotMatch(render(h(Spin,{spinning:false},'当前结果')),/<progress/)
const fallback = (_error,reset)=>h(Button,{onClick:reset},'重试')
assert.equal(render(h(ErrorBoundary,{fallback},'可用')),'可用')
const boundary = new ErrorBoundary({fallback,children:'原内容'})
boundary.state = ErrorBoundary.getDerivedStateFromError(Error('模拟渲染失败'))
assert.match(render(boundary.render()),/重试/)
function Broken(){throw Error('服务端故障')}
assert.throws(()=>render(h(ErrorBoundary,{fallback},h(Broken))),/服务端故障/)
