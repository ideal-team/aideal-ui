import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'
import {noticeCenter,Notification} from '@aideal/ui'
const jobs = []
let now = 0, list
const center = noticeCenter(items=>{list=items},(run,ms)=>{jobs.push({run,ms});return ()=>{}},()=>now)
const id = 'A17/file7/upload'
center.show({id,text:'上传中'},1000)
center.show({id,text:'关联失败'},5000)
jobs[0].run()
assert.deepEqual(list,[{id,text:'关联失败'}])
now = 900
center.pause(id,'hover',true)
center.pause(id,'focus',true)
center.pause(id,'hover',false)
assert.equal(jobs.length,2)
now = 2000
center.pause(id,'focus',false)
assert.equal(jobs[2].ms,4100)
jobs[1].run()
assert.match(render(h(Notification,{notice:list[0],center})),/关闭通知 关联失败/)
center.destroy()
jobs[2].run()
assert.deepEqual(list,[])

await import('./051-extra.mjs')
