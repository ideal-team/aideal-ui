import type { ReactNode } from 'react'

export type Column<T, K extends keyof T = keyof T> = {
  [P in K]-?: {
    field: P
    title: string
    render?: (value: T[P], row: T) => ReactNode
  }
}[K]

export type TableProps<T> = {
  rows: readonly T[]
  columns: readonly Column<T>[]
  caption: string
  rowKey: (row: T) => string
}

export function renderCell<T, K extends keyof T>(row: T, column: Column<T, K>): ReactNode {
  const value = row[column.field]
  if (column.render) return column.render(value, row)
  return value == null ? '—' : String(value)
}

export function Table<T>({ rows, columns, caption, rowKey }: TableProps<T>) {
  return <table>
    <caption>{caption}</caption>
    <thead><tr>{columns.map(c =>
      <th key={String(c.field)} scope="col">{c.title}</th>)}</tr></thead>
    <tbody>{rows.map(row => <tr key={rowKey(row)}>
      {columns.map(c => <td key={String(c.field)}>{renderCell(row, c)}</td>)}
    </tr>)}</tbody>
  </table>
}
