import { describe, expect, it } from 'vitest'
import { createReadShare } from '../remote/reads'

const later = <T,>() => {
  let done!: (v: T) => void
  const p = new Promise<T>((r) => (done = r))
  return { p, done }
}

describe('shared reads', () => {
  it('makes one call for identical reads in flight', async () => {
    const reads = createReadShare<string>(() => true)
    const a = later<string>()
    let calls = 0
    const load = () => (calls++, a.p)
    const both = [reads.share('k', null, load), reads.share('k', null, load)]
    a.done('x')
    expect(await Promise.all(both)).toEqual(['x', 'x'])
    expect(calls).toBe(1)
    await reads.share('k', null, async () => (calls++, 'y'))
    expect(calls).toBe(2)
  })

  it('never answers a read made after a change with one from before it', async () => {
    const reads = createReadShare<string>(() => true)
    const old = later<string>()
    const before = reads.share('k', 'home', () => old.p)
    reads.forget()
    expect(await reads.share('k', 'home', async () => 'new')).toBe('new')
    old.done('old')
    expect(await before).toBe('old')
    expect(reads.last('home')).toBe('new')
  })

  it('forgets results on a change, and does not keep failures', async () => {
    const reads = createReadShare<string>((r) => r !== 'error')
    await reads.share('k', 'home', async () => 'ok')
    expect(reads.last('home')).toBe('ok')
    await reads.share('k', 'home', async () => 'error')
    expect(reads.last('home')).toBeUndefined()
    await reads.share('k', 'home', async () => 'ok')
    reads.forget()
    expect(reads.last('home')).toBeUndefined()
  })
})
