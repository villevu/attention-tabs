'use strict';

/* =====================================================================
   Claude Attention Tabs mockup
   - Simulated agents in several projects change state over time.
   - Sessions that need you show as chips in the top strip, in the order
     they asked. A chip keeps its place until you are done with it; running
     ones that have not asked for anything yet sit on the right.
   - Clicking a chip morphs it into a quick-reply popover; replying
     shrinks the popover back into the (now running) chip, in the same place.
   - Switching sessions in the sidebar never changes the strip: the card of
     the session you are looking at stays in place, marked as open.
   ===================================================================== */

const $ = (sel, root = document) => root.querySelector(sel);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (s) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\n/g, '<br>');

const STATES = {
  permission: { rank: 0, label: 'Needs approval',   short: 'Approve' },
  question:   { rank: 1, label: 'Asked you',        short: 'Asked' },
  done:       { rank: 2, label: 'Ready for review', short: 'Review' },
  running:    { rank: 3, label: 'Running',          short: 'Running' },
  idle:       { rank: 9, label: 'Idle',             short: 'Idle' },
};
const NEEDS = new Set(['permission', 'question', 'done']);

/* ---------- Scenario ----------
   Every project, session and conversation here is made up. */

const CURRENT_ID = 'home';

function scenario() {
  return [
    {
      id: 'home', project: 'attention-tabs', color: '#c96442',
      title: 'Attention Tabs mockup', state: 'idle',
      messages: [
        { role: 'user', text: "It's too easy to lose track of which agents are waiting on me." },
        { role: 'agent', text: 'Agreed. This mockup puts every session that needs you in a row of cards at the top. Click a card to reply in place; when you send, it shrinks back into its card.\n\nOpen the Simulator (bottom left) to speed things up or trigger events.' },
      ],
      script: [],
    },
    {
      id: 'tide', project: 'TideRunner', color: '#e07a3f',
      title: 'Breaking waves on the reef', state: 'running', runFor: 5000,
      messages: [
        { role: 'user', text: 'The board feels floaty on big swells. Can it react more to the wave under it?' },
        { role: 'agent', text: 'Added a buoyancy sampler under the board: it reads four points on the wave and tilts with the slope. Changed `Buoyancy.ts` and `BoardController.ts`.' },
        { role: 'user', text: 'Much better. Next: make the big waves break into foam when they hit the reef.' },
        { role: 'agent', text: 'On it. Reading the wave field and the foam setup first.' },
        { role: 'tool', text: 'Read `src/water/WaveField.ts`, `src/water/Foam.ts`, `src/levels/Reef.ts`' },
        { role: 'agent', text: 'The wave field already tracks crest height, so breaking is a matter of spawning foam wherever a crest gets too steep.' },
      ],
      script: [
        { state: 'permission', reason: 'Run npm install', agent: 'I need a noise library for the foam pattern.', command: 'npm install simplex-noise', next: 9000 },
        { state: 'done', reason: 'Waves break · 3 files changed', agent: 'Done. Big waves now break into foam over the reef and settle back out. Changed `WaveField.ts`, `Foam.ts` and `Reef.ts`. Try the third set on the reef level.' },
      ],
    },
    {
      id: 'kite', project: 'Kitebook', color: '#5a8dee',
      title: 'Onboarding video edit', state: 'running', runFor: 11000,
      messages: [
        { role: 'user', text: 'Review the onboarding video script and tighten the intro.' },
        { role: 'agent', text: 'Reading the script and the shot list.' },
      ],
      script: [
        { state: 'question', reason: 'Asked: calm or energetic narration?', agent: 'The intro is 40% shorter now. Before I regenerate the voiceover: do you want the narration calm and technical, or energetic?', next: 8000 },
        { state: 'done', reason: 'New voiceover · 1:42 → 1:18', agent: 'Voiceover regenerated in that style and re-synced to the cuts. The video went from 1:42 to 1:18. Preview is in `out/onboarding_v3.mp4`.' },
      ],
    },
    {
      id: 'glyph', project: 'glyphkit', color: '#9b6bd6',
      title: 'Icon renderer comparison', state: 'done', reason: 'Summary ready · 3 renderers compared',
      messages: [
        { role: 'user', text: 'Compare the three icon renderers and tell me which to keep.' },
        { role: 'agent', text: 'Summary ready. The SVG renderer wins on sharpness and speed; the canvas one is worth keeping only for the animated icons. Full comparison is in `docs/renderers.md`.' },
      ],
      script: [],
    },
    {
      id: 'pantry', project: 'pantrylist', color: '#2f9e8f',
      title: 'Supplier feed merge', state: 'running', runFor: 18000,
      messages: [
        { role: 'user', text: 'Merge the new supplier feed into the catalog and dedupe products.' },
        { role: 'agent', text: 'Fetching the feed sample and checking the schema.' },
      ],
      script: [
        { state: 'permission', reason: 'Overwrite data/catalog.db', agent: 'Dedupe is ready. It rewrites 1,284 rows in the local database.', command: 'python scripts/dedupe.py --write data/catalog.db', next: 7000 },
        { state: 'question', reason: 'Asked: keep or drop 12 orphan products?', agent: '12 products have no price in either feed. Keep them hidden, or drop them?', next: 6000 },
        { state: 'done', reason: 'Catalog merged · 1,272 products', agent: 'Merged. 1,272 unique products now, tests pass.' },
      ],
    },
    {
      id: 'frame', project: 'framepress', color: '#d4a72c',
      title: 'Batch thumbnail export', state: 'running', runFor: 26000,
      messages: [
        { role: 'user', text: 'Add batch support to the thumbnail exporter.' },
        { role: 'agent', text: 'Adding batching to the exporter and writing tests.' },
      ],
      script: [
        { state: 'done', reason: 'Tests pass (12/12)', agent: 'Batch support added. 12/12 tests pass; 4× faster on 16-image batches.' },
      ],
    },
  ];
}

const EXTRA_AGENTS = [
  { project: 'paperlane', color: '#e05a8a', title: 'Menu transitions', task: 'Add animated menu transitions.' },
  { project: 'frostline', color: '#7a8a5a', title: 'Shader cache investigation', task: 'Figure out why the shader cache rebuilds every launch.' },
  { project: 'tallybook', color: '#3fa0c9', title: 'Dashboard filters', task: 'Add date-range filters to the dashboard.' },
  { project: 'nodeyard', color: '#b07a4a', title: 'Workflow port', task: 'Port the old workflow to the new node set.' },
];

/* ---------- Simulation state ---------- */

let sessions = [];
let simNow = 0;
let speed = 1;
let paused = false;
let sound = false;
let current = CURRENT_ID;
let openId = null;
let extraIdx = 0;

function init() {
  sessions = scenario().map((s) => ({
    ...s,
    step: 0,
    v: 0,
    pending: null,
    unread: s.state === 'done',
    changedAt: 0,
    startedAt: 0,
    runUntil: s.state === 'running' ? s.runFor : null,
    reason: s.reason || (s.state === 'running' ? 'Working…' : ''),
  }));
  simNow = 0;
  rowOrder = [];
  carded = new Set();
  current = CURRENT_ID;
  sanitizeGroups();
  closePopover(false);
  renderAll();
}

const byId = (id) => sessions.find((s) => s.id === id);

function advance(s) {
  const step = s.script[s.step] || genericDone(s);
  s.step++;
  s.state = step.state;
  s.reason = step.reason;
  s.nextRun = step.next;
  s.pending = step.state === 'permission' ? { command: step.command } : null;
  if (step.agent) s.messages.push({ role: 'agent', text: step.agent });
  s.runUntil = null;
  s.changedAt = simNow;
  s.away = false; // something new to say: a card you put away comes back
  s.unread = current !== s.id;
  s.v++;
  if (s.id !== current && NEEDS.has(s.state)) {
    s.justArrived = true;
    if (sound) beep(s.state);
  }
}

function genericDone(s) {
  const t = (s.lastUserText || '').trim();
  const snippet = t.length > 48 ? t.slice(0, 48) + '…' : t;
  return {
    state: 'done',
    reason: snippet ? `Followed up on “${snippet}”` : 'Follow-up done',
    agent: snippet ? `Done. I handled “${snippet}” and re-ran the checks.` : 'Done, checks pass.',
  };
}

/** The user answers a session, from the popover or the main view. */
function respond(s, { text = '', decision = null } = {}) {
  text = text.trim();
  const wasRunning = s.state === 'running';
  if (decision === 'allow') s.messages.push({ role: 'tool', text: `Allowed: \`${s.pending.command}\`` });
  if (decision === 'deny') s.messages.push({ role: 'tool', text: `Denied: \`${s.pending.command}\`` });
  if (text) {
    s.messages.push({ role: 'user', text });
    s.lastUserText = text;
  }
  if (!text && !decision) return;

  if (wasRunning) {
    // Steering a running agent: acknowledge, keep its timer.
    s.messages.push({ role: 'agent', text: 'Noted, adjusting as I go.' });
  } else {
    if (decision === 'deny') s.messages.push({ role: 'agent', text: "Okay, I won't run that. Trying another way." });
    s.state = 'running';
    s.reason = decision === 'deny' ? 'Finding another way…' : 'Working…';
    s.pending = null;
    s.startedAt = simNow;
    s.runUntil = simNow + (s.nextRun || 5000);
  }
  s.unread = false;
  s.v++;
}

function markSeen(s) {
  s.state = 'idle';
  s.reason = '';
  s.unread = false;
  s.v++;
}

/* ---------- Clock ---------- */

const TICK = 100;
setInterval(() => {
  if (paused) return;
  simNow += TICK * speed;
  let changed = false;
  for (const s of sessions) {
    if (s.state === 'running' && s.runUntil != null && simNow >= s.runUntil) {
      advance(s);
      changed = true;
    }
  }
  renderStrip();
  if (changed) renderSidebar();
  // Any change to the shown sessions refreshes them (cheap: version check).
  if (byId(current).v !== renderedChatV) renderChat();
  refreshOpenPopover();
}, TICK);

/* ---------- Groups ----------
   Cards dragged onto each other form a group: one card in the row, one window
   with a pane per agent. Layout: one row for up to 3 agents, two rows for 4–6.
   Pane sizes are ratios, and the group card's tiles mirror them. Saved in
   localStorage as a per-viewer convenience; everything works without it. */

const GROUPS_KEY = 'attentionTabs.groups';
const MAX_GROUP = 6;
const isGroupKey = (k) => typeof k === 'string' && k.startsWith('grp-');
let groups = loadGroups(); // after isGroupKey, which loading uses
const groupById = (id) => groups.find((g) => g.id === id);
const groupOf = (sid) => groups.find((g) => g.members.includes(sid));

function loadGroups() {
  try {
    const v = JSON.parse(localStorage.getItem(GROUPS_KEY) || '[]');
    return Array.isArray(v) ? v.filter((g) => g && isGroupKey(g.id) && Array.isArray(g.members)) : [];
  } catch { return []; }
}
function saveGroups() {
  try { localStorage.setItem(GROUPS_KEY, JSON.stringify(groups)); } catch { /* optional */ }
}

