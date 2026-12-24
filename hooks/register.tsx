import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Peer, PeerState } from '../types'

// Every session that loads this mod writes its own state to
// <claude config>/attention-tabs/sessions/<session id>.json and reads the
// others' every two seconds. One file per session, so two sessions never
// write the same file. "Mark seen" writes seen/<session id>.json.

// The other sessions, as this one last read them. Change the tag when Peer's
// fields change: it declines what an earlier version stored.
const peers = atom({ plugin: 'attention-tabs', key: 'peers' } as const, [], {
  shape: 'peers-2',
})
// The card the person opened, by session id.
const openId = atom({ plugin: 'attention-tabs', key: 'openId' } as const, null)
// The cards folded away behind the count.
const isHidden = atom({ plugin: 'attention-tabs', key: 'isHidden' } as const, false)
// Moves every 30 seconds so the ages on the cards stay current.
const tick = atom({ plugin: 'attention-tabs', key: 'tick' } as const, 0)

const POLL_MS = 2_000
const HEARTBEAT_MS = 30_000
const STALE_MS = 3 * 60_000
const TICK_MS = 30_000
// A card's width in cells, outline included: about the mockup's proportions.
const CARD_MIN = 14
const CARD_MAX = 26

const NEEDS: ReadonlySet<PeerState> = new Set(['approval', 'asked', 'review'])

const LOOK: Record<PeerState, { color: string; label: string }> = {
  approval: { color: 'error', label: 'needs approval' },
  asked: { color: 'warning', label: 'asked you' },
  review: { color: 'success', label: 'ready for review' },
  running: { color: 'subtle', label: 'running' },
  idle: { color: 'subtle', label: 'idle' },
  ended: { color: 'subtle', label: 'ended' },
}

type Engine = EngineInterface

// This session, as it last told the others. The module's own variables start
// over at a reload; session.start runs again then and fills them.
let me: Peer | null = null
let dir = ''
let lastPrompt = ''
// The question this turn's next-step box asks, if any; cleared as a turn starts.
let pendingAsk: string | null = null
let lastTick = 0
let isSeeded = false
const notified = new Set<string>()
// The cards' places in the row, by session id: a session takes the last one
// when it first waits, and keeps it while it is answered, runs and waits again.
let places: string[] = []

const oneLine = (text: string, length: number) => {
  const line = text.replace(/\s+/g, ' ').trim()

  return line.length > length ? `${line.slice(0, length - 1)}…` : line
}

const age = (ms: number) => {
  const minutes = Math.floor(ms / 60_000)
  if (minutes < 1) return 'now'
  if (minutes < 60) return `${minutes}m`

  return `${Math.floor(minutes / 60)}h`
}

const folderName = (path: string) =>
  path.split(/[\\/]/).filter(part => part !== '').at(-1) ?? path

const describeTool = (tool: string, input: unknown) => {
  const fields = (typeof input === 'object' && input !== null ? input : {}) as Record<
    string,
    unknown
  >
  const main = fields.command ?? fields.file_path ?? fields.url ?? fields.description

  return oneLine(typeof main === 'string' ? `${tool}: ${main}` : tool, 160)
}

