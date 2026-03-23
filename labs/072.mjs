import assert from 'node:assert/strict'
import { calendarDay, dayAt, dateRange } from '@aideal/ui'
const paid = new Date('2025-06-06T00:30:00Z')
assert.equal(dayAt(paid, 'America/Los_Angeles'), '2025-06-05')
assert.equal(dayAt(paid, 'Asia/Shanghai'), '2025-06-06')
assert.equal(calendarDay('2025-06-06'), '2025-06-06')
assert.equal(dateRange('2024-02-29', '2024-02-29').end, '2024-02-29')
assert.throws(() => calendarDay('2025-02-29'), /不存在/)
assert.throws(() => dateRange('2025-06-06', '2025-06-05'), /早于/)

await import('./072-extra.mjs')