/** Members split into rows: one row up to 3, else two rows (top gets the extra one). */
function layoutRows(g) {
  const n = g.members.length;
  if (n <= 3) return [g.members.slice()];
  const top = Math.ceil(n / 2);
  return [g.members.slice(0, top), g.members.slice(top)];
}
function normalizeLayout(g) {
  const rows = layoutRows(g);
  const ok = (a, n) => Array.isArray(a) && a.length === n && a.every((x) => x > 0);
  if (!ok(g.rowRatios, rows.length)) g.rowRatios = rows.map(() => 1);
  if (!Array.isArray(g.colRatios) || g.colRatios.length !== rows.length || rows.some((r, i) => !ok(g.colRatios[i], r.length))) {
    g.colRatios = rows.map((r) => r.map(() => 1));
  }
}
function resetLayout(g) {
  g.rowRatios = null; g.colRatios = null; g.size = null;
  normalizeLayout(g);
}
/** Drop members that no longer exist and groups left with fewer than two. */
function sanitizeGroups() {
  const seen = new Set();
  groups = groups
    .map((g) => ({ ...g, members: g.members.filter((id) => byId(id) && !seen.has(id) && seen.add(id)) }))
    .filter((g) => g.members.length >= 2);
  groups.forEach(normalizeLayout);
}
function groupName(g) {
  if (g.name) return g.name;
  const projects = [...new Set(g.members.map((id) => byId(id)?.project).filter(Boolean))];
  if (projects.length === 1) return `${projects[0]} ×${g.members.length}`;
  if (projects.length === 2) return projects.join(' + ');
  return `${projects[0]} +${projects.length - 1}`;
}
const membersOf = (key) => (isGroupKey(key) ? [...(groupById(key)?.members || [])] : [key]);
function canMerge(srcKey, dstKey) {
  if (!srcKey || !dstKey || srcKey === dstKey) return false;
  return new Set([...membersOf(dstKey), ...membersOf(srcKey)]).size <= MAX_GROUP;
}
/** Merge the dragged item into the target. Returns the resulting group. */
function mergeItems(srcKey, dstKey) {
  if (!canMerge(srcKey, dstKey)) return null;
  const dst = membersOf(dstKey);
  const all = [...dst, ...membersOf(srcKey).filter((id) => !dst.includes(id))];
  let g = isGroupKey(dstKey) ? groupById(dstKey) : isGroupKey(srcKey) ? groupById(srcKey) : null;
  if (!g) {
    g = { id: 'grp-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: null, members: [] };
    groups.push(g);
  }
  if (isGroupKey(srcKey) && isGroupKey(dstKey)) groups = groups.filter((x) => x.id !== srcKey);
  g.members = all;
  // The group takes the place of the card it was dropped on.
  rowOrder = rowOrder.filter((k) => k === dstKey || k !== srcKey).map((k) => (k === dstKey ? g.id : k));
  resetLayout(g);
  saveGroups();
  return g;
}

/* ---------- Strip ---------- */

const chipEls = new Map();
let stripSig = null;
const STATE_COLOR = { permission: 'var(--perm)', question: 'var(--question)', done: 'var(--done)', running: 'var(--running)', idle: 'var(--muted)' };
const urgentState = (list) => list.reduce((best, s) => (STATES[s.state].rank < STATES[best].rank ? s.state : best), 'idle');

/* A card gets its place when its agent first needs you: a new one joins at the
   end, so the cards you are aiming at never shift. It keeps that place while
   you answer it, while it runs again and when it asks again, and gives it up
   once there is nothing left to do (marked as read). Running agents that have
   not asked for anything yet follow after the placed ones.
   Priority shows through color and pill. */
let rowOrder = []; // keys of the placed cards, left to right
let carded = new Set(); // sessions the row shows now, alone or in a group

/** The session in the main view keeps the card it has, but gets no new one: you are already there. */
const inRow = (s) => !s.away && (s.id !== current || carded.has(s.id));

function hasPlace(key) {
  const busy = (id) => { const s = byId(id); return !!s && s.state !== 'idle' && !s.away; };
  return isGroupKey(key) ? membersOf(key).some(busy) : busy(key) && !groupOf(key);
}

/** What the row shows, left to right: the placed cards (single and group), then the other running ones. */
function stripItems() {
  const grouped = new Set(groups.flatMap((g) => g.members));
  const needs = [], working = [];
  for (const s of sessions) {
    if (!inRow(s) || grouped.has(s.id)) continue;
    if (NEEDS.has(s.state)) needs.push({ kind: 'session', key: s.id, s, order: s.changedAt });
    else if (s.state === 'running') working.push({ kind: 'session', key: s.id, s, order: s.startedAt });
  }
  for (const g of groups) {
    normalizeLayout(g);
    const rows = layoutRows(g).map((ids, r) => ({
      ratio: g.rowRatios[r],
      cells: ids.map((id, i) => ({ s: byId(id), ratio: g.colRatios[r][i] })).filter((c) => c.s),
    })).filter((row) => row.cells.length);
    const members = rows.flatMap((r) => r.cells.map((c) => c.s));
    const others = members.filter(inRow);
    if (!others.some((m) => NEEDS.has(m.state) || m.state === 'running')) continue;
    const needing = others.filter((m) => NEEDS.has(m.state));
    const item = { kind: 'group', key: g.id, g, rows, members, state: urgentState(others), cols: Math.max(...rows.map((r) => r.cells.length)) };
    if (needing.length) needs.push({ ...item, order: Math.min(...needing.map((m) => m.changedAt)) });
    else working.push({ ...item, order: Math.min(...others.filter((m) => m.state === 'running').map((m) => m.startedAt)) });
  }
  rowOrder = rowOrder.filter(hasPlace);
  needs.sort((a, b) => a.order - b.order);
  for (const { key } of needs) if (!rowOrder.includes(key)) rowOrder.push(key);
  const items = new Map([...needs, ...working].map((i) => [i.key, i]));
  const placed = rowOrder.map((key) => items.get(key)).filter(Boolean);
  const running = working.filter((i) => !rowOrder.includes(i.key)).sort((a, b) => a.order - b.order);
  return { placed, running };
}

/** The × on a card. It only puts the card away: the session is not stopped or
    answered, still counts as waiting, and gets a card again when it next has
    something for you. On a finished one it is the same as Mark as read. */
function putAway(sid) {
  const s = byId(sid);
  if (!s) return;
  if (s.state === 'done') markSeen(s); else s.away = true;
  if (groupOf(sid)) takeOutOfGroup(sid);
  renderAll();
}
// A span, as the card itself is a button. Keyboard: Delete on the focused card.
const closeX = (s, cls) => `<span class="${cls}" data-away="${s.id}" data-tip="${s.state === 'done' ? `Mark ${esc(s.project)} as read` : `Hide ${esc(s.project)}`}" aria-hidden="true">` +
  '<svg viewBox="0 0 10 10" width="9" height="9" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><path d="M1.5 1.5l7 7M8.5 1.5l-7 7"/></svg></span>';

// Its tooltip, dark and right above it like the app's own. It waits a moment,
// so a pointer passing over the row doesn't make it flash.
let tipTimer = null;
const hideTip = () => { clearTimeout(tipTimer); tip.hidden = true; };
const tip = document.createElement('div');
tip.className = 'tip';
tip.hidden = true;
tip.setAttribute('aria-hidden', 'true');
document.body.appendChild(tip);
$('#strip').addEventListener('pointerover', (e) => {
  const x = e.pointerType !== 'touch' && !e.buttons && e.target.closest('[data-away]');
  hideTip();
  if (x) tipTimer = setTimeout(() => showTip(x), 250);
});
function showTip(x) {
  if (!x.isConnected || openId) return;
  tip.textContent = x.dataset.tip;
  tip.hidden = false;
  const r = x.getBoundingClientRect(), w = tip.offsetWidth;
  tip.style.left = Math.max(6, Math.min(r.left + r.width / 2 - w / 2, window.innerWidth - w - 6)) + 'px';
  tip.style.top = r.top - tip.offsetHeight - 5 + 'px';
}
for (const type of ['pointerleave', 'pointerdown', 'scroll']) $('#strip').addEventListener(type, hideTip);

/** A small card: state dot + project, with the × on its corner, then what it wants (3 lines).
    The dot carries the state (red approve, amber asked, green review, spinner
    running); the outline is the app's plain neutral border. */
function chipHTML(s) {
  const st = STATES[s.state];
  if (s.state === 'running') {
    return `<div class="c-head"><span class="spin" title="${st.label}"></span><span class="proj">${esc(s.project)}</span></div>
      <div class="c-reason muted">${esc(s.title)}</div>${closeX(s, 'c-x')}`;
  }
  return `<div class="c-head"><span class="sdot ${s.state}" title="${st.label}"></span><span class="proj">${esc(s.project)}</span></div>
    <div class="c-reason">${esc(s.reason)}</div>${closeX(s, 'c-x')}`;
}

/** A group card: name + most urgent state, then a miniature of the group
    window — one tile per agent, sized by the same ratios as its panes. */
function groupCardHTML(item) {
  const st = STATES[item.state];
  const dot = item.state === 'running' ? `<span class="spin" title="${st.label}"></span>` : `<span class="sdot ${item.state}" title="${st.label}"></span>`;
  const tiles = item.rows.map((row) =>
    `<div class="g-row" style="flex-grow:${row.ratio.toFixed(4)}">` +
    row.cells.map(({ s, ratio }) =>
      `<div class="g-tile ${s.state}${landingSids.has(s.id) ? ' landing' : ''}${s.id === current ? ' open-main' : ''}" data-sid="${s.id}" style="flex-grow:${ratio.toFixed(4)};--tc:${s.color}">` +
      `<div class="t-head"><span class="tdot ${s.state}"></span><span class="t-name">${esc(s.project)}</span></div>${closeX(s, 't-x')}` +
      `<div class="t-reason">${esc(s.state === 'running' ? 'Running' : s.state === 'idle' ? 'Idle' : s.reason)}</div></div>`
    ).join('') + '</div>'
  ).join('');
  return `<div class="c-head">${dot}<span class="proj">${esc(groupName(item.g))}</span><span class="c-meta" title="${item.members.length} agents">${item.members.length}</span></div>
    <div class="g-tiles rows-${item.rows.length}">${tiles}</div>`;
}

function ensureChip(item) {
  let el = chipEls.get(item.key);
  if (el) return el;
  el = document.createElement('button');
  el.type = 'button';
  el.className = item.kind === 'group' ? 'chip group merge-in' : 'chip enter';
  el.dataset.id = item.key;
  if (item.kind !== 'group') {
    el.style.setProperty('--c', item.s.color);
    el.setAttribute('aria-keyshortcuts', 'Delete');
  }
  el.addEventListener('animationend', (ev) => { if (ev.animationName !== 'ping') el.classList.remove('enter', 'absorb', 'merge-in'); });
  chipEls.set(item.key, el);
  return el;
}

function pulse(el, cls = 'attention', ms = 3000) {
  el.classList.remove(cls);
  void el.offsetWidth; // restart the animation
  el.classList.add(cls);
  if (cls === 'attention') setTimeout(() => el.classList.remove(cls), ms);
}

function renderStrip() {
  const { placed, running } = stripItems();
  const all = [...placed, ...running];
  carded = new Set(all.flatMap((i) => (i.kind === 'group' ? i.members : [i.s])).map((s) => s.id));
  // Animate positions (FLIP) only when the row's structure changes.
  const sig = all.map((i) => i.key + (i.kind === 'group' ? `(${i.members.length})` : '')).join('|') + '#' + placed.length;
  const flip = stripSig !== null && sig !== stripSig && !reducedMotion();
  const before = flip ? snapshotChipRects() : null;
  stripSig = sig;

  const keep = new Set();
  const place = (list, container) => {
    list.forEach((item) => {
      keep.add(item.key);
      const el = ensureChip(item);
      const html = item.kind === 'group' ? groupCardHTML(item) : chipHTML(item.s);
      if (el.dataset.html !== html) { el.innerHTML = html; el.dataset.html = html; }
      const state = item.kind === 'group' ? item.state : item.s.state;
      if (el.dataset.state !== state) {
        el.classList.remove(...Object.keys(STATES));
        el.classList.add(state);
        el.dataset.state = state;
      }
      if (item.kind === 'group') {
        el.style.setProperty('--c', STATE_COLOR[state]);
        el.classList.toggle('g2', item.cols === 2);
        el.classList.toggle('g3', item.cols >= 3);
        el.setAttribute('aria-label', `Group ${groupName(item.g)}: ${item.members.length} agents, ${STATES[state].label}`);
      }
      const isOpen = item.kind === 'group' ? item.members.some((m) => m.id === current) : item.s.id === current;
      el.classList.toggle('open-main', isOpen);
      if (isOpen) el.setAttribute('aria-current', 'true'); else el.removeAttribute('aria-current');
      el.classList.toggle('lifted', liftedId === item.key);
      const arrivals = (item.kind === 'group' ? item.members : [item.s]).filter((m) => m.justArrived);
      if (arrivals.length) { arrivals.forEach((m) => { m.justArrived = false; }); pulse(el); }
      if (el.parentNode !== container) container.appendChild(el);
    });
    // keep DOM order = list order
    list.forEach((item, i) => {
      const el = chipEls.get(item.key);
      if (container.children[i] !== el) container.insertBefore(el, container.children[i] || null);
    });
  };
  place(placed, $('#chipsPlaced'));
  place(running, $('#chipsRunning'));
  for (const [key, el] of chipEls) {
    if (keep.has(key)) continue;
    chipEls.delete(key);
    leaveChip(el);
  }
  if (flip) playFlip(before);

  const n = sessions.filter((s) => (s.away || inRow(s)) && NEEDS.has(s.state)).length;
  const count = $('#needCount');
  count.textContent = n ? `${n} need${n === 1 ? 's' : ''} you` : 'All clear';
  count.classList.toggle('has', n > 0);
  noteNeedCount(n);
  $('#stripSep').classList.toggle('hidden', !(placed.length && running.length));
  $('.tray').classList.toggle('empty', !all.length);
  document.title = n ? `(${n}) Claude Attention Tabs (mockup)` : 'Claude Attention Tabs (mockup)';
  updateStripFade();
}

/* ---------- Hiding the row ----------
   The count in the top bar doubles as a toggle: the row of cards slides up
   under the bar (the close curve) and back down (the open curve).
   Remembered in this browser. While hidden, popups grow out of and shrink back
   into the count, and the count pings when something new needs you. */

const TRAY_KEY = 'attentionTabs.trayCollapsed';
let trayCollapsed = (() => { try { return localStorage.getItem(TRAY_KEY) === '1'; } catch { return false; } })();
let trayAnim = null;
let lastNeedCount = null;

function syncTrayToggle() {
  const b = $('#trayToggle');
  b.setAttribute('aria-expanded', String(!trayCollapsed));
  b.title = trayCollapsed ? 'Show the cards' : 'Hide the cards';
  b.classList.toggle('collapsed', trayCollapsed);
}

function setTrayCollapsed(on) {
  if (on === trayCollapsed) return;
  trayCollapsed = on;
  try { localStorage.setItem(TRAY_KEY, on ? '1' : '0'); } catch {}
  syncTrayToggle();
  const tray = $('#tray');
  const strip = $('#strip');
  // Start from wherever it is now, so a quick second click reverses smoothly.
  const fromH = tray.getBoundingClientRect().height;
  const fromBorder = getComputedStyle(tray).borderBottomWidth;
  trayAnim?.tray.cancel();
  trayAnim?.strip.cancel();
  tray.classList.toggle('collapsed', on);
  if (reducedMotion() || tray.classList.contains('empty')) { trayAnim = null; return; }
  const toH = on ? 0 : tray.getBoundingClientRect().height;
  const toBorder = on ? '0px' : getComputedStyle(tray).borderBottomWidth;
  const m = on ? MOTION.overlayClose : MOTION.overlayOpen;
  const opts = { duration: dur(on ? 'overlayClose' : 'overlayOpen'), easing: m.easing };
  tray.classList.add('sliding');
  const a = tray.animate([{ height: fromH + 'px', borderBottomWidth: fromBorder }, { height: toH + 'px', borderBottomWidth: toBorder }], opts);
  const shown = { opacity: 1, transform: 'none' }, hidden = { opacity: 0, transform: 'translateY(-10px)' };
  const s = strip.animate(on ? [shown, hidden] : [hidden, shown], { ...opts, fill: 'backwards' });
  trayAnim = { tray: a, strip: s };
  a.onfinish = () => { tray.classList.remove('sliding'); if (trayAnim?.tray === a) trayAnim = null; updateStripFade(); };
  a.oncancel = () => tray.classList.remove('sliding');
}

$('#trayToggle').addEventListener('click', () => setTrayCollapsed(!trayCollapsed));
$('#tray').classList.toggle('collapsed', trayCollapsed);
syncTrayToggle();

/** While the row is hidden, a new "needs you" makes the count ping. */
function noteNeedCount(n) {
  if (trayCollapsed && lastNeedCount !== null && n > lastNeedCount) {
    const b = $('#trayToggle');
    b.classList.remove('ping');
    void b.offsetWidth;
    b.classList.add('ping');
  }
  lastNeedCount = n;
}

/** Where a popup grows from / shrinks into: its card, or the count while the row is hidden. */
const anchorFor = (id) => (trayCollapsed ? $('#trayToggle') : chipEls.get(id));

function snapshotChipRects() {
  const m = new Map();
  for (const [key, el] of chipEls) if (el.isConnected) m.set(key, el.getBoundingClientRect());
  return m;
}

/** Slide cards whose position changed from where they were to where they are. */
function playFlip(before) {
  for (const [key, el] of chipEls) {
    const b = before.get(key);
    if (!b || !el.isConnected || el.classList.contains('lifted') || el.classList.contains('drag-source')) continue;
    el.getAnimations().forEach((a) => { if (a.id === 'flip') a.cancel(); });
    const a = el.getBoundingClientRect();
    const dx = b.left - a.left, dy = b.top - a.top;
    if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) continue;
    const anim = el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0px, 0px)' }],
      { duration: dur('overlayOpen'), easing: MOTION.overlayOpen.easing });
    anim.id = 'flip';
  }
}

