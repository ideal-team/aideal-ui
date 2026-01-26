import { FormList } from './FormList.js'
import { createContext, useContext, useEffect, useId, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useField, createFormStore } from './formStore.js'
import type { FormStore } from './formStore.js'
import { createRegistry } from './fieldRegistry.js'

export function submitGate() {
  let busy = false
  return async (job: () => Promise<void>) => {
    if (busy) return false
    busy = true
    try { await job(); return true }
    finally { busy = false }
  }
}

type Scope = { store: FormStore; registry: ReturnType<typeof createRegistry> }
const FormContext = createContext<Scope | null>(null)
export type FormProps = {
  store: FormStore
  children: ReactNode
  onFinish: (values: Record<string, string>) => Promise<void>
}

function FormRoot({ store, children, onFinish }: FormProps) {
  const scope = useMemo(() => ({ store, registry: createRegistry(store) }), [store])
  const gate = useRef(submitGate())
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const [target, setTarget] = useState<HTMLInputElement | null>(null)
  useEffect(() => {
    if (target) { target.focus(); setTarget(null) }
  }, [target])
  return <FormContext.Provider value={scope}>
    <form noValidate aria-busy={busy} onSubmit={event => {
      event.preventDefault()
      const form = event.currentTarget
      void gate.current(async () => {
        setFailed(false)
        const invalid = new Set<string>()
        for (const [name, item] of scope.registry.entries()) {
          const message = item.check?.(store.read(name)) ?? ''
          item.report?.(message)
          if (message) invalid.add(item.id)
        }
        if (invalid.size) {
          const first = [...form.querySelectorAll('input')].find(el => invalid.has(el.id))
          setTarget(first ?? null)
          return
        }
        setBusy(true)
        try { await onFinish(scope.registry.values()) }
        catch { setFailed(true) }
        finally { setBusy(false) }
      })
    }}>
      <fieldset disabled={busy}>{children}</fieldset>
      {failed && <p role="alert">保存未确认，请检查后重试</p>}
    </form>
  </FormContext.Provider>
}

type FieldBinding = {
  id: string; name: string; value: string; onChange: (next: string) => void
  'aria-invalid': boolean; 'aria-describedby'?: string
}

function FormItem({ name, label, validate, children }: {
  name: string; label: string; validate?: (value: string) => string
  children?: (field: FieldBinding) => ReactNode
}) {
  const scope = useContext(FormContext)
  if (!scope) throw new Error('Form.Item 需要放在 Form 中')
  const id = useId()
  const [value, write] = useField(scope.store, name)
  const [error, report] = useState('')
  useEffect(() => scope.registry.register(name, { id, check: validate, report }),
    [scope, name, id, validate])
  const props: FieldBinding = {
    id, name, value, onChange: next => { report(''); write(next) },
    'aria-invalid': !!error, 'aria-describedby': error ? id + '-error' : undefined,
  }
  return <div>
    <label htmlFor={id}>{label}</label>
    {children ? children(props) : <input {...props} onChange={e => props.onChange(e.target.value)} />}
    {error && <span id={id + '-error'}>{error}</span>}
  </div>
}

export function useForm(initial: Record<string,string> = {}) {
  return useState(() => createFormStore(initial))[0]
}
export const Form = Object.assign(FormRoot, { Item: FormItem, List: FormList, useForm })
