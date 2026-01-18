export type RuleResult =
  | { kind: 'stale' | 'unavailable' }
  | { kind: 'result'; error: string }

export function createFieldRule<T>(
  local: (input: T) => string,
  remote: (input: T, signal: AbortSignal) => Promise<string>,
) {
  let active: AbortController | undefined
  const cancel = () => {
    active?.abort()
    active = undefined
  }
  return {
    cancel,
    async run(input: T): Promise<RuleResult> {
      cancel()
      const current = active = new AbortController()
      const error = local(input)
      if (error) return { kind: 'result', error }
      try {
        const message = await remote(input, current.signal)
        return current === active ? { kind: 'result', error: message } : { kind: 'stale' }
      } catch {
        return { kind: current === active ? 'unavailable' : 'stale' }
      }
    },
  }
}