/** A card leaving the row collapses its slot so the others slide over smoothly. */
function leaveChip(el) {
  if (el.dataset.instant || reducedMotion() || !el.isConnected) { el.remove(); return; }
  el.dataset.leaving = '1';
  el.style.pointerEvents = 'none';
  el.getAnimations().forEach((a) => a.cancel());
  const cs = getComputedStyle(el);
  const gap = parseFloat(getComputedStyle(el.parentElement).columnGap) || 8;
  el.style.overflow = 'hidden';
  el.animate([
    { opacity: cs.opacity, transform: 'scale(1)', width: el.offsetWidth + 'px', paddingLeft: cs.paddingLeft, paddingRight: cs.paddingRight, borderLeftWidth: cs.borderLeftWidth, borderRightWidth: cs.borderRightWidth, marginRight: '0px' },
    { opacity: 0, transform: 'scale(.92)', width: '0px', paddingLeft: '0px', paddingRight: '0px', borderLeftWidth: '0px', borderRightWidth: '0px', marginRight: `-${gap}px` },
  ], { duration: dur('overlayClose'), easing: MOTION.overlayClose.easing, fill: 'forwards' }).onfinish = () => el.remove();
}

function updateStripFade() {
  const strip = $('#strip');
  strip.classList.toggle('overflow', strip.scrollWidth > strip.clientWidth + 1);
  strip.classList.toggle('at-end', strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 2);
}
$('#strip').addEventListener('scroll', updateStripFade);
// Mouse wheel scrolls the strip sideways.
$('#strip').addEventListener('wheel', (e) => {
  const strip = e.currentTarget;
  if (strip.scrollWidth > strip.clientWidth && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
    e.preventDefault();
    strip.scrollLeft += e.deltaY;
  }
}, { passive: false });

/* ---------- Conversation rendering (shared) ---------- */

function messagesHTML(s, limit) {
  const list = limit ? s.messages.slice(-limit) : s.messages;
  const earlier = limit && s.messages.length > limit ? `<div class="earlier">${s.messages.length - limit} earlier messages</div>` : '';
  return earlier + list.map((m) => `<div class="msg ${m.role}">${fmt(m.text)}</div>`).join('');
}

function pendingHTML(s) {
  if (s.state !== 'permission' || !s.pending) return '';
  return `<div class="pending">
    <div class="lbl">Wants to run</div>
    <pre>${esc(s.pending.command)}</pre>
    <div class="acts">
      <button class="btn primary" data-act="allow">Allow</button>
      <button class="btn" data-act="deny">Deny</button>
    </div>
  </div>`;
}

/* ---------- Main chat ---------- */

let renderedChatV = -1;
const drafts = {}; // unsent text per session in the main chat

function renderChat() {
  const s = byId(current);
  renderedChatV = s.v;
  $('#currentTitle').textContent = s.title;
  const chat = $('#chat');
  // Keep each session's unsent text, caret and focus across re-renders, and
  // never carry one session's draft into another.
  const prevTa = chat.querySelector('textarea');
  const sameSession = chat.dataset.id === s.id;
  if (prevTa && chat.dataset.id) drafts[chat.dataset.id] = prevTa.value;
  const hadFocus = sameSession && prevTa && document.activeElement === prevTa;
  const sel = hadFocus ? [prevTa.selectionStart, prevTa.selectionEnd] : null;
  const draft = drafts[s.id] || '';
  chat.dataset.id = s.id;
  chat.innerHTML = `<div class="chat-inner">
    <div class="chat-head">${esc(s.project)} · <span class="pill ${s.state}">${STATES[s.state].label}</span></div>
    <div class="msgs">${messagesHTML(s)}</div>
    ${pendingHTML(s)}
    ${s.state === 'done' ? '<div class="chat-seen"><button class="btn" data-act="seen">Mark as read</button></div>' : ''}
    <div class="composer">
      <textarea rows="1" placeholder="Reply…"></textarea>
      <button class="btn primary" data-act="send">Send</button>
    </div>
  </div>`;
  const ta = chat.querySelector('textarea');
  ta.value = draft;
  autoGrow(ta);
  if (hadFocus) { ta.focus({ preventScroll: true }); ta.setSelectionRange(sel[0], sel[1]); }
  ta.addEventListener('input', () => { autoGrow(ta); drafts[s.id] = ta.value; });
  ta.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); sendMain(); }
  });
  chat.querySelector('[data-act="send"]').onclick = sendMain;
  chat.querySelector('[data-act="seen"]')?.addEventListener('click', () => { markSeen(s); renderAll(); });
  chat.querySelector('[data-act="allow"]')?.addEventListener('click', () => { respond(s, { decision: 'allow' }); renderAll(); });
  chat.querySelector('[data-act="deny"]')?.addEventListener('click', () => { respond(s, { decision: 'deny' }); renderAll(); });
  chat.scrollTop = chat.scrollHeight;

  function sendMain() {
    const text = ta.value;
    if (!text.trim()) return;
    ta.value = '';
    drafts[s.id] = '';
    respond(s, { text });
    renderAll();
  }
}

function setCurrent(id) {
  if (openId) closePopover(false);
  // One that finished in front of you, with no card of its own, is read already.
  const left = byId(current);
  if (left.id !== id && left.state === 'done' && !carded.has(left.id)) markSeen(left);
  current = id;
  byId(id).unread = false;
  renderAll();
}

/* ---------- Sidebar ---------- */

function renderSidebar() {
  const groups = new Map();
  for (const s of sessions) {
    if (!groups.has(s.project)) groups.set(s.project, []);
    groups.get(s.project).push(s);
  }
  const html = [...groups].map(([proj, list]) =>
    `<div class="side-group">${esc(proj)}</div>` +
    list.map((s) => `<button class="side-item ${s.id === current ? 'current' : ''}" data-id="${s.id}">
      <span class="sdot ${s.state}"></span><span class="t">${esc(s.title)}</span></button>`).join('')
  ).join('');
  const list = $('#sideList');
  list.innerHTML = html;
  list.querySelectorAll('.side-item').forEach((b) => (b.onclick = () => setCurrent(b.dataset.id)));
}

/* ---------- Popover motion ----------
   Open: the popup is laid out at its final size and scaled up out of the
   card's slot by transform, its content fading in. Close: a shell holding a
   copy of the card shrinks from wherever the popup is now into the card's
   slot, the card copy fading in. Either can interrupt the other mid-flight
   and continues from the current on-screen rect. */

const MOTION = {
  overlayOpen:  { desktop: 340, coarse: 300, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' },
  overlayClose: { desktop: 300, coarse: 280, easing: 'cubic-bezier(0.36, 0.66, 0.04, 1)' },
  contentFade:  { desktop: 220, coarse: 220, easing: 'ease-out' },
};
const mq = (q) => window.matchMedia?.(q).matches;
const reducedMotion = () => mq('(prefers-reduced-motion: reduce)');
const coarse = () => mq('(pointer: coarse)') || mq('(hover: none)');
const dur = (name) => (reducedMotion() ? 1 : coarse() ? MOTION[name].coarse : MOTION[name].desktop);

const pop = $('#popover');
const scrim = $('#scrim');
let renderedPopV = -1;
let liftedId = null;     // the card whose slot is empty while its popup is out
let popAnim = null;      // the running open animation
let closing = null;      // { id, shell, anim } while a close is in flight
let openedAt = 0;
let expandTimer = null;

const rectOf = (el) => { const r = el.getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height }; };

/** Transform that makes a box laid out at `to` appear at `from`. */
function rectToTransform(from, to) {
  const sx = from.width / Math.max(to.width, 1);
  const sy = from.height / Math.max(to.height, 1);
  return `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${sx}, ${sy})`;
}

const POP_RADIUS = 16, CARD_RADIUS = 12;

/**
 * Keyframes that move a box laid out at `layout` from rect `a` to rect `b`
 * while its *visible* corner radius goes from `ra` to `rb`. Scaling a box
 * scales its corners too, so the radius is divided by the current scale on
 * each axis (elliptical radius). Sampled so radius and transform stay in step;
 * the animation's easing is applied on top. `extra(p)` adds other properties.
 */
function morphFrames(layout, a, b, ra, rb, extra = () => ({}), steps = 16) {
  const lerp = (x, y, p) => x + (y - x) * p;
  const frames = [];
  for (let i = 0; i <= steps; i++) {
    const p = i / steps;
    const v = { left: lerp(a.left, b.left, p), top: lerp(a.top, b.top, p), width: lerp(a.width, b.width, p), height: lerp(a.height, b.height, p) };
    const sx = v.width / Math.max(layout.width, 1);
    const sy = v.height / Math.max(layout.height, 1);
    const r = lerp(ra, rb, p);
    frames.push({
      offset: p,
      transform: rectToTransform(v, layout),
      borderRadius: `${(r / sx).toFixed(2)}px / ${(r / sy).toFixed(2)}px`,
      ...extra(p),
    });
  }
  return frames;
}

function togglePopover(id) {
  if (openId === id) return closePopover(true);
  if (openId) closePopover(false);
  openPopover(id);
}

/* ---------- Popup size: centered, resizable from any corner, remembered ----------
   A corner drag resizes like a desktop window (the opposite corner stays put),
   min 320×400, max viewport − 24px, and an expand toggle for full size. */

const SIZE_KEY = 'attentionTabs.popupSize';
const MIN_W = 320, MIN_H = 400, EDGE = 12;
let popSize = loadPopSize();   // the "normal" size the user last chose
let popExpanded = false;       // full-size toggle

function loadPopSize() {
  try {
    const v = JSON.parse(localStorage.getItem(SIZE_KEY) || 'null');
    if (v && v.w > 0 && v.h > 0) return v;
  } catch { /* storage is optional */ }
  return null;
}
function savePopSize() {
  try { localStorage.setItem(SIZE_KEY, JSON.stringify(popSize)); } catch { /* optional */ }
}

function defaultPopSize() {
  return { w: Math.min(760, window.innerWidth * 0.62), h: Math.min(720, window.innerHeight * 0.8) };
}

const openGroup = () => (isGroupKey(openId) ? groupById(openId) : null);
const popBaseSize = () => { const g = openGroup(); return g ? g.size || defaultGroupSize(g) : popSize || defaultPopSize(); };
const minSizeFor = (key) => { const g = isGroupKey(key) ? groupById(key) : null; return g ? groupMinSize(g) : { w: MIN_W, h: MIN_H }; };
const popMinSize = () => minSizeFor(openId);

function clampSize({ w, h }, key = openId) {
  const m = minSizeFor(key);
  const maxW = Math.max(200, window.innerWidth - EDGE * 2), maxH = Math.max(200, window.innerHeight - EDGE * 2);
  const minW = Math.min(m.w, maxW), minH = Math.min(m.h, maxH);
  return { w: Math.round(Math.min(maxW, Math.max(minW, w))), h: Math.round(Math.min(maxH, Math.max(minH, h))) };
}

/** The size a window opens at (single or group), as layoutPopover would give it. */
function sizeFor(key) {
  const g = isGroupKey(key) ? groupById(key) : null;
  const full = { w: window.innerWidth - EDGE * 2, h: window.innerHeight - EDGE * 2 };
  return clampSize(popExpanded ? full : g ? g.size || defaultGroupSize(g) : popSize || defaultPopSize(), key);
}

/* Where the window sits: centered, plus wherever you dragged it by its header.
   Remembered in this browser (every window opens there). Full size ignores it. */
const OFFSET_KEY = 'attentionTabs.popupOffset';
let popOffset = (() => {
  try { const v = JSON.parse(localStorage.getItem(OFFSET_KEY) || 'null'); if (v && Number.isFinite(v.x) && Number.isFinite(v.y)) return v; } catch {}
  return { x: 0, y: 0 };
})();
function savePopOffset() { try { localStorage.setItem(OFFSET_KEY, JSON.stringify(popOffset)); } catch {} }

/** Top-left of a w×h window: centered plus the drag offset, always fully on screen. */
function placeAt(w, h) {
  const vw = window.innerWidth, vh = window.innerHeight;
  const off = popExpanded ? { x: 0, y: 0 } : popOffset;
  const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), Math.max(lo, hi));
  const left = clamp((vw - w) / 2 + off.x, EDGE, vw - w - EDGE);
  const top = clamp((vh - h) / 2 + off.y, EDGE, vh - h - EDGE);
  return { left: Math.round(left), top: Math.round(top) };
}

/** Size and place the popup. */
function layoutPopover(size) {
  const full = { w: window.innerWidth - EDGE * 2, h: window.innerHeight - EDGE * 2 };
  const { w, h } = clampSize(size || (popExpanded ? full : popBaseSize()));
  const at = placeAt(w, h);
  pop.style.width = w + 'px';
  pop.style.height = h + 'px';
  pop.style.left = at.left + 'px';
  pop.style.top = at.top + 'px';
  pop.classList.toggle('expanded', popExpanded);
  renderPeeks();
}

/** Toggle full size, animated on the overlay curve. */
function toggleExpand() {
  if (!openId) return;
  settleOpening(); // expanding mid-open would fight the open transform
  popExpanded = !popExpanded;
  setExpandButton();
  animateLayout();
}

/** Move/resize the popup to its current target size on the overlay curve. */
function animateLayout() {
  pop.style.transition = ['width', 'height', 'left', 'top']
    .map((p) => `${p} ${dur('overlayOpen')}ms ${MOTION.overlayOpen.easing}`).join(', ');
  layoutPopover();
  clearTimeout(expandTimer); // a quick second toggle must not cut the first one short
  expandTimer = setTimeout(() => { pop.style.transition = ''; }, dur('overlayOpen') + 20);
}

