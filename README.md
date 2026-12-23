<h1 align="center">Attention Tabs</h1>

<p align="center">See which of your Claude Code sessions are waiting on you, and what each one wants.</p>

<p align="center">
  <a href="#the-mod-works-today">Get the mod</a> ·
  <a href="mockup">Try the mockup</a> ·
  <a href="#what-a-mod-cant-do-yet">What's missing</a> ·
  <a href="#install">Install</a>
</p>

<a href="mockup">
  <picture>
    <source type="image/avif" srcset="docs/demo.avif">
    <img src="docs/demo.webp" width="100%" alt="The mockup in action. Four waiting agents become cards at the top of the chat. Clicking one opens it in place to allow a command, the next gets a typed reply, and an arrow key steps to the one after that.">
  </picture>
</a>

<p align="center"><em>This is the mockup: the full idea, with made-up sessions. It's an independent project, not an Anthropic product.</em></p>

Run a few coding agents at once and pretty soon the slow part is you. One wants a yes to `npm install`, one has a question, and one finished ten minutes ago. Answering takes seconds. Noticing, switching over, reading back and finding your way back to your own work takes a lot longer.

**So Attention Tabs gives every waiting session a small card with the one line you need:** the command, the question or the result. Cards line up in the order they started waiting, so nobody gets forgotten.

There are two parts: a **mod** you can install today, and a **mockup** of where this could go.

## The mod: works today

![The mod in a terminal: four waiting sessions and one running session as cards above the prompt, with one card open for a reply](docs/mod.png)

It's a [Claude Code mod](https://code.claude.com/docs/en/plugins/mods/overview) that puts the cards right above your prompt, both in the terminal and in the desktop app's Code tab.

```
claude plugin install attention-tabs --marketplace villevu/attention-tabs
```

| | The session | The card shows |
| --- | --- | --- |
| 🔴 | needs your approval | the command or tool it wants to run |
| 🟡 | asked you something | the question |
| 🟢 | is done, ready for a look | the start of its answer |
| ⚪ | is still running | what it's working on |

- **Reply right from the card** when a session has finished or ended on a question. Nothing to say? Mark it as read.
- **One heads-up per wait.** You hear about it when a session starts waiting, and that's it. No nagging.
- **Need to focus?** Click the "N need you" count and the cards fold away.
- **No tracking, no server.** The mod makes no network requests of its own, it just keeps a few small files on your computer. [More on that](#privacy)

## The mockup: where it could go

<a href="mockup">
  <picture>
    <source type="image/avif" srcset="docs/stack.avif">
    <img src="docs/stack.webp" width="100%" alt="The mockup: cards are dragged onto each other to form a stack, the stack opens as three agents side by side, one gets an answer, and the panes are rearranged by dragging.">
  </picture>
</a>

Same idea, but as if it were built into the app. The clips on this page are the mockup actually running, just with pretend agents, and you can click around in it yourself:

- **Answer without leaving your chat.** A card opens on top of it with the recent conversation. Allow, deny or reply, and it folds back into its card.
- **Go down the line.** ← and → take you through everyone who's still waiting.
- **Stack things that belong together.** Drag cards onto each other and answer those agents side by side.
- **Keep your space.** The cards float over the chat instead of pushing it down, and they fold into a single count.

**Want to try it?** Download this repo and open `mockup/index.html` in your browser. There's nothing to install, and the [mockup's README](mockup/README.md) has a list of things to try.

## What a mod can't do yet

This is what keeps the mod from being the mockup, as of Claude Code 2.1.355:

- **Draw at the top of the chat.** The closest spot is right above the prompt, and in the desktop app the cards sit in a grey panel there.
- **Answer another session's permission prompt or question dialog.** The card tells you what it's about, but you still have to go to that session to answer.
- **See sessions that don't have it.** Each session reports on itself, so one without the mod never shows up.

Building an agent app yourself? Please steal this. Everything here is MIT licensed, the mockup included.

## Install

**You'll need** Claude Code 2.1.292 or later (check with `claude --version`), or an up-to-date desktop app. Last tested with 2.1.355 on Windows 11.

**From a shell:**

```
claude plugin install attention-tabs --marketplace villevu/attention-tabs
```

**In the desktop app:** click **+** next to the prompt box and open the plugin browser. Depending on your version, that's **Add plugins**, or **Plugins** and then **Browse plugins**. Add `villevu/attention-tabs` as a marketplace, then add the plugin from there.

New sessions pick it up on their own. If a terminal session was already open, run `/reload-plugins` in it. A session doesn't show its own card, so you need at least two with the mod before you see anything.

<details>
<summary><b>Update or uninstall</b></summary>

Update:

```
claude plugin marketplace update attention-tabs
claude plugin update attention-tabs@attention-tabs
```

Uninstall:

```
claude plugin uninstall attention-tabs@attention-tabs
claude plugin marketplace remove attention-tabs
```

The mod's small files stay behind. To get rid of them too, delete the `attention-tabs` folder inside `~/.claude`.

</details>

## Good to know

- **No cards in the desktop app?** Send a message in that session first. There's a [known bug](https://github.com/anthropics/claude-code/issues/106118) where mods may not show above the prompt until you do.
- **Keyboard:** in the terminal, keys 1–9 open the cards while your prompt is empty.
- **Notifications** show up as a short message inside Claude Code, plus a terminal notification if yours supports them.
- **A reply can get held up.** If one of the two sessions skips permission prompts and the other doesn't, Claude Code may ask you to approve the message in the receiving session first. The desktop app can't show that question yet, so the reply may never arrive there.
- **How it spots a question:** a session counts as asking when it opens a question dialog, when its last line ends in a question mark, or when the desktop app's next-step box asks you something.
- **One computer at a time.** Sessions only see each other on the same machine, with the same Claude config folder.

### Privacy

Each session with the mod keeps a small file about itself in `~/.claude/attention-tabs/` (or in your `CLAUDE_CONFIG_DIR`), and looks at the others' files every two seconds.

- **What's in there:** plain text with the project's folder path and a short snippet of the latest prompt, question, command or answer.
- **Where it goes:** it stays on your computer. The mod makes no network requests of its own, and replies and notifications go through Claude Code's own features.
- **How long it stays:** until you delete it. The mod doesn't clean up after a session ends.

Like any mod, it runs with your permissions and isn't sandboxed, so have a look before you install. All the code that runs is in one file: [`hooks/register.tsx`](hooks/register.tsx).

<details>
<summary><b>Develop</b></summary>

Load your own copy for one session, without installing it:

```
claude --plugin-dir .
```

Check it and run the tests:

```
claude plugin validate .
claude plugin test .
```

The tests are in [`tests/band.test.tsx`](tests/band.test.tsx).

</details>

## License

[MIT](LICENSE)
