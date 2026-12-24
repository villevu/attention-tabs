<h1 align="center">Attention Tabs</h1>

<p align="center"><b>A feature idea for Claude Code and the Claude desktop app:</b><br>every session that's waiting on you, in one row, answerable without leaving your chat.</p>

<p align="center">
  <a href="https://villevu.github.io/attention-tabs/mockup/"><b>▶ Try the mockup in your browser</b></a>
</p>

<a href="https://villevu.github.io/attention-tabs/mockup/">
  <picture>
    <source type="image/avif" srcset="docs/demo.avif">
    <img src="docs/demo.webp" width="100%" alt="The mockup in action. Four waiting agents become cards at the top of the chat. Clicking one opens it in place to allow a command, the next gets a typed reply, and an arrow key steps to the one after that.">
  </picture>
</a>

**If you work on Claude Code or the desktop app at Anthropic: I'd love to see this built in, properly and officially.** This repo is my pitch.

## The problem

Run a few agents at once and pretty soon the slow part is you. To find out what each one wants, you leave your chat, open the session, read back, answer, and then try to remember what you were doing.

## The idea

- **One small card per waiting session**, with the one line you need: the command, the question or the result.
- **Answer right there.** Allow the command or type a reply, and the card folds back into its spot while the agent gets on with it.
- **Out of the way** when you're focusing: the row folds down to a small count.
- **Stack related agents** and answer them side by side:

<a href="https://villevu.github.io/attention-tabs/mockup/">
  <picture>
    <source type="image/avif" srcset="docs/stack.avif">
    <img src="docs/stack.webp" width="100%" alt="The mockup: cards are dragged onto each other to form a stack, the stack opens as three agents side by side, one gets an answer, and the panes are rearranged by dragging.">
  </picture>
</a>

Both clips are the [mockup](https://villevu.github.io/attention-tabs/mockup/) with made-up sessions. It's all clickable, so have a play.

## Why it needs to be built in

A small Claude Code mod is as far as I got from the outside:

![The mod in a terminal: four waiting sessions and one running session as cards above the prompt, with one card open for a reply](docs/mod.png)

It works as a proof of concept, but it can't answer another session's permission prompt, can't draw at the top of the chat, and only sees sessions that have it loaded. Only the app itself can do those properly.

<details>
<summary>Try the proof of concept</summary>

<br>

```
claude plugin install attention-tabs --marketplace villevu/attention-tabs
```

- Needs Claude Code 2.1.292 or later, and at least two sessions with the mod loaded.
- No cards in the desktop app? Send a message in that session first ([known bug](https://github.com/anthropics/claude-code/issues/106118)).
- It makes no network requests of its own. It keeps small plain-text files in `~/.claude/attention-tabs/`, with each session's folder path and a snippet of its latest prompt, question, command or answer. They stay until you delete them.
- Like any mod, it runs with your permissions. All its code is in [one file](hooks/register.tsx).
- Remove it with `claude plugin uninstall attention-tabs@attention-tabs`.

</details>

## Take it

Idea, design, code: use any of it ([MIT](LICENSE)). Want to talk it through? [Open an issue](https://github.com/villevu/attention-tabs/issues).

<sub>An independent concept, not an Anthropic product.</sub>
