import assert from 'node:assert/strict'
import {lockScroll} from '@aideal/ui'
const styles = new Map([['overflow','auto']]), positions = []
const style = {
  getPropertyValue:k => styles.get(k) ?? '',getPropertyPriority:()=> '',
  setProperty:(k,v)=>styles.set(k,v),removeProperty:k=>styles.delete(k)
}
const doc = {documentElement:{style,clientWidth:985}, defaultView:{
  innerWidth:1000,scrollX:0,scrollY:560,scrollTo:p=>positions.push(p.top),
  getComputedStyle:()=>({paddingInlineEnd:'12px'})
}}
const a = lockScroll(doc), b = lockScroll(doc)
assert.equal(styles.get('padding-inline-end'),'27px')
a()
a()
assert.equal(styles.get('overflow'),'hidden')
b()
assert.deepEqual([...styles],[['overflow','auto']])
assert.deepEqual(positions,[560])
