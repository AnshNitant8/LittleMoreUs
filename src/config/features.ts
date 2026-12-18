/**
 * Feature flags for the extras around the core loop (question, invite partner,
 * story, small idea). The extras stay in the code but are hidden until the core
 * loop is proven with real couples. Turn them back on with VITE_FEATURE_EXTRAS=1
 * (a Vercel setting, then redeploy).
 *
 * Extras: Guess My Answer, Refer a friend, and the Storybook unlock upsell
 * (the sample book and the "Unlock full Storybook" prompts). Stories that are
 * already locked can still be unlocked, because the server keeps those locks.
 */
export function extrasOn(): boolean {
  const v = (import.meta.env?.VITE_FEATURE_EXTRAS as string | undefined)?.trim().toLowerCase()
  return v === '1' || v === 'true'
}