/** Jump an in-flight open to its end state. */
function settleOpening() {
  popAnim?.finish();
  pop.querySelector('.pop-inner')?.getAnimations().forEach((a) => a.finish());
}

/** Drag a corner: that corner follows the pointer and the opposite corner stays
    put, as in macOS and Windows. One update per frame; stays on screen. */
function startResize(handle, startX, startY) {
  // Grabbing a corner mid-open (or mid-expand) settles the popup at once,
  // so the drag starts from its real size.
  settleOpening();
  clearTimeout(expandTimer);
  pop.style.transition = 'none';
  const r = pop.getBoundingClientRect();
  const dirX = startX >= r.left + r.width / 2 ? 1 : -1;
  const dirY = startY >= r.top + r.height / 2 ? 1 : -1;
  let x = startX, y = startY, frame = null;
  pop.style.transition = '';
  pop.classList.add('resizing');
  handle.classList.add('active');
  document.body.style.cursor = getComputedStyle(handle).cursor;

  const apply = () => {
    frame = null;
    if (popExpanded) { popExpanded = false; setExpandButton(); }
    const vw = window.innerWidth, vh = window.innerHeight;
    // Room on the dragged side, measured from the fixed corner.
    const roomW = dirX > 0 ? vw - EDGE - r.left : r.right - EDGE;
    const roomH = dirY > 0 ? vh - EDGE - r.top : r.bottom - EDGE;
    const { w, h } = clampSize({
      w: Math.min(roomW, r.width + (x - startX) * dirX),
      h: Math.min(roomH, r.height + (y - startY) * dirY),
    });
    const left = dirX > 0 ? r.left : r.right - w;
    const top = dirY > 0 ? r.top : r.bottom - h;
    popOffset = { x: left - (vw - w) / 2, y: top - (vh - h) / 2 };
    layoutPopover({ w, h });
  };
  const move = (e) => {
    const p = e.touches ? e.touches[0] : e;
    x = p.clientX; y = p.clientY;
    if (frame === null) frame = requestAnimationFrame(apply);
    if (e.cancelable && e.touches) e.preventDefault();
  };
  const up = () => {
    if (frame !== null) { cancelAnimationFrame(frame); apply(); }
    const now = pop.getBoundingClientRect();
    const g = openGroup();
    if (g) { g.size = { w: now.width, h: now.height }; saveGroups(); }
    else { popSize = { w: now.width, h: now.height }; savePopSize(); }
    savePopOffset(); // the window moved too: its fixed corner stayed where it was
    pop.classList.remove('resizing');
    pop.style.transition = '';
    handle.classList.remove('active');
    document.body.style.cursor = '';
    document.removeEventListener('mousemove', move);
    document.removeEventListener('mouseup', up);
    document.removeEventListener('touchmove', move);
    document.removeEventListener('touchend', up);
    document.removeEventListener('touchcancel', up);
  };
  document.addEventListener('mousemove', move);
  document.addEventListener('mouseup', up);
  document.addEventListener('touchmove', move, { passive: false });
  document.addEventListener('touchend', up);
  document.addEventListener('touchcancel', up);
}

// Two diagonal arrows: expand / restore.
const ICON_EXPAND = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>';
const ICON_SHRINK = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7"/></svg>';
const svgIcon = (d, size = 14) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
const ICON_OPEN_FULL = svgIcon('M14 4h6v6M20 4l-8 8M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5');
const ICON_TAKE_OUT = svgIcon('M9 20H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h4M15 16l4-4-4-4M19 12H9');
const ICON_SEEN = svgIcon('M20 6 9 17l-5-5');
const ICON_SEND = svgIcon('M12 19V5M5 12l7-7 7 7', 15);

function showScrim(on) {
  scrim.classList.toggle('show', on);
}

function openPopover(id) {
  const group = isGroupKey(id) ? groupById(id) : null;
  const s = group ? null : byId(id);
  if (!group && !s) return;
  if (switching) switching.finish();
  hideMenu();
  popAnim?.cancel();

  // Reopening a card that is still shrinking back: grow from where it is now.
  let from = null;
  if (closing) {
    if (closing.id === id) from = rectOf(closing.shell);
    closing.anim.cancel();
    closing.shell.remove();
    closing = null;
  }

  openId = id;
  openedAt = performance.now();
  pop.classList.remove('answered', 'switching');
  pop.classList.toggle('group-window', !!group);
  if (group) buildGroupPopover(group); else buildPopover(s);
  const chip = trayCollapsed ? null : chipEls.get(id);
  chip?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
  from = from || rectOf(anchorFor(id));
  pop.hidden = false;
  pop.style.transform = '';
  layoutPopover();
  pop.querySelectorAll('textarea').forEach(autoGrow);
  const to = rectOf(pop);
  liftedId = chip ? id : null;
  renderStrip();
  showScrim(true);
  setTimeout(() => { if (openId === id) focusFirstReply(); }, dur('overlayOpen') - 60);
  renderPeeks();
  if (!from) return;

  pop.querySelector('.pop-inner').animate([{ opacity: 0 }, { opacity: 1 }], { duration: dur('contentFade'), easing: MOTION.contentFade.easing });
  popAnim = pop.animate(
    morphFrames(to, from, to, CARD_RADIUS, POP_RADIUS, (p) => ({ opacity: 0.98 + 0.02 * p })),
    { duration: dur('overlayOpen'), easing: MOTION.overlayOpen.easing }
  );
  popAnim.onfinish = () => { popAnim = null; };
}

/** A card-shaped shell with a copy of the card inside, laid out at the card's rect. */
function makeShell(chip, rect) {
  const shell = document.createElement('div');
  shell.className = 'close-shell';
  shell.style.cssText = `left:${rect.left}px; top:${rect.top}px; width:${rect.width}px; height:${rect.height}px;`;
  shell.style.setProperty('--c', chip.style.getPropertyValue('--c'));
  const copy = chip.cloneNode(true);
  copy.classList.remove('lifted', 'enter', 'attention');
  copy.removeAttribute('data-id');
  copy.setAttribute('aria-hidden', 'true');
  copy.tabIndex = -1;
  shell.appendChild(copy);
  document.body.appendChild(shell);
  return { shell, copy };
}

/** Close; when animate, it shrinks from where it is now back into its card's place in the row. */
function closePopover(animate, onDone) {
  paneDrag?.cancel();
  if (switching) switching.finish();
  dropAllPeeks();
  const id = openId;
  openId = null;
  showScrim(false);
  if (!id || pop.hidden) { liftedId = null; renderStrip(); onDone?.(); return; }

  const from = rectOf(pop); // includes any in-flight open transform
  popAnim?.cancel();
  popAnim = null;
  if (animate && trayCollapsed && !reducedMotion()) return closeIntoCount(from, onDone);
  pop.hidden = true;
  renderStrip(); // the card's place may have shifted if one before it left
  const chip = chipEls.get(id);
  if (!animate || !chip || reducedMotion()) {
    liftedId = null;
    renderStrip();
    onDone?.();
    return;
  }

  chip.scrollIntoView({ inline: 'nearest', block: 'nearest' });
  const to = rectOf(chip);
  const { shell, copy } = makeShell(chip, to);
  const d = dur('overlayClose');
  const ease = MOTION.overlayClose.easing;
  // The last frame must match the real card exactly, or swapping them blinks:
  // fade the copy to the card's own opacity (a running card is faded), and
  // end the shell's fill on the row's background so a faded copy reads the same.
  const cardOpacity = Number(getComputedStyle(copy).opacity) || 1;
  const css = getComputedStyle(document.documentElement);
  const surface = css.getPropertyValue('--surface').trim();
  const rowBg = getComputedStyle($('.tray')).backgroundColor;
  // The card copy fades in (fully by 95%). Its outline must
  // not grow with the shell's scale: browsers round border widths up to 1px, so
  // during the motion the outline is drawn as an inset shadow (fractional,
  // counter-scaled) and the real border takes over on the last frame.
  const cs = getComputedStyle(copy);
  const borderW = parseFloat(cs.borderTopWidth) || 0;
  const borderC = cs.borderTopColor;
  const baseShadow = cs.boxShadow === 'none' ? '0 0 0 0 transparent' : cs.boxShadow;
  copy.animate(
    morphFrames(to, from, to, POP_RADIUS, CARD_RADIUS, (p) => ({ opacity: Math.min(1, p / 0.95) * cardOpacity }))
      .map((f) => {
        const [, sx, sy] = /scale\(([^,]+), ([^)]+)\)/.exec(f.transform).map(Number);
        const last = f.offset === 1;
        const ring = last ? 0 : borderW / ((sx + sy) / 2);
        return {
          offset: f.offset, opacity: f.opacity, borderRadius: f.borderRadius,
          borderWidth: last ? `${borderW}px` : '0px',
          boxShadow: `${baseShadow}, inset 0 0 0 ${ring.toFixed(3)}px ${borderC}`,
        };
      }),
    { duration: d, easing: ease, fill: 'forwards' }
  );
  const endBg = cardOpacity < 1 ? rowBg : surface;
  const anim = shell.animate(
    morphFrames(to, from, to, POP_RADIUS, CARD_RADIUS, (p) => ({ backgroundColor: p < 1 ? surface : endBg })),
    { duration: d, easing: ease, fill: 'forwards' }
  );
  closing = { id, shell, anim };
  anim.onfinish = () => {
    // Show the real card at once (no fade-in), then drop the shell only after
    // the card has painted: 4 frames + 32ms.
    const card = chipEls.get(id);
    card?.classList.add('restoring');
    liftedId = null;
    renderStrip();
    afterFrames(4, () => setTimeout(() => {
      shell.remove();
      card?.classList.remove('restoring');
      if (closing?.shell === shell) closing = null;
    }, 32));
    onDone?.();
  };
}

/** Row hidden: the popup shrinks into the count in the top bar, fading as it goes. */
function closeIntoCount(from, onDone) {
  const layout = rectOf(pop);
  const to = rectOf($('#trayToggle'));
  pop.classList.add('switching'); // no clicks while it leaves
  const a = pop.animate(
    morphFrames(layout, from, to, POP_RADIUS, to.height / 2, (p) => ({ opacity: Math.max(0, 1 - p / 0.7) })),
    { duration: dur('overlayClose'), easing: MOTION.overlayClose.easing, fill: 'forwards' }
  );
  popAnim = a;
  a.onfinish = () => {
    pop.hidden = true;
    a.cancel();
    pop.classList.remove('switching');
    if (popAnim === a) popAnim = null;
    liftedId = null;
    renderStrip();
    onDone?.();
  };
}

function afterFrames(n, fn) {
  if (n <= 0) return fn();
  requestAnimationFrame(() => afterFrames(n - 1, fn));
}

/* ---------- Popup content ----------
   Built once per open; later changes to the session update it in place, so
   the reply box keeps its focus and text, scroll position is kept, and no
   element is swapped out from under a click. All clicks go through one
   delegated handler on the popup. */

function buildPopover(s, root = pop) {
  root.innerHTML = `
    <div class="pop-resize tl" data-corner></div><div class="pop-resize tr" data-corner></div>
    <div class="pop-resize bl" data-corner></div><div class="pop-resize br" data-corner></div>
    <div class="pop-inner">
    <div class="pop-head">
      <span class="pane-dot sdot"></span>
      <div class="who"><div class="proj"></div><div class="title"></div></div>
      <button type="button" class="icon-btn" data-act="seen" title="Mark as read" aria-label="Mark as read">${ICON_SEEN}</button>
      <button type="button" class="icon-btn" data-act="full" title="Open session" aria-label="Open session">${ICON_OPEN_FULL}</button>
      <button type="button" class="icon-btn expand" data-act="expand"></button>
      <button type="button" class="icon-btn" data-act="close" title="Close (Esc)" aria-label="Close">×</button>
    </div>
    <div class="pop-msgs"></div>
    <div class="pop-pending"></div>
    <div class="pop-compose">
      <div class="reply-box">
        <textarea rows="1"></textarea>
        <button type="button" class="send-btn" data-act="send" title="Send (Enter)" aria-label="Send">${ICON_SEND}</button>
      </div>
    </div></div>`;
  root.dataset.id = s.id;
  root.dataset.sid = s.id;
  root.style.setProperty('--c', s.color);
  root.querySelector('.proj').textContent = s.project;
  root.querySelector('.title').textContent = s.title;
  root.querySelector('textarea').value = popDrafts[s.id] || '';
  setExpandButton(root);
  updatePane(root, s, { scrollToEnd: true });
}

/** Refresh one session's view: the single popup (root = pop) or a group pane. */
function updatePane(root, s, { scrollToEnd = false } = {}) {
  root.dataset.v = s.v;
  if (root === pop) renderedPopV = s.v;
  else root.dataset.state = s.state; // a group pane's outline follows its state
  const st = STATES[s.state];
  const dot = root.querySelector('.pane-dot');
  if (dot) { dot.className = `pane-dot sdot ${s.state}`; dot.title = st.label; dot.setAttribute('aria-label', st.label); }

  const msgs = root.querySelector('.pop-msgs');
  const atEnd = msgs.scrollTop + msgs.clientHeight >= msgs.scrollHeight - 24;
  msgs.innerHTML = messagesHTML(s);
  if (scrollToEnd || atEnd) msgs.scrollTop = msgs.scrollHeight;

  root.querySelector('.pop-pending').innerHTML = pendingHTML(s);
  root.querySelector('[data-act="seen"]').hidden = s.state !== 'done';
  root.querySelector('textarea').placeholder = s.state === 'running' ? `Message ${s.project}…` : `Reply to ${s.project}…`;
}

/** Bring whatever is open up to date with its sessions (cheap version checks). */
function refreshOpenPopover() {
  if (!openId || pop.hidden || switching) return;
  renderPeeks();
  if (isGroupKey(openId)) {
    pop.querySelectorAll('.pane[data-sid]').forEach((pane) => {
      const s = byId(pane.dataset.sid);
      if (s && Number(pane.dataset.v) !== s.v) updatePane(pane, s);
    });
    updateGroupHead();
  } else {
    const s = byId(openId);
    if (s && s.v !== renderedPopV) updatePane(pop, s);
  }
}

function focusFirstReply() {
  const panes = [...pop.querySelectorAll('.pane[data-sid]')];
  const waiting = panes.find((p) => ['permission', 'question'].includes(byId(p.dataset.sid)?.state));
  ((waiting || panes[0] || pop).querySelector('textarea'))?.focus({ preventScroll: true });
}

