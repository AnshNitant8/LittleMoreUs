import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ShareNudge } from '../ShareNudge'
import { ReferFriend } from '../ReferFriend'

describe('ShareNudge', () => {
  it('opens WhatsApp with a "your turn" note and the app link only', () => {
    render(<ShareNudge partnerLabel="Papa" partnerName="Arjun" interactionId="int_1" />)
    expect(screen.getByRole('heading', { name: "Let Papa know it's their turn" })).toBeTruthy()
    const href = screen.getByRole('link', { name: /Send on WhatsApp/ }).getAttribute('href')!
    expect(href.startsWith('https://wa.me/?text=')).toBe(true)
    const text = decodeURIComponent(href.split('text=')[1])
    expect(text).toContain('Your turn')
    // The link opens this moment, so the partner sees the same question.
    expect(text).toContain(`${window.location.origin}/#/moment/int_1`)
    expect(screen.getByText('Arjun')).toBeTruthy()
  })

  it('falls back to copying the note when there is no share sheet', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    render(<ShareNudge partnerLabel="Mama" partnerName="Priya" interactionId="int_1" game />)
    fireEvent.click(screen.getByRole('button', { name: 'Share another way' }))
    await screen.findByText(/Copied/)
    expect(writeText.mock.calls[0][0]).toContain('guessing game')
  })
})

describe('ReferFriend', () => {
  afterEach(() => vi.unstubAllEnvs())

  it('is hidden until the extras flag is on', () => {
    const { container } = render(<ReferFriend from="profile" />)
    expect(container.textContent).toBe('')
  })

  it('shares the app link on WhatsApp with a warm note and nothing the couple wrote', () => {
    vi.stubEnv('VITE_FEATURE_EXTRAS', '1')
    render(<ReferFriend from="profile" />)
    const href = screen.getByRole('link', { name: 'Share on WhatsApp' }).getAttribute('href')!
    const text = decodeURIComponent(href.split('text=')[1])
    expect(href.startsWith('https://wa.me/?text=')).toBe(true)
    expect(text).toContain('A Little More Us')
    expect(text).toContain(`${window.location.origin}/`)
  })
})
