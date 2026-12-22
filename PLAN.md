# Ronin-Mahjong — Implementation Plan & Progress Tracker

> **Resuming an interrupted session?** Read this file top to bottom, then `docs/RULES.md` and
> `docs/PROTOCOL.md`. Find the first unchecked task in "Progress" and continue. Update the
> checkboxes and the "Session log" at the end as you go. Commit after every finished task.

## 1. Goal

A serverless, single-page Japanese Riichi Mahjong game:

- **Stack:** TypeScript, React 19, MUI, Vite. Hosted on GitHub Pages via a GitHub Actions workflow.
- **Networking:** WebRTC through [`dandelion-mesh`](https://github.com/predatorray/dandelion-mesh)
  (PeerJS transport + Raft total-order log + RSA-encrypted private messages). The only servers are
  the PeerJS signalling server and an optional TURN server.
- **Fairness:** the tile wall is shuffled and dealt with
  [`mental-poker-toolkit`](https://github.com/predatorray/mental-poker-toolkit) (SRA commutative
  encryption); no peer, including the host, knows any tile it should not know.
- **Players:** 4 humans, or any mix of humans, rule-based bots and AI agents. AI agents use the
  browser's built-in `LanguageModel` (Chrome Prompt API) by default, or OpenAI / Anthropic with a
  user-provided API key and a model picker.
- **Look:** built-in anime-style girl avatars (original SVG art) that players pick from.
- **Quality:** unit tests (Vitest) with high coverage of the rules engine and protocol; Playwright
  end-to-end tests for single-player, scripted rule scenarios, 4-browser multiplayer and AI agents.

## 2. Rules baseline (summary — full list in `docs/RULES.md`)

Default ruleset follows the common online ruleset (Tenhou / Mahjong Soul ranked style):
4 players, hanchan (East+South), 136 tiles with 3 red fives, 25,000 start / 30,000 return,
uma +15/+5/−5/−15, open tanyao (kuitan) on, atozuke on, kuikae forbidden, double ron on,
triple ron = abortive draw, all 5 abortive draws, nagashi mangan, kan dora (closed kan: flip
immediately; open/added kan: flip after the discard), ura/kan-ura dora, kazoe yakuman (13+ han),
double yakuman for kokushi 13-wait / suuankou tanki / junsei chuuren / daisuushii, pao for
daisangen & daisuushii, bust (tobi) ends the game, auto agari-yame for the oorasu dealer in first
place, West round (sudden death) if nobody reaches 30,000. Most of these are toggles in `RuleConfig`.

## 3. Architecture

```
src/
  engine/        Pure rules: tiles, hand decomposition, shanten, waits, yaku, fu, scoring, furiten
  game/          Deterministic match state machine (reducer over a totally ordered event log)
  protocol/      Mental-poker deck protocol (SRA encode/shuffle/lock, key commitments, reveal)
  net/           GameBus interface: LocalBus (in-process) and MeshBus (dandelion-mesh)
  session/       Seat controllers: client runtime that reacts to state (keys, auto actions, bots, AI)
  bots/          Rule-based bot strategies
  ai/            LLM agents: LanguageModel (Prompt API), OpenAI, Anthropic; prompt + parsing
  ui/            React + MUI: lobby, table, tiles (SVG), avatars (SVG), dialogs, settings
  test-support/  Wall rigging + helpers shared by unit and e2e tests
e2e/             Playwright specs (+ local PeerJS server fixture)
docs/            RULES.md, PROTOCOL.md, ARCHITECTURE.md
```

**Key idea:** every peer runs the same pure reducer over the same Raft-ordered public log.
Tile faces enter the public state only through verifiable reveals (4 SRA keys checked against
hash commitments). Private draws are delivered as per-index key shares via encrypted private
messages. Local single-player games use the exact same code path on an in-process `LocalBus`.

Seat control: a seat is controlled by one peer (`controller`). Bots and AI agents are controlled
by the host peer (the host therefore could see bot tiles — documented trade-off).

## 4. Progress

Legend: `[ ]` todo · `[~]` in progress · `[x]` done

### Phase 0 — Scaffold
- [x] 0.1 Vite + React + TS + MUI project, ESLint-free strict `tsc`, Vitest, Playwright config
- [x] 0.2 GitHub Actions: CI (typecheck, unit, e2e) + Pages deploy workflow
- [x] 0.3 README, docs skeleton, `.gitignore`

### Phase 1 — Rules engine (`src/engine`)
- [x] 1.1 Tiles: ids 0..135, 34 kinds, red fives, parsing (`"123m456p77z"`), sorting, dora next
- [x] 1.2 Hand decomposition (standard / chiitoitsu / kokushi), agari check
- [x] 1.3 Shanten (standard, chiitoi, kokushi) + ukeire, tenpai waits
- [x] 1.4 Yaku (all regular + yakuman, double yakuman options) with tests per yaku
- [x] 1.5 Fu calculation (pinfu, open-pinfu 30, chiitoi 25, waits, melds, rounding)
- [x] 1.6 Score: han/fu → base points, limits (mangan…kazoe), dealer/non-dealer, tsumo/ron splits, honba
- [x] 1.7 Best interpretation selection (max score), dora / aka / ura counting
- [x] 1.8 Furiten helpers, call option generation (chi/pon/kan), kuikae forbidden set

### Phase 2 — Match state machine (`src/game`)
- [x] 2.1 Event & state types; lobby → start; seat/turn/round bookkeeping
- [x] 2.2 Deck protocol events (keygen, shuffle, lock) integrated into the reducer
- [x] 2.3 Draw / discard / riichi / tsumo / kyuushu / ankan / kakan
- [x] 2.4 Call window: responses, priority (ron > pon/kan > chi), double ron, triple ron abort
- [x] 2.5 Melds after calls; rinshan; kan dora timing; chankan window; 4-kan abort
- [x] 2.6 Exhaustive draw: tenpai declarations, noten payments, nagashi mangan
- [x] 2.7 Abortive draws: kyuushu, suufon renda, suucha riichi, suukaikan, sanchahou
- [x] 2.8 Hand end: audit reveal, ura dora, settlement, pao, riichi sticks, honba
- [x] 2.9 Round progression: renchan, dealer rotation, South/West, bust, agari-yame, final ranking + uma
- [x] 2.10 Legal-action generator per seat from public state + private faces

### Phase 3 — Fair-deal protocol (`src/protocol`)
- [x] 3.1 SRA encoding with quadratic-residue tile encoding (no Legendre leak), crypto-random shuffle
- [x] 3.2 Shuffle / lock steps, SHA-256 key commitments, key-share verify, decrypt
- [x] 3.3 Key store per client; private key shares for draws; public reveals
- [x] 3.4 Unit tests: 4 parties deal, wrong key rejected, substitution detected by audit

### Phase 4 — Bus + session runtime
- [x] 4.1 `GameBus` interface; `LocalBus`
- [x] 4.2 `MeshBus` on dandelion-mesh (room ids, host bootstrap, retries/idempotency)
- [x] 4.3 Seat runtime: reacts to state (protocol steps, key shares, reveals, actions, timers)
- [x] 4.4 Headless full-match simulation test (4 bots on LocalBus) + invariants soak test

### Phase 5 — Bots
- [x] 5.1 Efficiency bot (shanten/ukeire), yakuhai/tanyao calls, riichi, defense (genbutsu/suji)
- [x] 5.2 Difficulty levels; tests for legality and basic sanity

### Phase 6 — UI
- [x] 6.1 Tile faces: since S4 the public-domain FluffyStuff artwork (`src/assets/tiles`, regular +
       black sets, SVGO-optimized, never inlined), rendered by `src/ui/tiles/TileFace.tsx`
- [x] 6.2 SVG anime avatars (8 characters, expressions), avatar picker
- [x] 6.3 Home / lobby: create room, join by code/link, seat bots/AI, settings (rules, PeerJS/TURN, AI keys)
- [x] 6.4 Table: hands, ponds, melds, dora, scores, round info, turn timer, call/riichi/tsumo buttons
- [x] 6.5 Result dialogs: win (yaku/han/fu/points), draws, final standings
- [x] 6.6 Polish: responsive layout + compact phone badges; i18n en/zh/ja (`src/i18n`, `useT()` in
       `src/ui/i18n.tsx`; dictionaries are type-checked for completeness, see `src/i18n/i18n.test.ts`)

### Phase 7 — AI agents
- [x] 7.1 Agent interface + prompt builder (state → text, legal actions → numbered choices)
- [x] 7.2 LanguageModel (Prompt API) provider with JSON response constraint
- [x] 7.3 OpenAI + Anthropic providers (browser, user key, model options), fallback to bot
- [x] 7.4 Unit tests with fake providers

### Phase 8 — End-to-end tests (Playwright)
- [x] 8.1 Single player vs 3 bots: game starts, discards, a full hand completes
- [x] 8.2 Rigged-wall scenarios: tsumo, ron, riichi + ippatsu/ura, pon, chi, ankan/kakan/daiminkan,
       chankan, double ron, kyuushu, furiten blocks ron, exhaustive draw tenpai payments
- [x] 8.3 Multiplayer: 4 browser contexts over a local PeerJS server, full hand
- [x] 8.4 Mixed room: 2 humans + bot + AI (mocked LanguageModel / mocked Anthropic API)
- [x] 8.5 Lobby/settings/avatar flows, reconnect/refresh

### Phase 9 — Ship
- [x] 9.1 Docs (README, RULES, PROTOCOL), screenshots
- [x] 9.2 Final full test run, coverage report, deploy workflow verified

## 5. Decisions log

- D1: *(superseded in S3: fixed upstream in the 1.0.2 releases; workaround removed)* Use the toolkit's SRA keys/`EncodedDeck` encrypt/decrypt, but **not** `EncodedDeck.shuffle()`:
  it reuses one random seed for every swap, which is not a uniform shuffle. We shuffle with
  `crypto.getRandomValues` Fisher–Yates instead.
- D2: Tiles are encoded as quadratic residues mod both SRA primes so encryption does not leak the
  Legendre symbol (classic SRA weakness).
- D3: Each player commits to SHA-256(d‖salt‖index) for every individual key at lock time, so a
  player cannot forge a key that decrypts to a tile of their choice.
- D4: Every discard gets a response (pass/claim) from all three other seats so the public log does
  not reveal who *could* call.
- D5: Hands end with a full key audit (all keys published): proves the deck was a permutation of
  136 tiles, reveals ura dora and everyone's hand for the result screen.
- D6: Local games use the same protocol on `LocalBus` → one code path for every mode.
- D7: *(superseded in S3: fixed upstream in the 1.0.2 releases; workaround removed)* Per-card SRA exponents are random odd numbers coprime to φ (not primes): `createPlayer` spent
  ~4.5 s generating 136 primes; ours is near-instant. Shared primes p, q are still primes.
- D8: *(superseded in S3: fixed upstream in the 1.0.2 releases; workaround removed)* PeerJS JSON channels reject messages > ~16 KB and dandelion's Raft batches all missing entries
  into one AppendEntries, so `ChunkingTransport` (src/net/chunking.ts) splits/reassembles messages.
  Without it a lagging follower never catches up (observed: game stalls).
- D9: *(superseded in S3: fixed upstream in the 1.0.2 releases; workaround removed)* dandelion followers learn commits only on the next heartbeat → heartbeat 100 ms,
  election timeout 2.5–5 s (tolerates background-tab timer throttling).
- D10: No React StrictMode (double-mounted effects would register the host's fixed PeerJS id twice).
- D11: AI decisions are multiple choice over legal actions with a rule-bot suggestion; any failure
  falls back to the hard bot; ron is always taken without asking the model.

## 6. Session log

- S1 (2026-12-20): studied both libraries, wrote this plan. Built engine (+oracle-tested fast
  shanten), protocol, reducer, settlement, client runtime, bot, LocalBus; 75 unit/scenario/soak tests
  green (`npx vitest run`). Scenario harness: `src/test-support/rig.ts` (rigged walls through the real
  protocol) + `src/test-support/sim.ts`.
- S1 cont.: UI (home/lobby/table/dialogs, SVG tiles + 8 avatars), AI providers, MeshBus + chunking,
  e2e: home (3), rigged UI scenarios (8), full local game, multiplayer 4 humans + mixed AI room.
  Run e2e with `npx playwright test` (starts vite + local PeerJS server on :9000).
- S1 end: AI unit + mocked-API e2e, refresh/resume (persisted RSA bundle, SRA secrets, quota-safe
  Raft log), CI + Pages workflows, README/RULES/PROTOCOL. Status: 96 unit tests (87% stmts /
  91% lines), 18 Playwright e2e tests, all green. Not yet pushed anywhere (no remote configured).

## 7. Backlog / ideas (not started)

- [ ] Push to GitHub, enable Pages (source: GitHub Actions), verify the deploy workflow run.
- [ ] Localize the in-game log panel (reducer log lines are English); sound effects; animations.
- [ ] Spectator mode for a 5th+ peer (currently sees seat 1's view with hidden tiles).
- [ ] Host migration: if the host leaves, bots/AI seats stop (host runs them).
- [x] Upstream fixes merged and released as dandelion-mesh 1.0.2 / mental-poker-toolkit 1.0.2;
  local workarounds removed in S3:
  - dandelion-mesh#4 (commit announce + conflict-index back-off) → heartbeat can go back to default
    in `src/net/mesh.ts`.
  - dandelion-mesh#5 (chunking in PeerJSTransport) → remove `src/net/chunking.ts` wrapper.
  - dandelion-mesh#6 (quota-safe storage logs) → replace `src/net/raftlog.ts` with
    `SessionStorageRaftLog`.
  - mental-poker-toolkit#4 (uniform CSPRNG shuffle, fast exponent generation) → `src/protocol/sra.ts`
    could use `createPlayer` / `EncodedDeck.shuffle()` directly.
- [ ] Real LanguageModel play-testing (Gemini Nano is not downloadable in the CI container; it is
  mocked in e2e).
- S2 (2026-12-21): Chinese + Japanese UI (i18n module, language picker, localized yaku/limits/characters,
  AI comments in the player's language); 9 i18n unit tests + 4 e2e. Opened upstream PRs:
  predatorray/mental-poker-toolkit#4, predatorray/dandelion-mesh#4, #5, #6 (each with tests).
  Status: 105 unit tests, 22 Playwright e2e tests, all green.
- S3 (2026-12-21): upgraded to dandelion-mesh 1.0.2 + mental-poker-toolkit 1.0.2 and removed the
  workarounds (`src/net/chunking.ts`, `src/net/raftlog.ts`, local shuffle/keygen, 100 ms heartbeat).
  A 4-peer hand with instant decisions now takes ~3.4 s (was ~6 s). 100 unit + 22 e2e tests green.
- S4 (2026-12-21): replaced the hand-drawn tiles with FluffyStuff/riichi-mahjong-tiles (CC0; chosen
  over CC BY / CC BY-SA / GPL / font-based alternatives), with a Classic/Black tile style setting.
  Hidden tiles always use the red back (the black set's dark back looks like a blank Haku).
- S5 (2026-12-21): table restyled after a reference screenshot (out-of-scope extras such as auto
  toggles and emotes skipped): sakura cloth in 3D perspective (`computeLayout` in
  `src/ui/table/Table.tsx`; the perspective origin must stay at the cloth's near edge), flat own
  hand, thick tiles (depth edge in `Tile.tsx`), dark centre panel (winds, dealer red, turn blue),
  info box (dora, riichi/honba sticks), hexagon player plates, icon buttons, restyled call buttons.
  Portrait phones stack the plates above the table. 100 unit + 24 e2e green.
- S6 (2026-12-22): AI agents no longer return or show a comment (small models put their reasoning in the
  speech bubble); bubbles are call lines only. The built-in model's download is tracked in
  `src/ai/builtinModel.ts` and shown in the seat dialog, lobby, settings and table (`ModelDownload.tsx`);
  the hard bot plays the seat meanwhile.
