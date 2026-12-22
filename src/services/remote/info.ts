import type { Result } from '../../domain/types'
import { rpc } from './client'

export interface ServerInfo {
  mode: 'server'
  is_admin: boolean
  email: string | null
  /** Demo accounts are switched on. */
  demo?: boolean
  /** The demo still asks for a passcode. */
  demo_passcode?: boolean
  /** The signed-in account is one of the shared demo partners. */
  is_demo?: boolean
}

/** Who is signed in on the live app, and whether they are the admin. */
export function getServerInfo(): Promise<Result<ServerInfo>> {
  return rpc<ServerInfo>('getServerInfo')
}
