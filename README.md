# Ronin Mahjong 浪人麻雀

Serverless, fair, peer-to-peer Japanese Riichi Mahjong in the browser.

* **No game server.** Players talk to each other directly over WebRTC through
  [dandelion-mesh](https://github.com/predatorray/dandelion-mesh) (PeerJS transport, Raft total
  order, encrypted private messages). The only servers involved are a PeerJS signalling server and an
  optional TURN server.
* **Nobody deals.** The wall is shuffled and dealt with
  [mental-poker-toolkit](https://github.com/predatorray/mental-poker-toolkit) SRA encryption, key
  commitments and an end-of-hand audit, so nobody (the host included) sees or picks tiles they
  shouldn't. See [docs/PROTOCOL.md](docs/PROTOCOL.md).
* **Common online rules** (Tenhou / Mahjong Soul style): red fives, open tanyao, double ron, kan
  dora, ura dora, abortive draws, nagashi mangan, pao, furiten, West round and more. See
  [docs/RULES.md](docs/RULES.md).
* **Play with anyone:** four humans, or any mix of humans, rule-based bots (easy / normal / hard) and
  AI agents. AI agents use the browser's built-in `LanguageModel` (Chrome Prompt API, free and on
  device) or OpenAI / Anthropic with your own API key. The built-in model is a large one-time download;
  the game shows its progress, and a bot plays the AI seat until it is ready.
* **Classic riichi tile artwork** from [FluffyStuff/riichi-mahjong-tiles](https://github.com/FluffyStuff/riichi-mahjong-tiles)
  (public domain), in ivory or black (Settings → Gameplay).
* **Eight original anime-style characters** to play as. Each has painted portraits with changing
  expressions and her own Japanese voice for riichi, pon, chi, kan, ron, tsumo, winning and losing.
  Big calls get a cut-in. The art and voices are AI-generated; see
  [tools/character-art](tools/character-art/README.md).
* **English, 中文 and 日本語.** The language follows your browser and can be changed on the home screen
  or in Settings. Yaku, limits, character names and speech lines are translated.

## Play

![Main menu](docs/screenshots/home.webp)

* **Play vs bots:** seats you with three bots. Pick the game length and bot strength, then start.
* **Host a room:** creates a room code and an invite link. Friends join with the link or the code.
  The host can fill empty seats with bots in one click.
* **Join a room:** type the code or paste the invite link.
* **Your character:** click the portrait on the main menu to change your name or character.
* **At the table:** the host taps a seat to choose a friend, a bot or an AI agent for it. **Rules**
  opens the turn timer and optional rules, each with a short explanation.

![Table before the game](docs/screenshots/solo.webp)

* **Settings** (gear icon):
  * tile labels, bot speed, and character voices (on/off, volume);
  * your own PeerJS server and a TURN server;
  * AI API keys and models.

  Keys stay in your browser and are only used when *your* AI seats call the provider.

## Develop

```bash
npm install
```

```bash
npm run dev
```

```bash
npm test
```

```bash
npx playwright test
```

`npm test` runs the unit, scenario and simulation tests (Vitest). `npx playwright test` runs the
end-to-end tests; it starts Vite and a local PeerJS server on port 9000 by itself. For other local
multiplayer testing, start the signalling server with:

```bash
npm run peer-server
```

Then set the PeerJS host to `localhost`, port `9000`, TLS off in Settings → Network.

| Path | What |
|------|------|
| `src/engine` | Pure rules: tiles, shanten, decomposition, yaku, fu, points |
| `src/game` | Deterministic match reducer, legal actions, settlement |
| `src/protocol` | SRA fair-deal primitives |
| `src/net` | `GameBus`: in-process `LocalHub`, WebRTC `MeshBus`, chunking transport |
| `src/session` | `GameClient` (per-peer runtime), deciders, `GameSession` used by the UI |
| `src/bots`, `src/ai` | Rule-based bot; LLM agents and providers |
| `src/ui` | React + MUI screens, tile rendering, character portraits and voice lines |
| `src/assets/tiles` | Tile artwork from [FluffyStuff/riichi-mahjong-tiles](https://github.com/FluffyStuff/riichi-mahjong-tiles) (public domain, CC0) |
| `src/test-support` | Rigged walls, scripted deciders, headless simulations |
| `e2e` | Playwright specs (rigged-wall scenarios, 4-browser multiplayer, AI, refresh) |

## Deploy

Pushing to `main` runs `.github/workflows/deploy.yml`, which tests, builds and publishes `dist/` to
GitHub Pages. Enable Pages with source **GitHub Actions** in the repository settings. The build uses
hash routing and relative asset paths, so it works under any sub-path. CI (`ci.yml`) runs type
checks, unit tests with coverage and the Playwright suite.

## License

MIT
