export type SelectableRow = { id: string; disabled?: boolean }

export function togglePage(
  selected: ReadonlySet<string>, page: readonly SelectableRow[], checked: boolean,
) {
  const next = new Set(selected)
  for (const { id, disabled } of page) {
    if (disabled) continue
    if (checked) next.add(id)
    else next.delete(id)
  }
  return next
}

export function pageCheckState(selected: ReadonlySet<string>, page: readonly SelectableRow[]) {
  const enabled = page.filter(row => !row.disabled)
  const count = enabled.filter(row => selected.has(row.id)).length
  return {
    disabled: !enabled.length,
    checked: count > 0 && count === enabled.length,
    mixed: count > 0 && count < enabled.length,
  }
}
