// Shares reads between screens: identical requests in flight become one, and
// chosen results are remembered until something changes.

export interface ReadShare<R> {
  /** Run `load`, or join the same read already in flight. `name` also remembers the result. */
  share(key: string, name: string | null, load: () => Promise<R>): Promise<R>
  last(name: string): R | undefined
  /** Something changed: forget results, and stop sharing reads already under way. */
  forget(): void
}

export function createReadShare<R>(keep: (r: R) => boolean): ReadShare<R> {
  const inFlight = new Map<string, Promise<R>>()
  const remembered = new Map<string, R>()
  let generation = 0
  return {
    share(key, name, load) {
      const running = inFlight.get(key)
      if (running) return running
      const mine = generation
      const p = load()
        .then((r) => {
          if (name && mine === generation) {
            if (keep(r)) remembered.set(name, r)
            else remembered.delete(name)
          }
          return r
        })
        .finally(() => {
          if (inFlight.get(key) === p) inFlight.delete(key)
        })
      inFlight.set(key, p)
      return p
    },
    last: (name) => remembered.get(name),
    forget() {
      generation++
      inFlight.clear()
      remembered.clear()
    },
  }
}