function setExpandButton(root = pop) {
  const b = root.querySelector('[data-act="expand"]');
  if (!b) return;
  b.innerHTML = popExpanded ? ICON_SHRINK : ICON_EXPAND;
  b.title = popExpanded ? 'Restore size' : 'Expand to full size';
  b.setAttribute('aria-label', b.title);
  b.setAttribute('aria-pressed', String(popExpanded));
}

/** Answer the open session and send the popup back into its card. */
function answerOpen(answer) {
  const s = openId && byId(openId);
  if (!s || pop.classList.contains('answered')) return;
  pop.classList.add('answered'); // ignore repeat clicks while it closes
  respond(s, answer);
  pop.querySelector('textarea').value = '';
  delete popDrafts[s.id];
  renderSidebar();
  if (current === s.id) renderChat();
  closePopover(true);
}

pop.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-act]');
  if (!btn || !openId || !pop.contains(btn)) return;
  const root = btn.closest('[data-sid]');
  const s = root && byId(root.dataset.sid);
  const ta = root?.querySelector('textarea');
  switch (btn.dataset.act) {
    case 'close': closePopover(true); break;
    case 'expand': toggleExpand(); break;
    case 'ungroup': { const g = openGroup(); if (g) closePopover(true, () => dissolveGroup(g)); break; }
    case 'take-out': if (s) takeOutOfGroup(s.id); break;
    case 'full': if (s) setCurrent(s.id); break;
    case 'seen':
      if (!s) break;
      if (isGroupKey(openId)) { markSeen(s); afterPaneAnswer(root, s); }
      else closePopover(true, () => { markSeen(s); renderAll(); });
      break;
    case 'allow': case 'deny': if (s) answerIn(root, s, { decision: btn.dataset.act, text: ta.value }); break;
    case 'send':
      if (!s) break;
      if (ta.value.trim()) answerIn(root, s, { text: ta.value });
      else ta.focus();
      break;
  }
});

/** Answer a session. A single popup shrinks back; a group window stays open. */
function answerIn(root, s, answer) {
  if (!isGroupKey(openId)) return answerOpen(answer);
  respond(s, answer);
  const ta = root.querySelector('textarea');
  ta.value = '';
  autoGrow(ta);
  delete popDrafts[s.id];
  afterPaneAnswer(root, s);
}
function afterPaneAnswer(root, s) {
  updatePane(root, s);
  updateGroupHead();
  renderSidebar();
  renderStrip();
  if (current === s.id) renderChat();
}

pop.addEventListener('input', (e) => {
  if (!e.target.matches('textarea')) return;
  autoGrow(e.target);
  const sid = e.target.closest('[data-sid]')?.dataset.sid;
  if (sid) popDrafts[sid] = e.target.value; // kept when you switch windows or close
});
pop.addEventListener('keydown', (e) => {
  if (!e.target.matches('textarea') || e.key !== 'Enter' || e.shiftKey || e.isComposing) return;
  e.preventDefault();
  const root = e.target.closest('[data-sid]');
  const s = root && byId(root.dataset.sid);
  if (s && e.target.value.trim()) answerIn(root, s, { text: e.target.value });
});

const startCornerDrag = (e) => {
  const h = e.target.closest('[data-corner]');
  if (!h || !openId) return;
  const pt = e.touches ? e.touches[0] : e;
  if (!pt || (!e.touches && e.button !== 0)) return;
  e.preventDefault();
  e.stopPropagation();
  startResize(h, pt.clientX, pt.clientY);
};
pop.addEventListener('mousedown', startCornerDrag);
pop.addEventListener('touchstart', startCornerDrag, { passive: false });

/* ---------- Side windows ----------
   While a window is open, the windows before and after it (in the row's
   "needs you" order) wait at the sides, smaller and dimmed. Clicking one, or
   ←/→, slides them along on the overlay curve: the open window steps aside
   and the side one comes to the center. Side windows are rendered by the same
   builders as the real one, so the hand-over at the end of a switch is exact. */

const popDrafts = {}; // unsent text per session, kept across rebuilds and switches
// Side windows stay out of the way: small, faded, and at most PEEK_SHOW px of them on screen.
const PEEK_SCALE = 0.62, PEEK_GAP = 60, PEEK_SHOW = 90, PEEK_MIN_VISIBLE = 48;
const peeks = new Map(); // key -> { el, side, sig }
let switching = null;

/** Keys you can step through, in the row's order: what needs you, plus whatever is open. */
function navKeys() {
  const waiting = (i) => NEEDS.has(i.kind === 'group' ? i.state : i.s.state);
  const { placed, running } = stripItems();
  const keys = [...placed, ...running].filter((i) => i.key === openId || waiting(i)).map((i) => i.key);
  if (openId && !keys.includes(openId)) keys.push(openId);
  return keys;
}
function neighbors(key = openId) {
  const keys = navKeys();
  const i = keys.indexOf(key);
  return { prev: i > 0 ? keys[i - 1] : null, next: i >= 0 && i < keys.length - 1 ? keys[i + 1] : null };
}

/** Changes that need a side window re-rendered. */
function windowSig(key) {
  const g = isGroupKey(key) ? groupById(key) : null;
  if (!g) return `${key}:${byId(key)?.v}:${popExpanded}`;
  return `${key}:${g.members.map((id) => byId(id)?.v).join(',')}:${g.name}:${JSON.stringify([g.rowRatios, g.colRatios])}:${popExpanded}`;
}

/** Transform (around the center) that puts a window of size p at a side slot.
    slot ±1 is beside a center window cw wide; ±2 is one step further out. */
function slotTransform(p, slot, cw) {
  const dir = Math.sign(slot);
  const inner = Math.max(cw / 2 + PEEK_GAP, window.innerWidth / 2 - PEEK_SHOW); // inner edge, from the center
  let dx = dir * (inner + (p.w * PEEK_SCALE) / 2);
  if (Math.abs(slot) > 1) dx += dir * (p.w * PEEK_SCALE + PEEK_GAP);
  return `translateX(${Math.round(dx)}px) scale(${PEEK_SCALE})`;
}
/** Is there room to show a side window next to a center window cw wide? */
const rootVar = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const peekRoom = (cw) => window.innerWidth / 2 - cw / 2 - PEEK_GAP >= PEEK_MIN_VISIBLE;

function fillWindow(root, key) {
  const g = isGroupKey(key) ? groupById(key) : null;
  root.classList.toggle('group-window', !!g);
  if (g) buildGroupPopover(g, root); else buildPopover(byId(key), root);
  root.querySelector('.pop-inner').inert = true; // a side window is a picture; the click goes to the window itself
  root.querySelectorAll('.pop-msgs').forEach((m) => { m.scrollTop = m.scrollHeight; });
}

function buildPeek(key) {
  const el = document.createElement('div');
  el.className = 'popover peek';
  el.style.setProperty('--peek-d', dur('overlayOpen') + 'ms');
  el.style.setProperty('--peek-fade', (reducedMotion() ? 1 : PEEK_FADE) + 'ms');
  el.addEventListener('click', () => navigateTo(key));
  document.body.appendChild(el);
  sizePeek(el, key);
  fillWindow(el, key);
  el.setAttribute('aria-label', `Switch to ${isGroupKey(key) ? groupName(groupById(key)) : byId(key)?.project}`);
  return el;
}

const popCenterX = () => (parseFloat(pop.style.left) || 0) + (parseFloat(pop.style.width) || 0) / 2 || window.innerWidth / 2;
const popCenterY = () => (parseFloat(pop.style.top) || 0) + (parseFloat(pop.style.height) || 0) / 2 || window.innerHeight / 2;
function sizePeek(el, key) {
  const { w, h } = sizeFor(key);
  // Side windows travel with the open one: their slots are measured from its center.
  const cx = popCenterX(), cy = popCenterY();
  Object.assign(el.style, {
    width: w + 'px', height: h + 'px',
    left: Math.round(cx - w / 2) + 'px', top: Math.round(cy - h / 2) + 'px',
  });
  return { w, h };
}

/** Put a side window at a slot; instant skips the transition (for hand-overs). */
/* Side windows stay hidden; ←/→ shows them for a few seconds while you switch. */
const PEEK_SHOW_FOR = 2500, PEEK_SHOW_FADE = 180, PEEK_HIDE_FADE = 450;
let peeksOn = false, peeksTimer = null;
function flashPeeks() {
  peeksOn = true;
  clearTimeout(peeksTimer);
  peeksTimer = setTimeout(() => { peeksOn = false; renderPeeks(); }, PEEK_SHOW_FOR);
}

function placePeek(p, key, slot, cw, instant = false, startHidden = false) {
  const size = sizePeek(p.el, key);
  const shown = Math.abs(slot) === 1 && peekRoom(cw) && !startHidden && peeksOn;
  if (!instant && shown !== !p.el.classList.contains('off')) {
    p.el.style.setProperty('--peek-fade', (reducedMotion() ? 1 : shown ? PEEK_SHOW_FADE : PEEK_HIDE_FADE) + 'ms');
    if (!shown) p.el.style.transitionDelay = '';
  }
  if (instant) p.el.style.transition = 'none';
  p.el.style.transform = slotTransform(size, slot, cw);
  p.el.style.opacity = shown ? 1 : 0;
  p.el.classList.toggle('off', !shown);
  p.el.title = shown ? `Switch to this window (${slot < 0 ? '←' : '→'})` : '';
  if (instant) { p.el.offsetWidth; p.el.style.transition = ''; }
}

/** Side windows don't slide in or out: they fade, slowly, where they stand. */
// In slowly; out quickly, ahead of the backdrop shade.
const PEEK_FADE = 650, PEEK_FADE_IN_DELAY = 120, PEEK_FADE_OUT = 140;

function dropPeek(p) {
  p.el.classList.add('leaving');
  p.el.style.transitionDelay = '';
  p.el.style.setProperty('--peek-fade', (reducedMotion() ? 1 : PEEK_FADE_OUT) + 'ms');
  p.el.style.opacity = 0;
  setTimeout(() => p.el.remove(), reducedMotion() ? 0 : PEEK_FADE_OUT + 40);
}
function dropAllPeeks() {
  for (const p of peeks.values()) dropPeek(p);
  peeks.clear();
  peeksOn = false;
  clearTimeout(peeksTimer);
}

/** Make the side windows match the open one's neighbors. skip: a key shown by the
    real popup mid-switch, so it gets no side window of its own. */
function renderPeeks(cw = parseFloat(pop.style.width), skip = null) {
  if (!openId || pop.hidden || (switching && !skip)) return;
  const { prev, next } = neighbors();
  const want = new Map([[prev, -1], [next, 1]].filter(([k]) => k && k !== skip && k !== openId));
  for (const [k, p] of peeks) if (!want.has(k)) { dropPeek(p); peeks.delete(k); }
  for (const [k, side] of want) {
    let p = peeks.get(k);
    if (!p) {
      // New side windows fade in where they stand, a beat after the main window moves.
      p = { el: buildPeek(k), side, sig: windowSig(k) };
      peeks.set(k, p);
      placePeek(p, k, side, cw, true, true);
      p.el.style.transitionDelay = `0s, ${PEEK_FADE_IN_DELAY}ms, 0s, 0s`; // opacity only
    } else if (p.sig !== windowSig(k)) {
      fillWindow(p.el, k);
      p.sig = windowSig(k);
    }
    p.side = side;
    placePeek(p, k, side, cw);
  }
}

function navigate(dir) {
  if (switching) switching.finish();
  if (!openId || pop.hidden) return;
  const { prev, next } = neighbors();
  const key = dir < 0 ? prev : next;
  if (!key) return;
  flashPeeks();
  switchTo(key, dir);
}
function navigateTo(key) {
  if (switching) switching.finish();
  const { prev, next } = neighbors();
  if (key !== prev && key !== next) return;
  flashPeeks();
  switchTo(key, key === prev ? -1 : 1);
}

/** Slide to a side window: it grows into the center while the open window
    steps aside into the opposite slot; at the end the real popup takes over. */
function switchTo(key, dir) {
  settleOpening();
  hideMenu();
  clearTimeout(expandTimer);
  pop.style.transition = '';
  document.activeElement?.blur?.();
  const fromKey = openId;
  const fromSize = { w: pop.offsetWidth, h: pop.offsetHeight };
  const toSize = sizeFor(key);

  let target = peeks.get(key);
  peeks.delete(key);
  if (!target) { // no room for side windows (e.g. full size): it comes in from off-screen
    target = { el: buildPeek(key), side: dir, sig: windowSig(key) };
    placePeek(target, key, dir * 2, fromSize.w, true);
  }

  openId = key;
  liftedId = chipEls.has(key) && !trayCollapsed ? key : null;
  renderStrip();
  if (!trayCollapsed) chipEls.get(key)?.scrollIntoView({ inline: 'nearest', block: 'nearest' });

  const d = dur('overlayOpen');
  target.el.classList.add('arriving');
  target.el.style.setProperty('--peek-fade', d + 'ms'); // the arriving window moves on the main curve, not the slow fade
  target.el.style.transitionDelay = '';
  target.el.classList.remove('off');
  target.el.title = '';
  target.el.style.transform = 'none';
  target.el.style.opacity = 1;

  pop.classList.add('switching');
  pop.style.transformOrigin = '50% 50%';
  const anim = pop.animate(
    // It fades as it steps aside, ending exactly as the side window that replaces it.
    [{ transform: 'none', opacity: 1, boxShadow: getComputedStyle(pop).boxShadow, filter: 'brightness(1) contrast(1) saturate(1)' },
     { transform: slotTransform(fromSize, -dir, toSize.w), opacity: peekRoom(toSize.w) ? 1 : 0,
       boxShadow: rootVar('--peek-shadow'), filter: rootVar('--peek-filter') }],
    { duration: d, easing: MOTION.overlayOpen.easing, fill: 'forwards' }
  );
  // The others shift along (or in/out) with them.
  const s = (switching = { finish: null });
  renderPeeks(toSize.w, fromKey);

  let done = false;
  s.finish = () => {
    if (done) return;
    done = true;
    clearTimeout(timer);
    // Hand-over, all in one frame: the popup becomes the new window (identical
    // to the side window that just arrived), and the old one becomes a side window.
    pop.classList.remove('answered', 'switching');
    pop.classList.toggle('group-window', isGroupKey(key));
    if (isGroupKey(key)) buildGroupPopover(groupById(key)); else buildPopover(byId(key));
    layoutPopover();
    pop.querySelectorAll('textarea').forEach(autoGrow);
    pop.querySelectorAll('.pop-msgs').forEach((m) => { m.scrollTop = m.scrollHeight; });
    anim.cancel();
    pop.style.transformOrigin = '';
    target.el.remove();
    switching = null;
    if (fromKey && (fromKey === neighbors().prev || fromKey === neighbors().next) && !peeks.has(fromKey) && byIdOrGroup(fromKey)) {
      const p = { el: buildPeek(fromKey), side: -dir, sig: windowSig(fromKey) };
      peeks.set(fromKey, p);
      placePeek(p, fromKey, -dir, parseFloat(pop.style.width), true);
    }
    renderPeeks();
    focusFirstReply();
  };
  const timer = setTimeout(s.finish, d + 20);
  if (reducedMotion()) s.finish();
}
const byIdOrGroup = (key) => (isGroupKey(key) ? groupById(key) : byId(key));

