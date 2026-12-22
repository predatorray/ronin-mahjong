# Agent match

Four Claude subagents play a match against each other, each in its own browser, and the result is a
video plus a timeline that another workflow can turn into commentary. No API key is needed: the agents
are subagents of a Claude Code session, so a match counts towards that session's plan limits.

## Play a match

In a Claude Code session in this repository, ask for an agent match. The session should:

1. Start the host in the background. It prints one `SEAT` line per player, with a key.

   ```bash
   node tools/agent-match/run.mjs tools/agent-match/match.example.json --out match-output/my-match
   ```

2. Start four `mahjong-player` subagents at the same time (`.claude/agents/mahjong-player.md`). Give each
   one its own seat key and character, and the model named on its `SEAT` line. If the agent type is not
   available yet, use a general-purpose agent and tell it to follow that file.
3. Wait for `done:` in the host's output.

It needs `npm install`, `ffmpeg`, and Playwright's Chromium (or `CHROMIUM_PATH`).

## Config

| Field | Meaning |
|---|---|
| `players` | Four players in seat order; the first is the dealer. `avatar` is a character id, `model` is a label for the timeline and tells the session which model to use |
| `hands` | Stop after this many hands (default 1). The match also stops when the game ends |
| `length` | `east` or `hanchan` |
| `talkEvery` | A player's table talk is only shown after this many decisions without any (default 4) |
| `decisionTimeoutSeconds` | After this long without an answer, the host passes or discards the drawn tile (default 240) |

## Output

| File | What |
|---|---|
| `match.mp4` | The four player views in a 2x2 grid, with the waiting time cut out. No sound |
| `timeline.json` | Every move with its time in `match.mp4`, the hand after it, the waits, and the player's reasoning |
| `seat*.webm` | The uncut recording of each browser |
| `events.json`, `notes.json`, `match.json` | Raw game events, the agents' notes, and match details |

`timeline.mjs <folder>` rebuilds the first two from the others.

In `timeline.json`, `why` is private reasoning that the other players never saw and `say` is table talk
that everyone heard. `winningTilesInWall` counts matching tiles really left in the live wall, which no
player could know. `automatic: true` marks moves without a decision, such as discards after riichi, and
`botFallback: true` marks moves the host made because the agent did not answer. On-screen changes can
trail `videoMs` by up to about half a second.

## How it works

`run.mjs` serves the app and a PeerJS server on localhost and opens four separate browsers in one online
room, with the turn timers off. `page.js` runs inside each page: it records the public events, describes
the table from that player's side, and maps each legal move to the buttons that play it. `seat.mjs` is
the only command a player uses; each call clicks one move and waits for the next decision.

Each browser only ever holds its own hand, so the text a player gets cannot leak another hand. The agents
do have a shell, though, so staying away from other seats' keys and files relies on their instructions.
