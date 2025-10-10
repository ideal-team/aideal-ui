import assert from 'node:assert/strict'
import {createMotion} from '@aideal/ui'
const jobs = [], states = []
const motion = createMotion(s=>states.push(s),job=>{jobs.push(job); return ()=>{}})
motion.set(true,180)
jobs[0]()
motion.set(false,180)
motion.set(true,180)
jobs[2]()
jobs[1]()
assert.deepEqual(states,['entering','open','leaving','entering','open'])
motion.set(false,180,true)
assert.equal(states.at(-1),'closed')
assert.equal(jobs.length,3)
motion.set(true,180)
motion.dispose()
jobs[3]()
assert.equal(states.at(-1),'closed')

await import('./031-extra.mjs')
