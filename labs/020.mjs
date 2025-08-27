import assert from 'node:assert/strict'
import {dayPart,horizontalStep,labelFor} from '@aideal/ui'
assert.equal(labelFor('en-US','preview'),'Preview')
assert.equal(labelFor('fr','confirm'),'确认')
const instant=new Date('2025-06-01T16:30:00Z')
assert.equal(dayPart(instant,'en','UTC'),'01')
assert.equal(dayPart(instant,'en','Asia/Shanghai'),'02')
assert.equal(horizontalStep('ArrowRight','rtl'),-1)
assert.equal(horizontalStep('Enter','rtl'),0)