// A turn that ends by asking leaves the session waiting on the person as
// surely as a dialog does, though no tool is open: the desktop app's next-step
// box, or an answer whose last line is a question.
const endingQuestion = (answer: string) => {
  const last = answer
    .split('\n')
    .map(line => line.replace(/[*_`>#]/g, '').trim())
    .filter(line => line !== '')
    .at(-1)

  return last !== undefined && /\?["”')\]]?$/.test(last) ? oneLine(last, 160) : null
}

const isPeer = (value: unknown): value is Peer => {
  const peer = value as Partial<Peer> | null

  return (
    typeof peer === 'object' &&
    peer !== null &&
    typeof peer.id === 'string' &&
    typeof peer.project === 'string' &&
    typeof peer.state === 'string' &&
    typeof peer.since === 'number' &&
    typeof peer.heartbeat === 'number'
  )
}

async function readJson($: Engine, path: string): Promise<unknown> {
  try {
    return JSON.parse(await $.fs.read(path))
  } catch {
    return null
  }
}

async function sharedDir($: Engine) {
  const config = await $.env.get('CLAUDE_CONFIG_DIR')
  if (config) return `${config.replace(/[\\/]+$/, '')}/attention-tabs`
  const home =
    (await $.env.get('USERPROFILE')) ?? (await $.env.get('HOME')) ?? '.'

  return `${home.replace(/[\\/]+$/, '')}/.claude/attention-tabs`
}

async function publish($: Engine, state: PeerState, detail?: string, canReply = false) {
  if (me === null) return
  const now = await $.clock.now()
  const isNew = state !== me.state || canReply !== (me.canReply === true)
  me = {
    ...me,
    state,
    since: isNew ? now : me.since,
    heartbeat: now,
    detail: detail ?? (isNew ? '' : me.detail),
    canReply,
  }
  await $.fs.write(`${dir}/sessions/${me.id}.json`, JSON.stringify(me))
}

async function start($: Engine) {
  dir = await sharedDir($)
  const root = await $.session.root()
  const now = await $.clock.now()
  me = {
    id: await $.session.id(),
    project: folderName(root),
    root,
    state: 'idle',
    since: now,
    heartbeat: 0,
    detail: '',
  }
  await publish($, 'idle')
}

// Tells the person once per new wait. Every session runs this mod, so only
// the live session with the lowest id (never the one waiting) raises the
// desktop notification; each session shows its own toast.
async function alert($: Engine, shown: readonly Peer[], live: readonly Peer[]) {
  if (me === null) return
  const fresh = shown.filter(
    peer => NEEDS.has(peer.state) && !notified.has(`${peer.id}:${peer.since}`),
  )
  for (const peer of fresh) notified.add(`${peer.id}:${peer.since}`)
  if (!isSeeded) {
    // What already waited when this session started is not news.
    isSeeded = true

    return
  }
  const myId = me.id
  for (const peer of fresh) {
    const text = `${peer.project} — ${LOOK[peer.state].label}${peer.detail ? `: ${peer.detail}` : ''}`
    $.ui.toast(text)
    const speaker = [myId, ...live.map(one => one.id)]
      .filter(id => id !== peer.id)
      .sort()[0]
    if (speaker === myId) {
      // The toast above already told this session; a surface that can't send
      // notifications must not turn that into an unhandled error.
      void $.ui
        .notify(text, { title: 'Waiting on you', key: `peer-${peer.id}` })
        .catch(() => undefined)
    }
  }
}

async function poll($: Engine) {
  if (me === null) return
  const now = await $.clock.now()
  if (now - me.heartbeat >= HEARTBEAT_MS) await publish($, me.state)

  const entries = await $.fs.list(`${dir}/sessions`).catch(() => [])
  const live: Peer[] = []
  for (const entry of entries) {
    if (entry.kind !== 'file' || !entry.name.endsWith('.json')) continue
    const peer = await readJson($, `${dir}/sessions/${entry.name}`)
    if (!isPeer(peer) || peer.id === me.id || peer.state === 'ended') continue
    if (now - peer.heartbeat > STALE_MS) continue
    live.push({
      ...peer,
      detail: typeof peer.detail === 'string' ? peer.detail : '',
      canReply: peer.canReply === true,
    })
  }

  const shown: Peer[] = []
  for (const peer of live) {
    if (peer.state !== 'review' && !(peer.state === 'asked' && peer.canReply)) {
      shown.push(peer)
      continue
    }
    const seen = (await readJson($, `${dir}/seen/${peer.id}.json`)) as {
      since?: unknown
    } | null
    const isSeen = typeof seen?.since === 'number' && seen.since >= peer.since
    shown.push(isSeen ? { ...peer, state: 'idle' } : peer)
  }
  // Oldest wait first, so a new card joins at the end and the others stay put.
  // A place is given up once nothing is left to do there; a session missing
  // from one read keeps it.
  shown.sort((a, b) => a.since - b.since || a.id.localeCompare(b.id))
  places = places.filter(id => shown.find(peer => peer.id === id)?.state !== 'idle')
  for (const peer of shown) {
    if (NEEDS.has(peer.state) && !places.includes(peer.id)) places.push(peer.id)
  }
  const placeOf = (peer: Peer) =>
    places.includes(peer.id) ? places.indexOf(peer.id) : places.length
  shown.sort((a, b) => placeOf(a) - placeOf(b))

  await alert($, shown, live)
  const before = await read($, peers)
  if (JSON.stringify(before) !== JSON.stringify(shown)) {
    await update($, peers, () => shown)
  }
  if (now - lastTick >= TICK_MS) {
    lastTick = now
    await update($, tick, () => now)
  }
}

async function markSeen($: Engine, peer: Peer) {
  await $.fs.write(`${dir}/seen/${peer.id}.json`, JSON.stringify({ since: peer.since }))
  await update($, openId, id => (id === peer.id ? null : id))
  await poll($)
}

async function reply($: Engine, peer: Peer, text: string) {
  const body = text.trim()
  if (body === '') return
  try {
    const sent = await $.session.send({ to: { sessionId: peer.id }, text: body })
    if (sent.isDelivered) {
      $.ui.toast(`Sent to ${peer.project}`)
      await update($, openId, () => null)
    } else {
      $.ui.toast(`Couldn't send to ${peer.project}: ${sent.reason}`)
    }
  } catch (error) {
    $.ui.toast(`Couldn't send to ${peer.project}: ${String(error)}`)
  }
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await start($)
    await poll($)
    $.clock.every(POLL_MS, () => poll($))

    return next(e)
  })

  on('session.end', async ($, e, next) => {
    await publish($, 'ended').catch(() => undefined)
    const ended = await next(e)
    // /clear ends this session's id with no session.start after it: carry on
    // under the new one.
    if (e.reason === 'clear') await start($).catch(() => undefined)

    return ended
  })

  // Only what the person sent names the turn: typed at a terminal, from a
  // phone, or through the host app (the desktop app's sessions arrive as
  // `sdk`). A background task's notification or a peer's message does not.
  on('prompt.submit', async ($, e, next) => {
    const kind = e.origin?.kind
    if (kind === 'composer' || kind === 'bridge' || kind === 'sdk') {
      lastPrompt = oneLine(e.text, 120)
    }

    return next(e)
  })

  on('turn.start', async ($, e, next) => {
    if (e.agentId === undefined) {
      pendingAsk = null
      await publish($, 'running', lastPrompt)
    }

    return next(e)
  })

  // The next model request after a prompt or a question means the person
  // answered it.
  on('turn.step', async function* ($, e, next) {
    if (me !== null && (me.state === 'approval' || me.state === 'asked')) {
      await publish($, 'running', lastPrompt)
    }

    return yield* next(e)
  })

  on('classic.PermissionRequest', async ($, e, next) => {
    await publish($, 'approval', describeTool(e.tool_name, e.tool_input))

    return next(e)
  })

  on('tool.call', { tool: 'AskUserQuestion' }, async ($, e, next) => {
    const input = e as unknown as { questions?: { question?: unknown }[] }
    const question = input.questions?.[0]?.question
    await publish($, 'asked', typeof question === 'string' ? oneLine(question, 160) : '')
    const answered = await next(e)
    await publish($, 'running', lastPrompt)

    return answered
  })

  // The desktop app ends a turn with a next-step box; its question waits on
  // the person though no dialog is open.
  on('tool.call', { tool: 'mcp__ccd_turn__wrap_up' }, async ($, e, next) => {
    const ask = (e as unknown as { ask?: unknown }).ask
    if (typeof ask === 'string' && ask.trim() !== '') pendingAsk = oneLine(ask, 160)

    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    const done = await next(e)
    if (e.agentId === undefined) {
      const question = e.isAborted ? null : pendingAsk ?? endingQuestion(e.answer)
      pendingAsk = null
      if (e.isAborted) await publish($, 'idle', oneLine(e.answer, 160))
      else if (question !== null) await publish($, 'asked', question, true)
      else await publish($, 'review', oneLine(e.answer, 160))
    }

    return done
  })

  // The cards, as in the mockup: one small card per session, each with its
  // own rounded outline and nothing behind them, no bar. In the order they
  // first waited: a new one joins at the end and an answered one keeps its
  // place, quieter while it runs, so the others stay where you aim. Running
  // ones that have not waited yet come last. The count after the
  // cards folds them away and back. A pressed card opens under the row.
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) return next(e)
    const list = await read($, peers)
    if (list.length === 0) return next(e)

    await read($, tick)
    const now = await $.clock.now()
    const hidden = await read($, isHidden)
    const open = await read($, openId)
    const needs = list.filter(peer => NEEDS.has(peer.state))
    const row = list.filter(peer => NEEDS.has(peer.state) || peer.state === 'running')
    const opened = hidden ? undefined : needs.find(peer => peer.id === open)
    const { Box, Button, Input, Text } = $.ui.resolve(e)

    const count =
      needs.length === 0
        ? 'All clear'
        : `${needs.length} need${needs.length === 1 ? 's' : ''} you`
    // As many cards as fit on one line beside the count; the rest wrap below.
    // Every card and the count on one line when they fit: share the band's
    // width between the cards shown, within a card's least and most.
    const shown = hidden ? 0 : row.length
    const width = Math.max(
      CARD_MIN,
      Math.min(CARD_MAX, Math.floor(e.props.bodyColumns / Math.max(1, shown)) - 1),
    )
    // Number hotkeys belong to the keyboard-first terminal; on the desktop and
    // phone they would draw as badges on every card, which the mockup has not.
    const hasHotkeys = e.surface === 'terminal'
    const canReplyTo = (peer: Peer) =>
      peer.state === 'review' || (peer.state === 'asked' && peer.canReply === true)

    const card = (peer: Peer) => {
      const index = needs.indexOf(peer)
      const isOpen = peer.id === opened?.id
      const wants =
        peer.detail !== '' ? peer.detail : LOOK[peer.state].label

      return (
        <Box
          key={`card-${peer.id}`}
          flexDirection="column"
          width={width}
          paddingX={1}
          borderStyle="round"
          borderColor={isOpen ? LOOK[peer.state].color : undefined}
          borderDimColor={!isOpen}
        >
          {/* The header holds only the dot and the name: the desktop app does
              not shrink a row to its card, so anything after the name spilled
              out of the card. The age leads the line under it instead. */}
          <Box flexDirection="row" columnGap={1}>
            <Text color={LOOK[peer.state].color}>●</Text>
            <Button
              key={`peer-${peer.id}`}
              label={peer.project}
              plain
              hotkey={hasHotkeys && index < 9 ? String(index + 1) : undefined}
              onPress={() => update($, openId, id => (id === peer.id ? null : peer.id))}
            />
          </Box>
          <Text wrap="wrap">
            <Text dimColor>{age(now - peer.since)} · </Text>
            {oneLine(wants, (width - 4) * 2 - 6)}
          </Text>
        </Box>
      )
    }

    const quiet = (peer: Peer) => (
      <Box
        key={`run-${peer.id}`}
        flexDirection="column"
        width={width}
        paddingX={1}
        borderStyle="round"
        borderDimColor
      >
        <Text dimColor wrap="truncate-end">
          ◌ {peer.project}
        </Text>
        <Text dimColor wrap="wrap">
          {age(now - peer.since)} · {oneLine(peer.detail !== '' ? peer.detail : 'running', (width - 4) * 2 - 6)}
        </Text>
      </Box>
    )

    return (
      <Box flexDirection="column">
        <Box flexDirection="row" flexWrap="wrap" columnGap={1} alignItems="flex-start">
          {!hidden && row.map(peer => (NEEDS.has(peer.state) ? card(peer) : quiet(peer)))}
        </Box>
        {/* The count on a line of its own, at the left like the mockup's count,
            next to the cards it folds away. It stays below them: the band grows
            up from the prompt, so here it keeps its place when they fold. */}
        <Box flexDirection="row" paddingX={1}>
          <Button
            key="count"
            label={`${count} ${hidden ? '▾' : '▴'}`}
            plain
            dimColor={needs.length === 0}
            onPress={() => update($, isHidden, was => !was)}
          />
        </Box>
        {opened !== undefined && (
          // A gap between the rows everywhere but the terminal: there the
          // buttons stand taller than a row of text, and with no gap they ran
          // up into the reply box.
          <Box
            flexDirection="column"
            rowGap={e.surface === 'terminal' ? 0 : 1}
            borderStyle="round"
            borderColor={LOOK[opened.state].color}
            paddingX={1}
          >
            <Box flexDirection="row" columnGap={1}>
              <Text color={LOOK[opened.state].color}>●</Text>
              <Text bold>{opened.project}</Text>
              <Text dimColor>
                {LOOK[opened.state].label} · {age(now - opened.since)} · {opened.root}
              </Text>
            </Box>
            {opened.detail !== '' && <Text wrap="wrap">{opened.detail}</Text>}
            {opened.state === 'approval' && (
              <Text dimColor>Open this session to allow or deny.</Text>
            )}
            {opened.state === 'asked' && !opened.canReply && (
              <Text dimColor>Open this session to answer.</Text>
            )}
            {canReplyTo(opened) && (
              <Input
                key={`reply-${opened.id}`}
                placeholder={`Reply to ${opened.project}…`}
                submitLabel="Send"
                autoFocus
                onSubmit={value => reply($, opened, value)}
              />
            )}
            <Box flexDirection="row" columnGap={1}>
              {canReplyTo(opened) && (
                <Button
                  key={`seen-${opened.id}`}
                  label="Mark as read"
                  onPress={() => markSeen($, opened)}
                />
              )}
              <Button
                key="close"
                label="Close"
                role="dismiss"
                onPress={() => update($, openId, () => null)}
              />
            </Box>
          </Box>
        )}
      </Box>
    )
  })
}
