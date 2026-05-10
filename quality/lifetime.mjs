export function lifetimes() {
  const live = new Map()
  return {
    retain(name, cleanup) {
      live.set(name, (live.get(name) ?? 0) + 1)
      let used = false
      return () => {
        if (used) return
        cleanup()
        used = true
        live.set(name, live.get(name) - 1)
      }
    },
    counts: () => Object.fromEntries(live),
  }
}
