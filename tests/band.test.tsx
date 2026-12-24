import { expect, mock, test } from 'claude-code/testing'
import type { On } from 'claude-code'

const DIR = '/home/u/.claude/attention-tabs'
const NOW = 10_000_000

const BAND = {
  plugin: 'attention-tabs',
  component: 'AbovePrompt',
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: false,
    maxRows: 12,
    bodyColumns: 100,
    scroll: { offset: 0, bodyRows: 12 },
    view: {},
  },
} as const

const peer = (fields: Record<string, unknown>) =>
  JSON.stringify({
    id: 'other',
    project: 'beta',
    root: '/work/beta',
    state: 'running',
    since: NOW - 120_000,
    heartbeat: NOW - 1_000,
    detail: '',
    ...fields,
  })

// The engine hands file calls on as the platform spells paths (on Windows,
// `/home/u/x` arrives as `C:\home\u\x`): the map below keys them as `/home/u/x`.
const norm = (path: string) => path.replace(/\\/g, '/').replace(/^[A-Za-z]:/, '')

// The world beneath the mod: this session is "me" in /work/alpha, and the
// shared folder is a map of path to text.
function world(on: On, seed: Record<string, string>, canNotify = true) {
  const files = new Map<string, string>()
  for (const [id, text] of Object.entries(seed)) {
    files.set(`${DIR}/sessions/${id}.json`, text)
  }
  const toasts: string[] = []
  const notices: string[] = []
  const clock = mock.clock(on, { now: NOW })
  mock.env(on, { HOME: '/home/u' })
  on('session.id', () => ({ value: 'me' }))
  on('session.root', () => ({ value: '/work/alpha' }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('fs.write', (_, e) => {
    files.set(norm(e.path), e.text)

    return { value: undefined }
  })
  // A missing file reads as empty here, which the mod's JSON read turns away.
  on('fs.read', (_, e) => ({ value: files.get(norm(e.path)) ?? '' }))
  on('fs.list', (_, e) => {
    const prefix = `${norm(e.path)}/`
    const names = [...files.keys()]
      .filter(path => path.startsWith(prefix) && !path.slice(prefix.length).includes('/'))
      .map(path => path.slice(prefix.length))

    return {
      value: names.map(name => ({ name, kind: 'file' as const, size: 1, mtimeMs: 0, isLink: false })),
    }
  })
  on('ui.toast', (_, e) => {
    toasts.push(e.text)

    return { value: undefined }
  })
  on('ui.notify', (_, e) => {
    if (!canNotify) throw new Error('no notifications here')
    notices.push(e.text)

    return { value: { isSent: true as const, channel: 'terminal_bell' as const } }
  })
  return { files, toasts, notices, clock }
}

type TestBody = Extract<Parameters<typeof test>[1], (...args: never[]) => unknown>

const start = ($: Parameters<TestBody>[0]) =>
  $.session.start({ cwd: '/work/alpha', surface: 'desktop', isInteractive: true })

test('another session waiting on approval shows as a card, a stale one does not', async ($, on) => {
  world(on, {
    other: peer({ state: 'approval', detail: 'Bash: npm publish' }),
    gone: peer({ id: 'gone', project: 'old', state: 'asked', heartbeat: NOW - 10 * 60_000 }),
  })
  await start($)

  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...BAND, surface })
    expect((await ui.find({ key: 'count' }))?.text).toMatch(/1 needs you/)
    expect((await ui.find({ key: 'peer-other' }))?.text).toMatch(/beta/)
    expect((await ui.find({ key: 'card-other' }))?.text).toMatch(/beta.*2m/s)
    expect(await ui.find({ key: 'peer-gone' })).toBeUndefined()

    await ui.press({ key: 'peer-other' })
    expect(await ui.find({ type: 'Text', text: /npm publish/ })).toBeDefined()
    expect(await ui.find({ type: 'Text', text: /Open this session to allow or deny/ })).toBeDefined()
    await ui.press({ key: 'close' })
    expect(await ui.find({ type: 'Text', text: /Open this session to allow or deny/ })).toBeUndefined()
    // The card itself keeps saying what it wants, as in the mockup.
    expect((await ui.find({ key: 'card-other' }))?.text).toMatch(/npm publish/)
    await ui.unmount()
  }
})

