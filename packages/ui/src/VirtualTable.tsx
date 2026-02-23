import { renderCell } from './Table.js'
import type { TableProps } from './Table.js'
import { rowWindow } from './rowWindow.js'

export function VirtualTable<T>({ rows, columns, caption, rowKey, top, height, rowHeight }:
  TableProps<T> & { top: number; height: number; rowHeight: number }) {
  const win = rowWindow(rows.length, rowHeight, top, height)
  const spacer = (size: number) => size > 0 &&
    <tr aria-hidden="true"><td colSpan={columns.length}
      style={{ height: size, padding: 0, border: 0 }} /></tr>
  return <table aria-rowcount={rows.length + 1}
    style={{ tableLayout: 'fixed', width: '100%', borderSpacing: 0 }}>
    <caption>{caption}</caption>
    <thead><tr aria-rowindex={1}>{columns.map(c =>
      <th key={String(c.field)} scope="col">{c.title}</th>)}</tr></thead>
    <tbody>
      {spacer(win.before)}
      {rows.slice(win.start, win.end).map((row, i) =>
        <tr key={rowKey(row)} aria-rowindex={win.start + i + 2}>
          {columns.map(c => <td key={String(c.field)} style={{ padding: 0, border: 0 }}>
            <div style={{ height: rowHeight, overflow: 'hidden', whiteSpace: 'nowrap',
              textOverflow: 'ellipsis' }}>{renderCell(row, c)}</div>
          </td>)}
        </tr>)}
      {spacer(win.after)}
    </tbody>
  </table>
}
