import { useState, type FormEvent } from 'react'
import { useRouter } from '../../app/router'
import { FieldError, OnboardingLayout } from '../../components/Onboarding'
import { useAction } from '../../hooks/useAction'
import { useService } from '../../hooks/useService'
import { demoSignIn } from '../../services/remote/api'
import { getServerInfo } from '../../services/remote/info'
import { trackEvent } from '../../services/productAnalytics'

/**
 * "Try the demo": opens one of the two ready-made, paired demo partners. No
 * sign-up and no email. The passcode field only shows if the server still asks
 * for one (DEMO_REQUIRE_PASSCODE=1).
 */
export function DemoScreen() {
  const { navigate } = useRouter()
  const info = useService(getServerInfo).state
  const needsPasscode = info.status === 'ready' && info.data.demo_passcode === true
  const [who, setWho] = useState<'a' | 'b'>('a')
  const [passcode, setPasscode] = useState('')
  const go = useAction('demo-signin', (_key) => demoSignIn(who, passcode))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const r = await go.run()
    if (r?.ok) trackEvent('demo_sign_in')
  }

  return (
    <form onSubmit={submit} noValidate>
      <OnboardingLayout
        title="Try the demo"
        intro="A ready-made couple, Priya and Arjun, already paired. No sign-up and no email. To see a story, open Priya here and Arjun in a private window or on a second phone, then answer the same question as each."
        onBack={() => navigate('welcome')}
        footer={
          <button type="submit" className="btn-primary" disabled={info.status !== 'ready' || (needsPasscode && !passcode.trim()) || go.busy}>
            {go.busy ? 'Opening…' : 'Open the demo'}
          </button>
        }
      >
        <fieldset className="space-y-3">
          <legend className="mb-1 font-bold">Who would you like to be?</legend>
          {(
            [
              ['a', 'Priya (Mama)'],
              ['b', 'Arjun (Papa)'],
            ] as const
          ).map(([id, label]) => (
            <label key={id} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl border-2 border-line bg-white px-4">
              <input type="radio" name="who" checked={who === id} onChange={() => setWho(id)} />
              <span className="font-bold">{label}</span>
            </label>
          ))}
        </fieldset>
        <p className="mt-4 text-sm text-ink-soft">
          This is a shared demo couple with made-up names, so other reviewers may see its stories. It never shows anything from real users. Please don't type anything personal.
        </p>
        {needsPasscode && (
          <>
            <label htmlFor="demo-pass" className="mt-4 block font-bold">
              Demo passcode
            </label>
            <input
              id="demo-pass"
              type="password"
              autoComplete="off"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              className="min-h-12 w-full rounded-2xl border-2 border-line bg-white px-4 focus:border-coral focus:outline-none"
            />
          </>
        )}
        <FieldError id="demo-error" message={go.error?.message ?? (info.status === 'error' ? info.error.message : undefined)} />
      </OnboardingLayout>
    </form>
  )
}
