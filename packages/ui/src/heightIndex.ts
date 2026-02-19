export function heightIndex(rows: readonly { id: string; height: number }[]) {
  const offsets = [0]
  const byId = new Map<string, number>()
  for (const [i, row] of rows.entries()) {
    if (!Number.isFinite(row.height) || row.height <= 0 || byId.has(row.id))
      throw RangeError('行高无效或编号重复')
    byId.set(row.id, i)
    offsets.push(offsets[i] + row.height)
  }
  function anchor(top: number) {
    if (!rows.length) return null
    let lo = 0, hi = rows.length
    while (lo + 1 < hi) {
      const mid = Math.floor((lo + hi) / 2)
      if (offsets[mid] <= top) lo = mid
      else hi = mid
    }
    return { id: rows[lo].id, inside: Math.max(0, top - offsets[lo]) }
  }
  function restore(mark: ReturnType<typeof anchor>, fallback: number, viewport: number) {
    const index = mark ? byId.get(mark.id) : undefined
    const target = mark && index !== undefined
      ? offsets[index] + Math.min(mark.inside, Math.max(0, rows[index].height - 1))
      : fallback
    return Math.max(0, Math.min(target, offsets[rows.length] - viewport))
  }
  return { anchor, restore, offsets }
}
