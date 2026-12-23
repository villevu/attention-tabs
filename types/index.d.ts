/**
 * Where a session stands, as it tells the others:
 * - running: a turn is going
 * - approval: a permission prompt is waiting on the person
 * - asked: a question is waiting on the person: an AskUserQuestion dialog, or
 *   a turn that ended by asking (the desktop app's next-step question, or an
 *   answer whose last line is a question)
 * - review: a turn finished and nobody has looked yet
 * - idle: nothing going, nothing waiting
 * - ended: the session closed
 */
export type PeerState =
  | 'running'
  | 'approval'
  | 'asked'
  | 'review'
  | 'idle'
  | 'ended'

/** What one session publishes about itself, one file per session. */
export type Peer = {
  /** The session's id, which `$.session.send` addresses. */
  id: string
  /** The project folder's name. */
  project: string
  /** The project folder, absolute. */
  root: string
  state: PeerState
  /** When it entered `state`, epoch ms. */
  since: number
  /** Its last write, epoch ms: a session silent too long is gone. */
  heartbeat: number
  /** What it wants: the command to approve, the question, or the answer's first line. */
  detail: string
  /**
   * True when what it waits on is answered by an ordinary message: a turn that
   * ended with a question. False or absent for a dialog the session must answer.
   */
  canReply?: boolean
}

declare module 'claude-code' {
  interface PluginState {
    'attention-tabs': {
      peers: Shaped<Peer[]>
      openId: string | null
      isHidden: boolean
      tick: number
    }
  }
}
