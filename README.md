<h1 align="center">Attention Tabs</h1>

<p align="center">See which of your Claude Code sessions are waiting on you, and what each one wants.</p>

<p align="center">
  <a href="https://villevu.github.io/attention-tabs/mockup/"><b>▶ Try the mockup in your browser</b></a> ·
  <a href="#get-the-mod">Get the mod</a>
</p>

<a href="https://villevu.github.io/attention-tabs/mockup/">
  <picture>
    <source type="image/avif" srcset="docs/demo.avif">
    <img src="docs/demo.webp" width="100%" alt="The mockup in action. Four waiting agents become cards at the top of the chat. Clicking one opens it in place to allow a command, the next gets a typed reply, and an arrow key steps to the one after that.">
  </picture>
</a>

Run a few coding agents at once and pretty soon the slow part is you. So every waiting session gets a small card with the one line you need: the command, the question or the result.

There's a **mod** you can install today, and a **mockup** (the clips here, with made-up sessions) of where it could go.

## Get the mod

![The mod in a terminal: four waiting sessions and one running session as cards above the prompt, with one card open for a reply](docs/mod.png)

```
claude plugin install attention-tabs --marketplace villevu/attention-tabs
```

Needs Claude Code 2.1.292 or later. The cards sit above your prompt, in the terminal and in the desktop app's Code tab. You need at least two sessions with the mod to see one.

🔴 needs approval · 🟡 asked you something · 🟢 finished · ⚪ still running

Reply to finished sessions and follow-up questions right from the card, or fold the cards away when you want to focus.

## Where it could go

<a href="https://villevu.github.io/attention-tabs/mockup/">
  <picture>
    <source type="image/avif" srcset="docs/stack.avif">
    <img src="docs/stack.webp" width="100%" alt="The mockup: cards are dragged onto each other to form a stack, the stack opens as three agents side by side, one gets an answer, and the panes are rearranged by dragging.">
  </picture>
</a>

The [mockup](https://villevu.github.io/attention-tabs/mockup/) also lets you allow or deny commands without leaving your chat, and stack related agents side by side. A mod can't do that yet: it can't draw at the top of the chat or answer another session's permission prompt.

Building an agent app yourself? Please steal this.

## Good to know

- **No cards in the desktop app?** Send a message in that session first. It's a [known bug](https://github.com/anthropics/claude-code/issues/106118).
- **Privacy:** the mod makes no network requests of its own. It keeps small plain-text files in `~/.claude/attention-tabs/`, with each session's folder path and a snippet of its latest prompt, question, command or answer. They stay until you delete them.
- **Trust:** like any mod, it runs with your permissions. All its code is in [one file](hooks/register.tsx).
- **Uninstall:** `claude plugin uninstall attention-tabs@attention-tabs`

[MIT licensed](LICENSE). An independent project, not an Anthropic product.
