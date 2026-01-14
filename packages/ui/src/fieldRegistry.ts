import type { FormStore } from './formStore.js'

export type FieldRegistration = {
  id: string
  check?: (value: string) => string
  report?: (error: string) => void
}

export function createRegistry(store: FormStore) {
  const fields = new Map<string, FieldRegistration>()
  return {
    register(name: string, field: FieldRegistration) {
      if (fields.has(name)) throw new Error('重复字段 ' + name)
      const entry = { ...field }
      fields.set(name, entry)
      return () => {
        if (fields.get(name) === entry) fields.delete(name)
      }
    },
    entries: () => [...fields.entries()],
    values: (): Record<string, string> =>
      Object.fromEntries([...fields.keys()].map(name => [name, store.read(name)])),
  }
}