test('this session tells the others what it waits on', async ($, on) => {
  const { files } = world(on, {})
  on('classic.PermissionRequest', () => ({}))
  on('turn.start', () => ({ turnId: 't1' }))
  on('turn.complete', (_, e) => ({ text: e.answer }))
  await start($)
  const mine = () => JSON.parse(files.get(`${DIR}/sessions/me.json`) ?? 'null')

  expect(mine().state).toBe('idle')
  expect(mine().project).toBe('alpha')

  await $.turn.start({ text: 'Go', turnId: 't1' })
  expect(mine().state).toBe('running')

  await $.classic.PermissionRequest({ tool_name: 'Bash', tool_input: { command: 'npm publish' } })
  expect(mine().state).toBe('approval')
  expect(mine().detail).toBe('Bash: npm publish')

  await $.turn.complete({
    answer: 'Published v1.2.0\nand tagged it',
    durationMs: 10,
    isAborted: false,
    turnId: 't1',
    reason: 'answer',
  })
  expect(mine().state).toBe('review')
  expect(mine().detail).toBe('Published v1.2.0 and tagged it')
})

test('a reply to a finished session goes to that session, and Mark as read clears it', async ($, on) => {
  const sent: { to: unknown; text: string }[] = []
  on('session.send', (_, e) => {
    sent.push({ to: e.to, text: e.text })

    return { isDelivered: true as const }
  })
  const { files } = world(on, { other: peer({ state: 'review', detail: 'All tests pass' }) })
  await start($)

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  await ui.press({ key: 'peer-other' })
  await ui.input({ key: 'reply-other', text: 'Ship it' })
  expect(sent).toHaveLength(1)
  expect(sent[0]?.text).toBe('Ship it')
  expect(String(JSON.stringify(sent[0]?.to))).toMatch(/other/)

  await ui.press({ key: 'peer-other' })
  await ui.press({ key: 'seen-other' })
  expect(files.get(`${DIR}/seen/other.json`)).toBe(JSON.stringify({ since: NOW - 120_000 }))
  expect((await ui.find({ key: 'count' }))?.text).toMatch(/All clear/)
  await ui.unmount()
})

test('a new wait is announced once; one already waiting at start is not', async ($, on) => {
  const { files, toasts, notices, clock } = world(on, {
    other: peer({ state: 'running' }),
    third: peer({ id: 'third', project: 'gamma', state: 'review', detail: 'Done' }),
  })
  await start($)
  expect(toasts).toHaveLength(0)
  expect(notices).toHaveLength(0)

  files.set(
    `${DIR}/sessions/other.json`,
    peer({ state: 'asked', since: NOW, heartbeat: NOW, detail: 'Which database?' }),
  )
  await clock.advance(2_000)
  await clock.advance(10)
  expect(toasts).toEqual(['beta — asked you: Which database?'])
  // Of the live sessions but the one waiting, the lowest id ("me") notifies.
  expect(notices).toEqual(toasts)

  await clock.advance(2_000)
  await clock.advance(10)
  expect(toasts).toHaveLength(1)
  expect(notices).toHaveLength(1)
})

test('a notification that cannot be sent does not break the cards', async ($, on) => {
  const { files, toasts, clock } = world(on, { other: peer({ state: 'running' }) }, false)
  await start($)

  files.set(
    `${DIR}/sessions/other.json`,
    peer({ state: 'asked', since: NOW, heartbeat: NOW, detail: 'Which database?' }),
  )
  await clock.advance(2_000)
  await clock.advance(10)
  expect(toasts).toHaveLength(1)
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect((await ui.find({ key: 'count' }))?.text).toMatch(/1 needs you/)
  await ui.unmount()
})

test('cards stand apart: each its own outlined box, running ones quieter, no bar behind them', async ($, on) => {
  world(on, {
    other: peer({ state: 'approval', detail: 'Bash: npm publish' }),
    third: peer({ id: 'third', project: 'gamma', state: 'running', detail: 'Batch export' }),
  })
  await start($)

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  const waiting = await ui.find({ key: 'card-other' })
  expect(waiting?.props.borderStyle).toBe('round')
  expect(waiting?.props.backgroundColor).toBeUndefined()
  expect(waiting?.text).toMatch(/npm publish/)
  const quiet = await ui.find({ key: 'run-third' })
  expect(quiet?.props.borderStyle).toBe('round')
  expect(quiet?.text).toMatch(/gamma.*Batch export/s)
  expect(await ui.find({ key: 'peer-third' })).toBeUndefined()
  // No number badges on the desktop; the terminal keeps its hotkeys.
  expect((await ui.find({ key: 'peer-other' }))?.props.hotkey).toBeUndefined()
  const term = await $.ui.mount({ ...BAND, surface: 'terminal' })
  expect((await term.find({ key: 'peer-other' }))?.props.hotkey).toBe('1')
  await term.unmount()

  await ui.press({ key: 'count' })
  expect(await ui.find({ key: 'card-other' })).toBeUndefined()
  expect((await ui.find({ key: 'count' }))?.text).toMatch(/1 needs you ▾/)
  await ui.unmount()
})