/* ---------- Group window ----------
   One pane per agent, laid out like the group card. Dividers set the panes'
   sizes relative to each other; the card's tiles follow. Answering in a pane
   keeps the window open. A pane's header drags out of the window to take that
   agent out of the group. */

const MIN_PANE_W = 220, MIN_PANE_H = 170, DIVIDER = 10, GRID_PAD = 10;

const groupShape = (g) => { const rows = layoutRows(g); return { rows: rows.length, cols: Math.max(...rows.map((r) => r.length)) }; };
function defaultGroupSize(g) {
  const { rows, cols } = groupShape(g);
  return { w: Math.min(window.innerWidth - 48, cols * 430 + 40), h: Math.min(window.innerHeight - 48, rows === 2 ? 900 : 740) };
}
function groupMinSize(g) {
  const { rows, cols } = groupShape(g);
  return { w: cols * MIN_PANE_W + (cols - 1) * DIVIDER + GRID_PAD * 2 + 2, h: rows * MIN_PANE_H + (rows - 1) * DIVIDER + GRID_PAD * 2 + 60 };
}

function paneHTML(s, ratio) {
  return `<section class="pane" data-sid="${s.id}" style="flex-grow:${ratio};--c:${s.color}">
    <header class="pane-head" title="Drag outside the window to remove ${esc(s.project)} from the group">
      <span class="pane-dot sdot"></span>
      <div class="who"><div class="proj">${esc(s.project)}</div><div class="title">${esc(s.title)}</div></div>
      <button type="button" class="icon-btn" data-act="seen" title="Mark as read" aria-label="Mark ${esc(s.project)} as read">${ICON_SEEN}</button>
      <button type="button" class="icon-btn" data-act="full" title="Open session" aria-label="Open ${esc(s.project)} session">${ICON_OPEN_FULL}</button>
      <button type="button" class="icon-btn" data-act="take-out" title="Remove from group" aria-label="Remove ${esc(s.project)} from group">${ICON_TAKE_OUT}</button>
    </header>
    <div class="pop-msgs"></div>
    <div class="pop-pending"></div>
    <div class="pop-compose">
      <div class="reply-box">
        <textarea rows="1"></textarea>
        <button type="button" class="send-btn" data-act="send" title="Send (Enter)" aria-label="Send">${ICON_SEND}</button>
      </div>
    </div>
  </section>`;
}

function buildGroupPopover(g, root = pop) {
  normalizeLayout(g);
  delete root.dataset.sid;
  root.dataset.id = g.id;
  root.style.setProperty('--c', 'var(--accent)');
  let grid = '';
  layoutRows(g).forEach((ids, r) => {
    if (r > 0) grid += `<div class="pane-divider h" data-row="${r - 1}" title="Drag to resize · double-click to even out"></div>`;
    grid += `<div class="pane-row" style="flex-grow:${g.rowRatios[r]}">`;
    ids.forEach((id, i) => {
      if (i > 0) grid += `<div class="pane-divider v" data-row="${r}" data-col="${i - 1}" title="Drag to resize · double-click to even out"></div>`;
      grid += paneHTML(byId(id), g.colRatios[r][i]);
    });
    grid += '</div>';
  });
  root.innerHTML = `
    <div class="pop-resize tl" data-corner></div><div class="pop-resize tr" data-corner></div>
    <div class="pop-resize bl" data-corner></div><div class="pop-resize br" data-corner></div>
    <div class="pop-inner">
      <div class="pop-head group-head">
        <span class="g-dot sdot"></span>
        <div class="who"><div class="proj g-name" title="Double-click to rename"></div><div class="title g-sub"></div></div>
        <button type="button" class="btn ghost small" data-act="ungroup" title="Split this group back into separate cards">Ungroup</button>
        <button type="button" class="icon-btn expand" data-act="expand"></button>
        <button type="button" class="icon-btn" data-act="close" title="Close (Esc)" aria-label="Close">×</button>
      </div>
      <div class="pane-grid">${grid}</div>
    </div>`;
  root.querySelectorAll('.pane').forEach((pane) => {
    const s = byId(pane.dataset.sid);
    pane.querySelector('textarea').value = popDrafts[s.id] || '';
    updatePane(pane, s, { scrollToEnd: true });
  });
  setExpandButton(root);
  updateGroupHead(root, g);
}

function updateGroupHead(root = pop, g = openGroup()) {
  if (!g) return;
  const members = g.members.map(byId).filter(Boolean);
  const state = urgentState(members);
  const dot = root.querySelector('.g-dot');
  if (dot) { dot.className = `g-dot sdot ${state}`; dot.title = STATES[state].label; }
  const nameEl = root.querySelector('.g-name');
  if (nameEl && !nameEl.querySelector('input')) nameEl.textContent = groupName(g);
  const need = members.filter((m) => NEEDS.has(m.state)).length;
  const sub = root.querySelector('.g-sub');
  if (sub) sub.textContent = `${members.length} agents` + (need ? ` · ${need} need${need === 1 ? 's' : ''} you` : '');
}

function startRename() {
  const g = openGroup();
  const el = pop.querySelector('.g-name');
  if (!g || !el || el.querySelector('input')) return;
  const auto = groupName({ ...g, name: null });
  const input = document.createElement('input');
  input.className = 'g-name-input';
  input.value = groupName(g);
  input.maxLength = 60;
  input.setAttribute('aria-label', 'Group name');
  el.textContent = '';
  el.appendChild(input);
  input.focus();
  input.select();
  let done = false;
  const finish = (commit) => {
    if (done) return;
    done = true;
    if (commit) {
      const v = input.value.trim();
      g.name = v && v !== auto ? v : null;
      saveGroups();
    }
    el.textContent = groupName(g);
    renderStrip();
  };
  input.addEventListener('keydown', (e) => {
    e.stopPropagation(); // keep Escape/Enter away from the popup's own keys
    if (e.key === 'Enter') { e.preventDefault(); finish(true); }
    else if (e.key === 'Escape') { e.preventDefault(); finish(false); }
  });
  input.addEventListener('blur', () => finish(true));
}

/** Take one agent out of its group. Two left → one: the group dissolves and
    the window shrinks into the remaining agent's card. */
function takeOutOfGroup(sid) {
  const g = groupOf(sid);
  if (!g) return;
  const pair = g.members.length === 2 ? [...g.members] : [g.id, sid]; // what stands in the group's place now
  rowOrder = rowOrder.flatMap((k) => (k === g.id ? pair : [k]));
  g.members = g.members.filter((x) => x !== sid);
  if (g.members.length >= 2) {
    resetLayout(g);
    saveGroups();
    if (openId === g.id) {
      buildGroupPopover(g);
      pop.querySelectorAll('textarea').forEach(autoGrow);
      if (!popExpanded) animateLayout();
    }
    renderStrip();
    return;
  }
  const last = g.members[0];
  groups = groups.filter((x) => x !== g);
  saveGroups();
  if (openId === g.id) {
    openId = last;
    liftedId = last;
    closePopover(true);
  } else {
    renderStrip();
  }
}

/** Split a group back into single cards, which spread out from where it was. */
function dissolveGroup(g) {
  const el = chipEls.get(g.id);
  const from = el?.isConnected ? el.getBoundingClientRect() : null;
  const members = [...g.members];
  groups = groups.filter((x) => x !== g);
  rowOrder = rowOrder.flatMap((k) => (k === g.id ? members : [k]));
  saveGroups();
  if (el) el.dataset.instant = '1';
  renderStrip();
  if (!from || reducedMotion()) return;
  members.forEach((id, i) => {
    const c = chipEls.get(id);
    if (!c) return;
    c.classList.remove('enter');
    const r = c.getBoundingClientRect();
    c.animate([
      { transform: `translate(${from.left - r.left}px, ${from.top - r.top}px) scale(.9)`, opacity: 0 },
      { transform: 'translate(0px, 0px) scale(1)', opacity: 1 },
    ], { duration: dur('overlayOpen'), easing: MOTION.overlayOpen.easing, delay: i * 30, fill: 'backwards' });
  });
}

/** Drag a divider: the two panes on either side trade size; others keep theirs. */
function startDividerDrag(div, e) {
  const g = openGroup();
  if (!g) return;
  e.preventDefault();
  settleOpening();
  const vertical = div.classList.contains('v');
  const row = Number(div.dataset.row);
  let i, aEl, bEl, ratios;
  if (vertical) {
    i = Number(div.dataset.col);
    const panes = [...div.parentElement.children].filter((c) => c.classList.contains('pane'));
    [aEl, bEl] = [panes[i], panes[i + 1]];
    ratios = g.colRatios[row];
  } else {
    i = row;
    const rows = [...pop.querySelectorAll('.pane-row')];
    [aEl, bEl] = [rows[i], rows[i + 1]];
    ratios = g.rowRatios;
  }
  if (!aEl || !bEl) return;
  const size = (el) => (vertical ? el.getBoundingClientRect().width : el.getBoundingClientRect().height);
  const a0 = size(aEl), total = a0 + size(bEl), sum = ratios[i] + ratios[i + 1];
  const lo = Math.min(vertical ? MIN_PANE_W : MIN_PANE_H, total / 2);
  const start = vertical ? e.clientX : e.clientY;
  let pos = start, frame = null;
  div.classList.add('active');
  pop.classList.add('resizing');
  document.body.style.cursor = vertical ? 'col-resize' : 'row-resize';
  try { div.setPointerCapture(e.pointerId); } catch { /* fine */ }
  const apply = () => {
    frame = null;
    const a = Math.max(lo, Math.min(total - lo, a0 + (pos - start)));
    ratios[i] = (sum * a) / total;
    ratios[i + 1] = sum - ratios[i];
    aEl.style.flexGrow = ratios[i];
    bEl.style.flexGrow = ratios[i + 1];
  };
  const move = (ev) => {
    if (ev.pointerId !== e.pointerId) return;
    pos = vertical ? ev.clientX : ev.clientY;
    if (frame === null) frame = requestAnimationFrame(apply);
  };
  const up = (ev) => {
    if (ev.pointerId !== e.pointerId) return;
    if (frame !== null) { cancelAnimationFrame(frame); apply(); }
    div.classList.remove('active');
    pop.classList.remove('resizing');
    document.body.style.cursor = '';
    div.removeEventListener('pointermove', move);
    div.removeEventListener('pointerup', up);
    div.removeEventListener('pointercancel', up);
    saveGroups();
    renderStrip();
  };
  div.addEventListener('pointermove', move);
  div.addEventListener('pointerup', up);
  div.addEventListener('pointercancel', up);
}

/** Double-click a divider: the two panes beside it become equal. */
function evenOut(div) {
  const g = openGroup();
  if (!g) return;
  const vertical = div.classList.contains('v');
  const ratios = vertical ? g.colRatios[Number(div.dataset.row)] : g.rowRatios;
  const i = vertical ? Number(div.dataset.col) : Number(div.dataset.row);
  const avg = (ratios[i] + ratios[i + 1]) / 2;
  ratios[i] = ratios[i + 1] = avg;
  const els = vertical
    ? [...div.parentElement.children].filter((c) => c.classList.contains('pane'))
    : [...pop.querySelectorAll('.pane-row')];
  [els[i], els[i + 1]].forEach((el) => {
    el.style.transition = `flex-grow ${dur('overlayOpen')}ms ${MOTION.overlayOpen.easing}`;
    el.style.flexGrow = avg;
    setTimeout(() => { el.style.transition = ''; }, dur('overlayOpen') + 20);
  });
  saveGroups();
  renderStrip();
}

/* Drag a pane by its header and the whole pane comes with you (a full-size
   copy lifted off the window, held where you grabbed it). Like app icons on a
   phone, the other panes make room as you move: hover a slot and the panes
   shift along, with an empty outline where yours will land. Let go anywhere in
   the window to keep that order; Esc puts everything back; let go outside the
   window to take that agent out of the group (it shrinks into its card).
   Listens on the document, and every way a drag can end goes through one
   clean-up, so no copy is left behind. */
let paneDrag = null;
const LIFT = 1.02, OUT_SCALE = 0.55;
const SETTLE_MS = 260, SHIFT_MS = 240, SETTLE_EASE = 'cubic-bezier(0.32, 0.72, 0, 1)'; // EV's overlay-open curve

function liftPaneCopy(pane, grabX, grabY) {
  const r = pane.getBoundingClientRect();
  const copy = pane.cloneNode(true);
  copy.classList.add('pane-lift');
  copy.classList.remove('drag-source');
  copy.removeAttribute('data-sid');
  copy.setAttribute('aria-hidden', 'true');
  copy.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
  Object.assign(copy.style, {
    left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px',
    transformOrigin: `${grabX - r.left}px ${grabY - r.top}px`,
  });
  // What a clone does not carry over: typed text and scroll positions.
  const srcTa = pane.querySelectorAll('textarea'), cpTa = copy.querySelectorAll('textarea');
  cpTa.forEach((ta, i) => { ta.value = srcTa[i]?.value || ''; ta.style.height = srcTa[i]?.style.height || ''; });
  document.body.appendChild(copy);
  const srcM = pane.querySelectorAll('.pop-msgs'), cpM = copy.querySelectorAll('.pop-msgs');
  cpM.forEach((m, i) => { m.scrollTop = srcM[i]?.scrollTop || 0; });
  return { el: copy, rect: r };
}

