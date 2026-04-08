export function attachmentIndex(groups: readonly { day: string; files: readonly string[] }[]) {
  const rows: { kind: 'group' | 'file'; id: string }[] = []
  const byFile = new Map<string, number>()
  for (const group of groups) {
    rows.push({ kind: 'group', id: group.day })
    for (const id of group.files) {
      if (byFile.has(id)) throw Error('重复凭证 ' + id)
      byFile.set(id, rows.length)
      rows.push({ kind: 'file', id })
    }
  }
  return { rows, byFile }
}

export function loadMoreOnce<T>(fetchPage: (cursor: string) => Promise<T>) {
  const pending = new Map<string, Promise<T>>()
  return (cursor: string) => {
    const current = pending.get(cursor)
    if (current) return current
    const task = Promise.resolve().then(() => fetchPage(cursor))
      .finally(() => pending.delete(cursor))
    pending.set(cursor, task)
    return task
  }
}
