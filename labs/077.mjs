import assert from 'node:assert/strict'
import { masonryLayout } from '@aideal/ui'
for (const width of [360, 760]) {
  for (const heights of [[90, 180, 130, 80, 54], [250, 180, 130, 80, 54]]) {
    const { boxes, height, columns } = masonryLayout(width, heights)
    assert.equal(columns, width === 360 ? 1 : 4)
    boxes.forEach((a, i) => {
      assert.ok(a.top + a.height <= height && a.left + a.width <= width + 1e-6)
      for (const b of boxes.slice(i + 1)) {
        assert.ok(a.left + a.width <= b.left || b.left + b.width <= a.left ||
          a.top + a.height <= b.top || b.top + b.height <= a.top)
      }
    })
  }
}