test('an answered card keeps its place while it runs and when it waits again', async ($, on) => {
  const { files, clock } = world(on, {
    a: peer({ id: 'a', project: 'first', state: 'review', since: NOW - 300_000 }),
    b: peer({ id: 'b', project: 'second', state: 'review', since: NOW - 200_000 }),
    c: peer({ id: 'c', project: 'busy', state: 'running', since: NOW - 900_000 }),
  })
  await start($)
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  const order = async () => {
    const text = (await ui.find({ type: 'Box' }))?.text ?? ''

    return ['first', 'second', 'busy'].sort((x, y) => text.indexOf(x) - text.indexOf(y))
  }
  const set = async (id: string, project: string, state: string) => {
    files.set(`${DIR}/sessions/${id}.json`, peer({ id, project, state, since: NOW, heartbeat: NOW }))
    await clock.advance(2_000)
    await clock.advance(10)
  }
  expect(await order()).toEqual(['first', 'second', 'busy'])

  await set('a', 'first', 'running')
  expect(await ui.find({ key: 'run-a' })).toBeDefined()
  expect(await order()).toEqual(['first', 'second', 'busy'])

  await set('a', 'first', 'asked')
  expect(await ui.find({ key: 'card-a' })).toBeDefined()
  expect(await order()).toEqual(['first', 'second', 'busy'])

  // Nothing left to do there: the place is free, and the next wait joins at the end.
  await set('a', 'first', 'idle')
  expect(await ui.find({ key: 'card-a' })).toBeUndefined()
  await set('a', 'first', 'asked')
  expect(await order()).toEqual(['second', 'first', 'busy'])
  await ui.unmount()
})

test('a turn that ends on a question waits on the person, and can be answered from its card', async ($, on) => {
  const { files } = world(on, {})
  on('turn.start', () => ({ turnId: 't1' }))
  on('turn.complete', (_, e) => ({ text: e.answer }))
  on('tool.call', () => ({ result: 'ok' }))
  await start($)
  const mine = () => JSON.parse(files.get(`${DIR}/sessions/me.json`) ?? 'null')
  const done = (answer: string) =>
    $.turn.complete({
      answer,
      durationMs: 10,
      isAborted: false,
      turnId: 't1',
      reason: 'answer',
    })

  // The desktop app's next-step box: its question is what the session waits on.
  await $.turn.start({ text: 'Go', turnId: 't1' })
  await $.tool.call({
    tool: 'mcp__ccd_turn__wrap_up',
    tool_use_id: 'w1',
    recap: 'The signup form is live on staging.',
    ask: 'Add the newsletter checkbox’s label now?',
  })
  await done('The signup form is on staging and its checks pass.')
  expect(mine().state).toBe('asked')
  expect(mine().detail).toBe('Add the newsletter checkbox’s label now?')
  expect(mine().canReply).toBe(true)

  // A next turn starts clean: an answer with no question is a review.
  await $.turn.start({ text: 'Go', turnId: 't1' })
  expect(mine().state).toBe('running')
  await done('All seven tests pass.')
  expect(mine().state).toBe('review')

  // An answer that ends on a question asks too.
  await $.turn.start({ text: 'Go', turnId: 't1' })
  await done('Sorted the recipe list.\n\nShould I add a search box?')
  expect(mine().state).toBe('asked')
  expect(mine().detail).toBe('Should I add a search box?')
})

test('another session waiting on a next-step question takes a reply from its card', async ($, on) => {
  const sent: string[] = []
  on('session.send', (_, e) => {
    sent.push(e.text)

    return { isDelivered: true as const }
  })
  world(on, {
    other: peer({ state: 'asked', canReply: true, detail: 'Use the blue icons?' }),
  })
  await start($)

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect((await ui.find({ key: 'count' }))?.text).toMatch(/1 needs you/)
  expect((await ui.find({ key: 'card-other' }))?.text).toMatch(/blue icons/)
  await ui.press({ key: 'peer-other' })
  expect(await ui.find({ type: 'Text', text: /Open this session to answer/ })).toBeUndefined()
  await ui.input({ key: 'reply-other', text: 'Yes, use them' })
  expect(sent).toEqual(['Yes, use them'])
  await ui.unmount()
})
