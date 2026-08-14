import assert from 'node:assert/strict'
import {compare} from '../evals/compare.mjs'
import {fixture} from '../evals/course.mjs'
const group=(cost,...codes)=>fixture(...codes).map(x=>({...x,cost}))
const a=group(1,'110','111','010'), b=group(2,'111','110','010')
const c=group(1.5,'110','111','111'), d=group(2.5,'111','111','111')
assert.deepEqual(compare(a,b.reverse()),{gained:['preview'],lost:['branch'],before:1,after:2})
assert.deepEqual(compare(c,d).gained,['preview'])
assert.throws(()=>compare(a,d.slice(1)),/样本/)
console.log('演练夹具，成本无货币单位',compare(a,c),compare(b,d))
