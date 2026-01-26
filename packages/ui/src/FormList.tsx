import { Fragment } from 'react'
import type { ReactNode } from 'react'

type AddressEdit =
  | { op: 'add' | 'remove'; id: string }
  | { op: 'move'; id: string; to: number }

export function editAddressIds(ids: readonly string[], edit: AddressEdit): string[] {
  const next = [...ids]
  const from = ids.indexOf(edit.id)
  if (edit.op === 'add') {
    if (!edit.id || from >= 0) throw Error('地址编号重复或为空')
    return [...next, edit.id]
  }
  if (from < 0) throw Error('地址不存在')
  next.splice(from, 1)
  if (edit.op === 'move') {
    if (!Number.isInteger(edit.to) || edit.to < 0 || edit.to > next.length)
      throw RangeError('目标位置无效')
    next.splice(edit.to, 0, edit.id)
  }
  return next
}

export function FormList({ ids, children }: {
  ids: readonly string[]
  children: (id: string, index: number) => ReactNode
}) {
  return <>{ids.map((id, index) =>
    <Fragment key={id}>{children(id, index)}</Fragment>)}</>
}
