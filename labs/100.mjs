import assert from 'node:assert/strict'
import {fixture,score} from '../evals/course.mjs'
const a=fixture('110','010','100')
const b=fixture('111','111','100')
assert.deepEqual(score(a).compile,[2,3])
assert.deepEqual(score(a).success,[0,3])
assert.deepEqual(score(b).failures,['note'])
assert.throws(()=>score(a.slice(1)),/样本/)
console.log('统计程序演练，非模型实测',score(a),score(b))
