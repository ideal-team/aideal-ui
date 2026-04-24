import assert from 'node:assert/strict'
import { accessReview } from '../quality/audit.mjs'
const run = { violations: [], submitted: 'B04', expected: 'B04' }
assert.deepEqual(accessReview(run), { blockers: [], pending: ['读屏复核'] })
assert.deepEqual(accessReview({ ...run, speech: 'passed' }).pending, [])
assert.deepEqual(accessReview({ ...run, submitted: 'A17' }).blockers, ['未提交目标订单'])
assert.deepEqual(accessReview({ ...run, speech: 'failed' }).blockers, ['读屏路径被阻断'])
