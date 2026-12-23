import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import App from '../App'
import { acceptInvitation, createInteraction, createInvitation, getNextMoment, idemKey, logout, requestOtp, switchUser, updateMe, updatePreferences, verifyOtp } from '../../services/api'
import { updateDevice } from '../../services/remote/client'
import { configureStorage, createMemoryAdapter } from '../../services/storage'

const k = () => idemKey('t')
async function must<T>(p: Promise<{ ok: true; data: T } | { ok: false; error: { message: string } }>): Promise<T> {
  const r = await p
  if (!r.ok) throw new Error(r.error.message)
  return r.data
}

async function signUp(email: string, name: string, label: string) {
  await must(requestOtp({ identifier: email, mode: 'signup', is_18_confirmed: true, idempotencyKey: k() }))
  await must(verifyOtp({ code: '123456', idempotencyKey: k() }))
  await must(updateMe({ age_band: '7_12', idempotencyKey: k() }))
  await must(updateMe({ display_name: name, parent_label: label, idempotencyKey: k() }))
  await must(updatePreferences({ categories: ['remember_us', 'our_journey'], depth: 'mix', idempotencyKey: k() }))
}

/** Priya and Arjun are connected and Priya has answered; Arjun's device is active. */
async function answeredByPriya() {
  await signUp('priya@x.com', 'Priya', 'Mama')
  const inv = await must(createInvitation({ idempotencyKey: k() }))
  await switchUser('B')
  await signUp('arjun@x.com', 'Arjun', 'Papa')
  await must(acceptInvitation({ token: inv.token, idempotencyKey: k() }))
  await must(updateMe({ onboarding_complete: true, idempotencyKey: k() }))
  await switchUser('A')
  const next = await must(getNextMoment(null))
  if (next.kind !== 'question') throw new Error('no question')
  const i = await must(createInteraction({ question_id: next.question.question_id, answer: 'Our first walk', consent: true, idempotencyKey: k() }))
  await switchUser('B')
  return i
}

beforeEach(() => {
  configureStorage(createMemoryAdapter())
  updateDevice({ pending_invite: null, pending_moment: null })
  window.location.hash = ''
})

describe('"your turn" link', () => {
  it('opens the same question for the connected partner', async () => {
    const i = await answeredByPriya()
    window.location.hash = `#/moment/${i.interaction_id}`
    render(<App />)
    expect(await screen.findByText(i.question_text)).toBeInTheDocument()
    expect(screen.getByText(/Mama started this little moment/)).toBeInTheDocument()
  })

  it('asks a signed-out partner to sign in, then opens the same question', async () => {
    const i = await answeredByPriya()
    await must(logout({ idempotencyKey: k() }))
    window.location.hash = `#/moment/${i.interaction_id}`
    const u = userEvent.setup()
    render(<App />)
    await u.click(await screen.findByRole('button', { name: 'Sign in to answer' }))
    await u.type(await screen.findByLabelText('Phone number or email'), 'arjun@x.com')
    await u.click(screen.getByRole('button', { name: 'Send my code' }))
    await u.type(await screen.findByLabelText('6-digit code'), '123456')
    await u.click(screen.getByRole('button', { name: 'Continue' }))
    expect(await screen.findByText(i.question_text)).toBeInTheDocument()
  })

  it('tells an account outside the couple why, before any onboarding', async () => {
    const i = await answeredByPriya()
    await must(logout({ idempotencyKey: k() }))
    await must(requestOtp({ identifier: 'new@x.com', mode: 'signup', is_18_confirmed: true, idempotencyKey: k() }))
    await must(verifyOtp({ code: '123456', idempotencyKey: k() }))
    window.location.hash = `#/moment/${i.interaction_id}`
    render(<App />)
    expect(await screen.findByRole('heading', { name: 'This moment is waiting in another account' })).toBeInTheDocument()
    expect(screen.getByText('new@x.com')).toBeInTheDocument()
    expect(screen.queryByText(i.question_text)).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Carry on with this account' }))
    expect(await screen.findByRole('heading', { name: 'Where are you in parenthood?' })).toBeInTheDocument()
  })
})
