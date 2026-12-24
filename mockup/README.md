# Claude Attention Tabs (mockup)

An interactive mockup of a "needs you" strip for the Claude desktop app. It runs standalone and doesn't touch the real app.

## Run it

Double-click `index.html`, or start a local server from this folder:

```powershell
python -m http.server 5173
```

Then open http://localhost:5173.

## What to try

- **Wait a few seconds.** Simulated agents in other projects finish tasks, ask questions, or request approval. Each one shows up as a small card floating in the top-left corner of the chat, just under the title bar. There is no bar behind the cards: they sit over the chat on their own, so the chat keeps its full height. Each card shows a status dot (red: needs approval, amber: asked you, green: ready for review), project name, a one-line summary, and an × to put it away. New cards are appended at the end so existing ones don't shift under your cursor. Running agents that haven't asked for anything yet follow as quieter grey cards.
- **Click a card** and it grows into a quick-reply popup with the agent's recent messages. Reply (Send is the arrow inside the reply field), or Allow/Deny a command. When you send, the popup shrinks back into its card, in the same spot in the row, and the card switches to running. It keeps that spot until you mark it as read. Header buttons let you mark a review as read (✓), open the session, expand the popup, or close it.
- **Put one card away** with the × on its corner (or Delete while it's focused). This doesn't stop or answer the session: it keeps its dot in the sidebar and still counts as needing you, and its card comes back when it next has something for you. On a finished session, the × marks it as read. In a group, hover over a tile to get its ×, which also takes that agent out of the group.
- **Hide the cards:** click the "N need you" count at the left of the title bar, right above the cards, and the cards slide up out of the way; click it again to bring them back. Your preference is saved in the browser. While hidden, the counter pulses when something new needs attention, and popups (Alt+1–9) open from and collapse back into it.
- **Switch windows:** while a popup or group window is open, press ← / → to step through the waiting sessions in order. Adjacent cards peek in from the sides for a few seconds (click one to jump straight to it) before fading out. Inside an empty reply box, ← / → still switches windows (or use Alt+← / → anytime). Draft replies are preserved when you switch.
- **Move a popup** (or group window) by dragging its header. It stays fully on screen, and each window remembers its position.
- **Resize the popup** by dragging any corner (like a desktop window: the opposite corner stays put; size and position are remembered), or toggle full size with the ⤢ button in its header.
- **Open session** (the box with an arrow) switches the main view to that session. Its card stays where it is, with a darker outline and a small marker at the bottom to show it's the one open. Clicking around the sidebar never moves the cards; a finished session keeps its card until you mark it as read or reply.
- **Group cards:** drag a card onto another (press and move; on touch, press and hold) and they merge into a group card. Drop more cards on it, up to 6 agents. The group card mirrors its window layout with one tile per agent, and its status dot reflects the most urgent state in the group.
- **Open a group** and it pops out as one window with a pane per agent: side by side for up to 3, two rows for 4–6. Drag the dividers to size panes relative to each other (double-click a divider to even them out); the card's tiles follow. Answering in a pane keeps the window open. Each pane header has a status dot along with buttons to mark as read (✓), open the session, or remove the agent from the group; Send sits inside the reply field.
- **Change a group:** double-click its name to rename it. Drag a pane by its header to reorder it—the other panes slide aside to make room. Drop it to keep the new order (or press Esc to cancel). To remove an agent from the group, drag its pane outside the window or click its Remove from group button (the arrow leaving a box). **Ungroup** in the header, or right-click the group card, splits it back into single cards. Groups and their sizes are remembered in this browser.
- **Shortcuts:** Alt+1…9 opens the Nth card or group, ← / → switch between open windows, Esc closes the popup (or cancels a drag), Enter sends, Shift+Enter adds a new line.
- **Simulator** (bottom left): pause, change speed, trigger the next event, add agents, turn on sound, reset.

## Files

- `index.html`: the page layout
- `styles.css`: the look, with light and dark themes
- `app.js`: the simulated agents, the strip and the popup
