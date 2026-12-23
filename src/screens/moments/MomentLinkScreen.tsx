import { useEffect } from 'react'
import { useRouter } from '../../app/router'
import { OnboardingLayout } from '../../components/Onboarding'
import { ErrorState, LoadingState } from '../../components/ui'
import { useAction } from '../../hooks/useAction'
import { useService } from '../../hooks/useService'
import { getInteraction, logout } from '../../services/api'
import { updateDevice } from '../../services/remote/client'

/**
 * Where a partner's "your turn" link lands. Signed in as the connected partner:
 * straight to the same question. Signed out: sign in first, and the question is
 * kept. Any other account gets a clear reason instead of an unrelated Home.
 */
export function MomentLinkScreen({ interactionId, signedIn, email }: { interactionId: string; signedIn: boolean; email: string | null }) {
  // Keep it on this device so it survives signing in.
  useEffect(() => updateDevice({ pending_moment: interactionId }), [interactionId])
  return signedIn ? <OpenMoment interactionId={interactionId} email={email} /> : <SignInForMoment />
}

function SignInForMoment() {
  const { navigate } = useRouter()
  return (
    <OnboardingLayout
      title="Your partner answered a little moment"
      intro="It's your turn. Sign in and we'll take you straight to the same question."
      footer={<button type="button" className="btn-primary" onClick={() => navigate('signin')}>Sign in to answer</button>}
    >
      <p className="card">Use the email you joined your partner with.</p>
      <p className="text-ink-soft">
        Haven't joined yet? Ask your partner for their invite link first. That link is what connects the two of you.
      </p>
    </OnboardingLayout>
  )
}

function OpenMoment({ interactionId, email }: { interactionId: string; email: string | null }) {
  const { navigate } = useRouter()
  const { state, reload } = useService(() => getInteraction(interactionId), [interactionId])
  const out = useAction('moment-switch-account', (key) => logout({ idempotencyKey: key }))
  const found = state.status === 'ready'

  useEffect(() => {
    if (!found) return
    updateDevice({ pending_moment: null })
    navigate('answer', interactionId)
  }, [found, interactionId, navigate])

  if (state.status !== 'error') return <LoadingState />
  if (state.error.code !== 403 && state.error.code !== 404) {
    return <div className="px-4 pt-10"><ErrorState message={state.error.message} onRetry={reload} /></div>
  }

  const carryOn = () => {
    updateDevice({ pending_moment: null })
    navigate('home')
  }
  return (
    <OnboardingLayout
      title="This moment is waiting in another account"
      intro={<>You're signed in as <strong className="text-ink">{email}</strong>, which isn't connected to the person who sent it.</>}
      footer={
        <>
          <button
            type="button"
            className="btn-primary"
            disabled={out.busy}
            onClick={async () => {
              const r = await out.run()
              if (r?.ok) navigate('moment', interactionId)
            }}
          >
            Sign in with a different email
          </button>
          <button type="button" className="btn-ghost w-full" onClick={carryOn}>Carry on with this account</button>
        </>
      }
    >
      <p className="card">If you joined your partner with a different email, sign in with that one to answer.</p>
      <p className="text-ink-soft">
        If this is your only account, your partner is connected with someone else. Ask them to open Profile, disconnect, and send you a new invite link.
      </p>
    </OnboardingLayout>
  )
}