/** Put the open window's panes into its slots in this order, reusing the
    elements (nothing is rebuilt, so text, focus and scroll stay). Each slot
    keeps its own size. */
function placePanes(order, g) {
  let k = 0;
  [...pop.querySelectorAll('.pane-grid > .pane-row')].forEach((rowEl, r) => {
    const dividers = [...rowEl.children].filter((c) => c.classList.contains('pane-divider'));
    const n = dividers.length + 1;
    const nodes = [];
    for (let i = 0; i < n; i++) {
      const el = pop.querySelector(`.pane[data-sid="${order[k++]}"]`);
      if (!el) continue;
      el.style.flexGrow = g.colRatios[r][i];
      nodes.push(el);
      if (i < n - 1) nodes.push(dividers[i]);
    }
    rowEl.append(...nodes);
  });
}

/** Reorder with motion: every pane that changes slot glides there from where
    it is drawn now (even mid-glide). skip: the placeholder, which just moves. */
function shiftPanes(order, g, skip = null) {
  const els = [...pop.querySelectorAll('.pane[data-sid]')];
  const before = new Map(els.map((el) => [el, el.getBoundingClientRect()]));
  els.forEach((el) => el.getAnimations().forEach((a) => { if (!(a instanceof CSSTransition)) a.cancel(); }));
  placePanes(order, g);
  if (reducedMotion()) return;
  for (const el of els) {
    if (el.dataset.sid === skip) continue;
    const a = before.get(el), b = el.getBoundingClientRect();
    const dx = a.left + a.width / 2 - (b.left + b.width / 2), dy = a.top + a.height / 2 - (b.top + b.height / 2);
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue;
    el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0px, 0px)' }],
      { duration: SHIFT_MS, easing: SETTLE_EASE });
  }
}

/** Land the lifted copy in a slot: its real box (position and size) animates
    there, so text re-wraps instead of being squeezed; then the pane shows. */
function settleCopy(copy, to, onDone) {
  const done = () => { copy.remove(); onDone?.(); };
  if (!to || reducedMotion()) { done(); return; }
  const r = copy.getBoundingClientRect();
  copy.getAnimations().forEach((x) => x.cancel());
  Object.assign(copy.style, { translate: '0px 0px', scale: '1', transition: 'none',
    left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
  const a = copy.animate(
    [{ left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', boxShadow: getComputedStyle(copy).boxShadow },
     { left: to.left + 'px', top: to.top + 'px', width: to.width + 'px', height: to.height + 'px', boxShadow: '0 1px 2px rgba(0,0,0,.06)' }],
    { duration: SETTLE_MS, easing: SETTLE_EASE, fill: 'forwards' }
  );
  a.onfinish = done;
  a.oncancel = done;
}

function startPaneDrag(pane, e) {
  const sid = pane.dataset.sid;
  const s = byId(sid);
  const g = openGroup();
  if (!s || !g) return;
  const x0 = e.clientX, y0 = e.clientY;
  const original = [...g.members];
  let order = original.slice();
  let slots = null; // each slot's rect, measured once: slots keep their size while panes move
  let x = x0, y = y0, started = false, out = false, frame = null, lift = null, ended = false;

  const slotAt = (px, py) => slots.findIndex((r) => px >= r.left && px <= r.right && py >= r.top && py <= r.bottom);

  const apply = () => {
    frame = null;
    if (!lift) return;
    const r = pop.getBoundingClientRect();
    out = x < r.left || x > r.right || y < r.top || y > r.bottom;
    lift.el.style.translate = `${x - x0}px ${y - y0}px`;
    lift.el.style.scale = String(out ? OUT_SCALE : LIFT); // outside, it shrinks toward card size
    lift.el.classList.toggle('out', out);
    pop.classList.toggle('drop-out', out);
    if (out) return;
    const k = slotAt(x, y);
    const at = order.indexOf(sid);
    if (k >= 0 && k !== at) { // make room: the others shift along
      order.splice(at, 1);
      order.splice(k, 0, sid);
      shiftPanes(order, g, sid);
    }
  };
  const move = (ev) => {
    if (ev.pointerId !== e.pointerId) return;
    x = ev.clientX; y = ev.clientY;
    if (!started) {
      if (Math.hypot(x - x0, y - y0) < 6) return;
      started = true;
      slots = original.map((id) => pop.querySelector(`.pane[data-sid="${id}"]`).getBoundingClientRect());
      lift = liftPaneCopy(pane, x0, y0);
      pane.classList.add('drag-source');
      document.body.classList.add('dragging-card');
    }
    if (frame === null) frame = requestAnimationFrame(apply);
  };
  const finish = (how) => { // how: 'drop' | 'cancel' | 'abort'
    if (ended) return;
    ended = true;
    paneDrag = null;
    document.removeEventListener('pointermove', move, true);
    document.removeEventListener('pointerup', onUp, true);
    document.removeEventListener('pointercancel', onCancel, true);
    document.removeEventListener('keydown', onKey, true);
    window.removeEventListener('blur', onCancel);
    if (!started) return;
    if (frame !== null) { cancelAnimationFrame(frame); if (how === 'drop') apply(); }
    document.body.classList.remove('dragging-card');
    pop.classList.remove('drop-out');
    suppressClickUntil = performance.now() + 250; // the click that ends a drag is not a click
    const copy = lift.el;
    const show = () => pane.classList.remove('drag-source');

    if (how === 'abort' || openId !== g.id) { // the window is going away: just clean up
      placePanes(original, g);
      show();
      copy.remove();
    } else if (how === 'drop' && out) {
      placePanes(original, g); // the window is rebuilt without it next
      takeOutOfGroup(sid);
      const card = chipEls.get(sid);
      if (card) card.classList.remove('enter');
      shrinkCopyInto(copy, card?.isConnected ? card.getBoundingClientRect() : null);
    } else if (how === 'drop') {
      // Keep the new order and land in the slot that was kept for it.
      const changed = order.some((id, i) => id !== original[i]);
      if (changed) { g.members = order.slice(); saveGroups(); renderStrip(); } // the group card's tiles follow
      settleCopy(copy, slots[order.indexOf(sid)], show);
    } else {
      // Esc, or the drag was interrupted: everything goes back where it was.
      if (order.some((id, i) => id !== original[i])) shiftPanes(original, g, sid);
      settleCopy(copy, slots[original.indexOf(sid)], show);
    }
  };
  const onUp = (ev) => { if (ev.pointerId === e.pointerId) { ev.stopPropagation(); finish('drop'); } };
  const onCancel = (ev) => { if (!ev || ev.type === 'blur' || ev.pointerId === e.pointerId) finish('cancel'); };
  const onKey = (ev) => { if (ev.key === 'Escape' && started) { ev.preventDefault(); ev.stopPropagation(); finish('cancel'); } };
  document.addEventListener('pointermove', move, true);
  document.addEventListener('pointerup', onUp, true);
  document.addEventListener('pointercancel', onCancel, true);
  document.addEventListener('keydown', onKey, true);
  window.addEventListener('blur', onCancel);
  paneDrag = { cancel: () => finish('abort') };
}

/** Taken out of the group: the lifted pane shrinks into its card and fades. */
function shrinkCopyInto(copy, to) {
  if (!to || reducedMotion()) { copy.remove(); return; }
  const r = copy.getBoundingClientRect();
  const sc = parseFloat(copy.style.scale) || 1;
  const k = Math.min(to.width / r.width, to.height / r.height); // relative to how it is drawn now
  const [tx, ty] = (copy.style.translate || '0px 0px').split(' ').map((v) => parseFloat(v) || 0);
  // Scaling happens around the grab point; aim the drawn center at the card's center.
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  const ox = r.left + (parseFloat(copy.style.transformOrigin) || 0) * sc;
  const oy = r.top + (parseFloat(copy.style.transformOrigin.split(' ')[1]) || 0) * sc;
  const ncx = ox + (cx - ox) * k, ncy = oy + (cy - oy) * k; // center after scaling about the origin
  const dx = to.left + to.width / 2 - ncx, dy = to.top + to.height / 2 - ncy;
  const a = copy.animate(
    [{ translate: `${tx}px ${ty}px`, scale: String(sc), opacity: 1 },
     { translate: `${tx + dx}px ${ty + dy}px`, scale: String(sc * k), opacity: 0 }],
    { duration: dur('overlayClose'), easing: MOTION.overlayClose.easing, fill: 'forwards' }
  );
  a.onfinish = () => copy.remove();
}

pop.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || !isGroupKey(openId)) return;
  const div = e.target.closest('.pane-divider');
  if (div) { startDividerDrag(div, e); return; }
  const head = e.target.closest('.pane-head');
  if (head && !e.target.closest('button, input')) startPaneDrag(head.closest('.pane'), e);
});
/* Move the window by dragging its header (not its buttons or the name being renamed). */
pop.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || !openId || popExpanded) return;
  const head = e.target.closest('.pop-head');
  if (!head || e.target.closest('button, input, textarea, [data-corner]')) return;
  startMove(e);
});

function startMove(e) {
  const sx = e.clientX, sy = e.clientY;
  const start = { ...popOffset };
  let moved = false, frame = null, last = e;
  const apply = () => {
    frame = null;
    popOffset = { x: start.x + last.clientX - sx, y: start.y + last.clientY - sy };
    layoutPopover();
  };
  const move = (ev) => {
    last = ev;
    if (!moved) {
      if (Math.hypot(ev.clientX - sx, ev.clientY - sy) < 4) return;
      moved = true;
      settleOpening();
      if (switching) switching.finish();
      clearTimeout(expandTimer);
      pop.style.transition = 'none';
      document.body.classList.add('moving-pop');
    }
    if (frame === null) frame = requestAnimationFrame(apply);
  };
  const up = () => {
    document.removeEventListener('pointermove', move);
    document.removeEventListener('pointerup', up);
    document.removeEventListener('pointercancel', up);
    if (!moved) return;
    if (frame !== null) { cancelAnimationFrame(frame); apply(); }
    // Keep what was actually shown (the clamp may have stopped it at an edge).
    const w = pop.offsetWidth, h = pop.offsetHeight;
    popOffset = { x: parseFloat(pop.style.left) - (window.innerWidth - w) / 2, y: parseFloat(pop.style.top) - (window.innerHeight - h) / 2 };
    savePopOffset();
    pop.style.transition = '';
    document.body.classList.remove('moving-pop');
    openedAt = performance.now(); // a release over the backdrop must not close it
  };
  document.addEventListener('pointermove', move);
  document.addEventListener('pointerup', up);
  document.addEventListener('pointercancel', up);
}

pop.addEventListener('dblclick', (e) => {
  if (e.target.closest('.g-name')) { startRename(); return; }
  const div = e.target.closest('.pane-divider');
  if (div) evenOut(div);
});

/* ---------- Dragging cards onto each other ----------
   Mouse/pen: press and move 6px. Touch: press and hold 280ms. A copy of the
   card follows the pointer (transform only); the card under it lights up;
   letting go merges them and the row re-flows with FLIP. Escape cancels. */

let drag = null;
let suppressClickUntil = 0;
const strip = $('#strip');

strip.addEventListener('pointerdown', (e) => {
  const el = e.target.closest('.chip');
  if (!el || !chipEls.has(el.dataset.id) || el.dataset.leaving || e.button !== 0 || openId || drag || e.target.closest('[data-away]')) return;
  drag = { el, key: el.dataset.id, pid: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, started: false, touch: e.pointerType === 'touch', target: null };
  if (drag.touch) drag.hold = setTimeout(() => { if (drag && !drag.started) beginDrag(); }, 280);
});
window.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.pid) return;
  drag.x = e.clientX; drag.y = e.clientY;
  if (drag.started) return;
  const d = Math.hypot(drag.x - drag.x0, drag.y - drag.y0);
  if (drag.touch) { if (d > 10) { clearTimeout(drag.hold); drag = null; } return; }
  if (d >= 6) beginDrag();
});
window.addEventListener('pointerup', (e) => {
  if (!drag || e.pointerId !== drag.pid) return;
  clearTimeout(drag.hold);
  if (drag.started) endDrag(true); else drag = null;
});
window.addEventListener('pointercancel', (e) => {
  if (!drag || e.pointerId !== drag.pid) return;
  clearTimeout(drag.hold);
  if (drag.started) endDrag(false); else drag = null;
});

