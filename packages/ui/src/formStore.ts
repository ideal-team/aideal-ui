import { useCallback, useSyncExternalStore } from 'react'

export function createFormStore(initial: Record<string, string>) {
  let values = Object.freeze({ ...initial })
  const listeners = new Map<string, Set<() => void>>()
  const read = (name: string): string => Object.hasOwn(values, name) ? values[name] : ''
  return {
    read,
    snapshot: () => values,
    write(name: string, value: string) {
      if (Object.hasOwn(values, name) && read(name) === value) return
      values = Object.freeze({ ...values, [name]: value })
      for (const notify of [...(listeners.get(name) ?? [])]) notify()
    },
    subscribe(name: string, notify: () => void) {
      const group = listeners.get(name) ?? new Set()
      listeners.set(name, group)
      group.add(notify)
      return () => {
        group.delete(notify)
        if (!group.size && listeners.get(name) === group) listeners.delete(name)
      }
    },
  }
}

export type FormStore = ReturnType<typeof createFormStore>

export function useField(store: FormStore, name: string) {
  const subscribe = useCallback((fn: () => void) => store.subscribe(name, fn), [store, name])
  const get = () => store.read(name)
  const value = useSyncExternalStore(subscribe, get, get)
  return [value, (next: string) => store.write(name, next)] as const
}
