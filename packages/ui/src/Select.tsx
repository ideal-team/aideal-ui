import { useEffect, useState } from 'react'
import { useLatestRequest } from './latestRequest.js'

export type StoreOption = { value: string; label: string }
export type SelectProps = { label: string; options: readonly StoreOption[] } & (
  | { multiple?: false; value: string; onChange: (value: string) => void }
  | { multiple: true; value: string[]; onChange: (value: string[]) => void }
)

export function Select(props: SelectProps) {
  return <label>{props.label}
    <select value={props.value} multiple={props.multiple} onChange={event => {
      if (props.multiple) props.onChange(Array.from(event.currentTarget.selectedOptions, o => o.value))
      else props.onChange(event.currentTarget.value)
    }}>
      {props.options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  </label>
}

export function mergeStoreOptions(chosen: readonly StoreOption[], page: readonly StoreOption[]) {
  return [...new Map([...chosen, ...page].map(o => [o.value, o])).values()]
}

type RemotePage = { query: string; options: StoreOption[]; failed: boolean }
export function useRemoteOptions(query: string, load: (query: string, signal: AbortSignal) => Promise<StoreOption[]>) {
  const manager = useLatestRequest<StoreOption[]>()
  const [page, setPage] = useState<RemotePage>()
  useEffect(() => {
    setPage(undefined)
    void manager.run(signal => load(query, signal),
      options => setPage({ query, options, failed: false }),
      () => setPage({ query, options: [], failed: true }))
    return manager.cancel
  }, [manager, query, load])
  return page?.query === query
    ? { options: page.options, loading: false, failed: page.failed }
    : { options: [], loading: true, failed: false }
}