function beginDrag() {
  const d = drag;
  d.started = true;
  hideMenu();
  try { d.el.setPointerCapture(d.pid); } catch { /* fine */ }
  d.el.getAnimations().forEach((a) => a.finish());
  const r = d.el.getBoundingClientRect();
  const ghost = d.el.cloneNode(true);
  ghost.classList.remove('enter', 'attention', 'absorb', 'merge-in', 'drop-target', 'drop-full');
  ghost.classList.add('drag-ghost');
  ghost.removeAttribute('data-id');
  ghost.setAttribute('aria-hidden', 'true');
  Object.assign(ghost.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
  document.body.appendChild(ghost);
  d.ghost = ghost;
  d.el.classList.add('drag-source');
  document.body.classList.add('dragging-card');
  d.raf = requestAnimationFrame(dragFrame);
}

function dragFrame() {
  const d = drag;
  if (!d?.started) return;
  d.ghost.style.transform = `translate(${d.x - d.x0}px, ${d.y - d.y0}px) scale(1.05)`;
  // Near either end of the row, scroll it.
  const sr = strip.getBoundingClientRect();
  const edge = 56;
  if (d.x < sr.left + edge) strip.scrollLeft -= Math.ceil((sr.left + edge - d.x) / 4);
  else if (d.x > sr.right - edge) strip.scrollLeft += Math.ceil((d.x - (sr.right - edge)) / 4);
  // The card under the pointer.
  let target = null;
  for (const [key, el] of chipEls) {
    if (key === d.key || !el.isConnected || el.dataset.leaving) continue;
    const r = el.getBoundingClientRect();
    if (d.x >= r.left && d.x <= r.right && d.y >= r.top - 10 && d.y <= r.bottom + 10) { target = key; break; }
  }
  if (target !== d.target) {
    chipEls.get(d.target)?.classList.remove('drop-target', 'drop-full');
    d.target = target;
    const el = target && chipEls.get(target);
    if (el) el.classList.add(canMerge(d.key, target) ? 'drop-target' : 'drop-full');
  }
  d.raf = requestAnimationFrame(dragFrame);
}

function endDrag(commit) {
  const d = drag;
  drag = null;
  cancelAnimationFrame(d.raf);
  document.body.classList.remove('dragging-card');
  suppressClickUntil = performance.now() + 60; // the click that follows the drop
  const targetEl = d.target && chipEls.get(d.target);
  targetEl?.classList.remove('drop-target', 'drop-full');

  if (commit && d.target && canMerge(d.key, d.target) && d.el.isConnected) {
    // Whichever card stops existing goes at once; the merged card takes over.
    if (!(isGroupKey(d.key) && !isGroupKey(d.target))) d.el.dataset.instant = '1';
    if (!isGroupKey(d.target) && targetEl) targetEl.dataset.instant = '1';
    const arriving = membersOf(d.key);
    const g = mergeItems(d.key, d.target);
    d.el.classList.remove('drag-source');
    // The arriving agents' tiles stay empty until the copy lands in them.
    arriving.forEach((id) => landingSids.add(id));
    renderStrip();
    chipEls.get(g.id)?.classList.remove('merge-in'); // the flying copy is the motion here
    flyIntoGroup(d.ghost, g.id, arriving);
    return;
  }
  // No merge: the copy settles back into the card's slot.
  const home = d.el.isConnected ? d.el.getBoundingClientRect() : null;
  flyGhost(d.ghost, home, { land: false, back: true, onDone: () => d.el.classList.remove('drag-source') });
}

/** Cubic-bezier easing as a function, for motion driven frame by frame. */
function cubicBezier(x1, y1, x2, y2) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const X = (u) => ((ax * u + bx) * u + cx) * u;
  const Y = (u) => ((ay * u + by) * u + cy) * u;
  return (t) => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    let lo = 0, hi = 1, u = t;
    for (let i = 0; i < 20; i++) { // bisection: always converges for these curves
      const x = X(u);
      if (Math.abs(x - t) < 1e-5) break;
      if (x < t) lo = u; else hi = u;
      u = (lo + hi) / 2;
    }
    return Y(u);
  };
}
const easeClose = cubicBezier(0.36, 0.66, 0.04, 1); // the overlay close curve

const landingSids = new Set(); // tiles kept empty until their card lands in them

/**
 * Fly a dropped card into the tile(s) it now occupies inside the group card.
 * The box changes shape by its real size (no scale), so text never squashes;
 * the card's content fades out while the tile's content fades in, and the
 * target is re-read every frame, so it lands exactly even if the group card
 * moves meanwhile. A single card ends as an exact copy of its tile, which is
 * then revealed underneath; a dropped group shrinks onto its tiles and fades.
 */
function flyIntoGroup(ghost, groupId, sids) {
  const lerp = (a, b, p) => a + (b - a) * p;
  const tileOf = (id) => chipEls.get(groupId)?.querySelector(`.g-tile[data-sid="${id}"]`);
  const targetRect = () => {
    const rs = sids.map(tileOf).filter(Boolean).map((t) => t.getBoundingClientRect());
    if (!rs.length) return chipEls.get(groupId)?.getBoundingClientRect() || null;
    const l = Math.min(...rs.map((r) => r.left)), t = Math.min(...rs.map((r) => r.top));
    return { left: l, top: t, width: Math.max(...rs.map((r) => r.right)) - l, height: Math.max(...rs.map((r) => r.bottom)) - t };
  };
  const reveal = () => { sids.forEach((id) => landingSids.delete(id)); renderStrip(); };

  const from = ghost.getBoundingClientRect();
  if (reducedMotion() || !targetRect()) { reveal(); ghost.remove(); return; }

  // Freeze the card's content at its own size; the box can then change shape around it.
  const fromLayer = document.createElement('div');
  fromLayer.className = 'ghost-from';
  fromLayer.style.width = from.width + 'px';
  fromLayer.style.height = from.height + 'px';
  while (ghost.firstChild) fromLayer.appendChild(ghost.firstChild);
  ghost.appendChild(fromLayer);
  // For a single card, a copy of its tile, at the tile's size, fades in.
  let toLayer = null;
  const tile = sids.length === 1 && tileOf(sids[0]);
  if (tile) {
    const tr = tile.getBoundingClientRect();
    toLayer = tile.cloneNode(true);
    toLayer.classList.remove('landing');
    toLayer.classList.add('ghost-to');
    toLayer.style.width = tr.width - 2 + 'px';
    toLayer.style.height = tr.height - 2 + 'px';
    ghost.appendChild(toLayer);
  }
  ghost.classList.add('flying');
  ghost.style.transform = 'none';
  const setOpacity = (v) => ghost.style.setProperty('opacity', String(v), 'important');

  const D = 320, t0 = performance.now();
  let revealed = false;
  const step = (now) => {
    const t = Math.min(1, (now - t0) / D);
    const p = easeClose(t);
    const to = targetRect() || from;
    Object.assign(ghost.style, {
      left: lerp(from.left, to.left, p) + 'px',
      top: lerp(from.top, to.top, p) + 'px',
      width: lerp(from.width, to.width, p) + 'px',
      height: lerp(from.height, to.height, p) + 'px',
      borderRadius: lerp(CARD_RADIUS, 6, p) + 'px',
      borderWidth: lerp(1.5, 1, p) + 'px',
      boxShadow: `0 ${lerp(14, 0, p)}px ${lerp(32, 0, p)}px rgba(0,0,0,${lerp(0.22, 0, p)})`,
    });
    fromLayer.style.opacity = String(Math.max(0, 1 - t / 0.45));
    if (toLayer) {
      toLayer.style.opacity = String(Math.min(1, Math.max(0, (t - 0.15) / 0.55)));
    } else {
      // A dropped group: its tiles appear under the copy, which then fades.
      if (t >= 0.6 && !revealed) { revealed = true; reveal(); }
      setOpacity(t < 0.6 ? 1 : Math.max(0, 1 - (t - 0.6) / 0.4));
    }
    if (t < 1) { requestAnimationFrame(step); return; }
    if (!revealed) reveal(); // the copy now matches its tile exactly; swap them
    const card = chipEls.get(groupId);
    if (card) pulse(card, 'absorb');
    afterFrames(2, () => ghost.remove());
  };
  requestAnimationFrame(step);
}

/** Move a drag copy to `to` (or fade it where it is), then remove it.
    land: shrinks into the target as it fades; back: settles exactly on its
    card, which is then shown again. Transform-origin is the center. */
function flyGhost(ghost, to, { land = false, back = false, target = null, onDone } = {}) {
  if (!ghost) { onDone?.(); return; }
  const base = { left: parseFloat(ghost.style.left), top: parseFloat(ghost.style.top), width: parseFloat(ghost.style.width), height: parseFloat(ghost.style.height) };
  const start = ghost.style.transform || 'none';
  let end, endOpacity;
  if (to) {
    const tx = to.left + to.width / 2 - (base.left + base.width / 2);
    const ty = to.top + to.height / 2 - (base.top + base.height / 2);
    const sx = to.width / base.width, sy = to.height / base.height;
    end = land ? `translate(${tx}px, ${ty}px) scale(${sx * 0.85}, ${sy * 0.85})` : `translate(${tx}px, ${ty}px) scale(${sx}, ${sy})`;
    endOpacity = land ? 0 : 1;
  } else {
    end = start + ' scale(.9)';
    endOpacity = 0;
  }
  if (reducedMotion()) { ghost.remove(); onDone?.(); return; }
  const anim = ghost.animate(
    [{ transform: start, opacity: 1 }, { transform: end, opacity: endOpacity, offset: 1 }],
    { duration: back ? dur('overlayClose') : 260, easing: MOTION.overlayClose.easing, fill: 'forwards' }
  );
  anim.onfinish = () => {
    onDone?.();
    // As with closing a popup: show the card first, remove the copy after it paints.
    afterFrames(2, () => ghost.remove());
  };
}

$('#strip').addEventListener('click', (e) => {
  const el = e.target.closest('.chip');
  if (!el || !chipEls.has(el.dataset.id) || el.dataset.leaving) return;
  if (performance.now() < suppressClickUntil) return;
  const x = e.target.closest('[data-away]');
  if (x) { putAway(x.dataset.away); return; }
  togglePopover(el.dataset.id);
});
strip.addEventListener('keydown', (e) => {
  const el = e.target.closest('.chip');
  if (e.key !== 'Delete' || !el || !chipEls.has(el.dataset.id) || isGroupKey(el.dataset.id) || openId || drag) return;
  e.preventDefault();
  const keys = [...strip.querySelectorAll('.chip:not([data-leaving])')].map((c) => c.dataset.id);
  const i = keys.indexOf(el.dataset.id);
  putAway(el.dataset.id);
  chipEls.get(keys[i + 1] ?? keys[i - 1])?.focus();
});

/* ---------- Group card menu (right-click) ---------- */

const menu = document.createElement('div');
menu.className = 'ctx-menu';
menu.hidden = true;
menu.setAttribute('role', 'menu');
document.body.appendChild(menu);

function showMenu(x, y, items) {
  menu.innerHTML = items.map((it, i) => `<button type="button" role="menuitem" data-i="${i}">${esc(it.label)}</button>`).join('');
  menu.hidden = false;
  menu.style.left = x + 'px';
  menu.style.top = y + 'px';
  const r = menu.getBoundingClientRect();
  menu.style.left = Math.max(8, Math.min(x, window.innerWidth - r.width - 8)) + 'px';
  menu.style.top = Math.max(8, Math.min(y, window.innerHeight - r.height - 8)) + 'px';
  menu.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    hideMenu();
    items[Number(b.dataset.i)].fn();
  };
  menu.querySelector('button')?.focus({ preventScroll: true });
}
function hideMenu() { menu.hidden = true; }
window.addEventListener('pointerdown', (e) => { if (!menu.hidden && !menu.contains(e.target)) hideMenu(); }, true);
$('#strip').addEventListener('scroll', hideMenu);

$('#strip').addEventListener('contextmenu', (e) => {
  const el = e.target.closest('.chip.group');
  const g = el && groupById(el.dataset.id);
  if (!g || openId) return;
  e.preventDefault();
  showMenu(e.clientX, e.clientY, [
    { label: 'Open', fn: () => openPopover(g.id) },
    { label: 'Rename…', fn: () => { openPopover(g.id); setTimeout(startRename, dur('overlayOpen') + 20); } },
    { label: 'Ungroup', fn: () => dissolveGroup(g) },
  ]);
});

/* ---------- Misc ---------- */

function autoGrow(ta) {
  if (!ta.value) { ta.style.height = ''; return; }
  ta.style.height = 'auto';
  ta.style.height = Math.min(ta.scrollHeight, 160) + 'px';
}

let audioCtx;
function beep(state) {
  try {
    audioCtx = audioCtx || new AudioContext();
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.frequency.value = state === 'permission' ? 660 : state === 'question' ? 560 : 440;
    g.gain.setValueAtTime(0.0001, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.08, audioCtx.currentTime + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.35);
    o.connect(g).connect(audioCtx.destination);
    o.start();
    o.stop(audioCtx.currentTime + 0.4);
  } catch { /* audio is optional */ }
}

function renderAll() {
  renderStrip();
  renderSidebar();
  renderChat();
  refreshOpenPopover();
}

// The full-window backdrop is the only "outside". A click that lands on it
// right after opening is the second half of a double-click on the card.
scrim.addEventListener('click', () => {
  if (performance.now() - openedAt < 300) return;
  closePopover(true);
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!menu.hidden) { e.preventDefault(); hideMenu(); return; }
    if (drag?.started) { e.preventDefault(); endDrag(false); return; }
    if (openId) { e.preventDefault(); closePopover(true); return; }
  }
  // ←/→ switch to the side windows. In a reply box they only move the caret
  // once you have typed something; Alt+←/→ always switch.
  if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && openId && menu.hidden && !drag?.started && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
    const t = e.target;
    const inField = t.matches?.('textarea, input');
    if (t.matches?.('input') || (inField && t.value !== '' && !e.altKey)) return;
    e.preventDefault();
    navigate(e.key === 'ArrowLeft' ? -1 : 1);
    return;
  }
  if (e.altKey && /^[1-9]$/.test(e.key)) {
    const { placed, running } = stripItems();
    const item = [...placed, ...running][Number(e.key) - 1];
    if (item) { e.preventDefault(); togglePopover(item.key); }
  }
});

window.addEventListener('resize', () => {
  if (!openId) return;
  if (switching) switching.finish();
  settleOpening();
  layoutPopover();
});

/* ---------- Simulator controls ---------- */

$('#simToggle').onclick = () => { $('#simBody').hidden = !$('#simBody').hidden; };
$('#simPause').onclick = (e) => { paused = !paused; e.target.textContent = paused ? 'Resume' : 'Pause'; };
$('#simSpeed').onchange = (e) => { speed = Number(e.target.value); };
$('#simSound').onchange = (e) => { sound = e.target.checked; };
$('#simReset').onclick = () => {
  closing?.anim.cancel(); closing?.shell.remove(); closing = null;
  chipEls.forEach((el) => el.remove()); chipEls.clear(); stripSig = null; init();
};
$('#simEvent').onclick = () => {
  const next = sessions
    .filter((s) => s.state === 'running' && s.runUntil != null && s.id !== current)
    .sort((a, b) => a.runUntil - b.runUntil)[0];
  if (next) { advance(next); renderAll(); }
};
function addAgent() {
  const a = EXTRA_AGENTS[extraIdx++ % EXTRA_AGENTS.length];
  const id = 'x' + Date.now();
  sessions.push({
    id, project: a.project, color: a.color, title: a.title, state: 'running',
    messages: [{ role: 'user', text: a.task }, { role: 'agent', text: 'Starting on it.' }],
    script: [
      { state: 'question', reason: 'Asked: which approach?', agent: 'I see two ways to do this: a quick patch, or a cleaner refactor that touches more files. Which do you prefer?', next: 6000 },
    ],
    step: 0, v: 0, pending: null, unread: false, changedAt: simNow, startedAt: simNow,
    runUntil: simNow + 6000 + Math.random() * 6000, reason: 'Working…',
  });
  renderAll();
}
$('#simAdd').onclick = addAgent;
$('#newSession').onclick = addAgent;

init();
