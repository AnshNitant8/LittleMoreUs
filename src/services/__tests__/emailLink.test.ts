import { beforeEach, describe, expect, it, vi } from 'vitest'
import { emailReturnUrl, finishEmailLink } from '../remote/api'
import { device, updateDevice } from '../remote/client'

const blank = { pending_invite: null, pending_moment: null, code: null }

beforeEach(() => {
  vi.stubEnv('VITE_DEV_AUTH', '1')
  localStorage.clear()
  updateDevice(blank)
  window.history.replaceState(null, '', '/')
})

describe('sign-in email link', () => {
  it('is the plain address when nothing was opened', () => {
    expect(emailReturnUrl()).toBe(`${window.location.origin}/`)
  })

  it('carries an opened invite and question into a browser that never saw them', async () => {
    updateDevice({ pending_invite: 'tok123', pending_moment: 'int_1' })
    const back = new URL(emailReturnUrl())
    updateDevice(blank) // the email app opened the link in another browser
    window.history.replaceState(null, '', `${back.pathname}${back.search}#error_code=otp_expired`)
    await finishEmailLink()
    expect(device()).toMatchObject({ pending_invite: 'tok123', pending_moment: 'int_1' })
    expect(window.location.search).toBe('')
  })
})
