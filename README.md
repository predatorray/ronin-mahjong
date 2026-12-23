<div align="center">
  <a href="https://www.predatorray.me/ronin-mahjong/"><img src="docs/logo.webp" alt="Ronin Mahjong" height="120"></a>
  <br>
  <a href="https://www.predatorray.me/ronin-mahjong/"><img src="https://github.com/predatorray/ronin-mahjong-ios/raw/main/docs/en/logo.webp" alt="Ronin Mahjong" height="160"></a>
  <h1>Ronin Mahjong 浪人麻雀</h1>
  <h3><em>Fair, serverless, peer-to-peer Japanese Riichi Mahjong in the browser</em></h3>
</div>

<p align="center">
  <i>Browsers connect directly over WebRTC, and all four seats shuffle the wall together,<br>so nobody, the host included, can see or pick tiles they shouldn't.</i>
</p>

<p align="center">
  <a href="https://www.predatorray.me/ronin-mahjong/"><img alt="Play now" src="https://img.shields.io/badge/play-online-c8242b"></a>
  <a href="https://github.com/predatorray/ronin-mahjong/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/predatorray/ronin-mahjong/ci.yml?branch=main&label=CI"></a>
  <a href="https://github.com/predatorray/ronin-mahjong/actions/workflows/deploy.yml"><img alt="Deploy" src="https://img.shields.io/github/actions/workflow/status/predatorray/ronin-mahjong/deploy.yml?branch=main&label=deploy"></a>
  <a href="#license"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-blue"></a>
</p>

<p align="center">
  <b>English</b> | <a href="README.zh-CN.md">简体中文</a> | <a href="README.ja.md">日本語</a>
</p>

<h3 align="center"><a href="https://www.predatorray.me/ronin-mahjong/">▶ Play now</a></h3>

---

<p align="center">
  <a href="https://www.predatorray.me/ronin-mahjong/"><img src="docs/screenshots/home.webp" alt="Main menu"></a>
</p>

<table>
  <tr>
    <td width="50%" align="center"><img src="docs/screenshots/solo.webp" alt="Table before a game with bots"><br><sub>Table before a game with bots</sub></td>
    <td width="50%" align="center"><img src="docs/screenshots/online.webp" alt="Online room with an invite code"><br><sub>Online room with an invite code</sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="docs/screenshots/profile.webp" alt="Choosing a character"><br><sub>Choosing a character</sub></td>
    <td width="50%" align="center"><img src="docs/screenshots/rules.webp" alt="Turn timer and optional rules"><br><sub>Turn timer and optional rules</sub></td>
  </tr>
</table>

<p align="center">
  <img src="docs/screenshots/home-phone.webp" alt="Main menu on a phone, in Japanese" width="250">
  &nbsp;&nbsp;
  <img src="docs/screenshots/solo-phone.webp" alt="Table on a phone" width="250">
</p>

## Features

* **Play with anyone:** four humans, or any mix of humans, rule-based bots (easy / normal / hard) and
  AI agents.
* **No game server.** Players talk to each other directly. The only servers involved are a PeerJS
  signalling server and an optional TURN server.
* **Nobody deals.** The wall is shuffled and dealt with encryption that every player takes part in, and
  each hand is audited when it ends.
* **Common online rules** (Tenhou / Mahjong Soul style): red fives, open tanyao, double ron, kan
  dora, ura dora, abortive draws, nagashi mangan, pao, furiten, West round and more. See
  [docs/RULES.md](docs/RULES.md).
* **Eight original anime-style characters** to play as. Each has painted portraits with changing
  expressions and her own Japanese voice for riichi, pon, chi, kan, ron, tsumo, winning and losing.
  Big calls get a cut-in.
* **Classic riichi tiles** in ivory or black (Settings → Gameplay).
* **English, 中文 and 日本語.** The language follows your browser and can be changed on the home screen
  or in Settings. Yaku, limits, character names and speech lines are translated.

## How to play

Open **[www.predatorray.me/ronin-mahjong](https://www.predatorray.me/ronin-mahjong/)** and pick one:

* **Play vs bots:** seats you with three bots. Pick the game length and bot strength, then start.
* **Host a room:** creates a room code and an invite link. Friends join with the link or the code.
  The host can fill empty seats with bots in one click.
* **Join a room:** type the code or paste the invite link.

Click the portrait on the main menu to change your name or character. At the table, the host taps a
seat to choose a friend, a bot or an AI agent for it. **Rules** opens the turn timer and optional
rules, each with a short explanation.

### AI agents

AI agents use the browser's built-in `LanguageModel` (Chrome Prompt API, free and on device) or
OpenAI / Anthropic with your own API key. The built-in model is a large one-time download; the game
shows its progress, and a bot plays the AI seat until it is ready.

### Settings

The gear icon opens tile labels, bot speed, character voices (on/off, volume), your own PeerJS and
TURN servers, and AI API keys and models. Keys stay in your browser and are only used when *your* AI
seats call the provider.

## How it works

* **Networking:** [dandelion-mesh](https://github.com/predatorray/dandelion-mesh) connects the
  browsers over WebRTC (PeerJS transport) and provides Raft total order and encrypted private messages.
* **Fair deal:** [mental-poker-toolkit](https://github.com/predatorray/mental-poker-toolkit) provides the
  SRA encryption. Key commitments and an end-of-hand audit expose cheating. Bot and AI
  seats run in the host's browser, so the host could in principle read *their* hands. See
  [docs/PROTOCOL.md](docs/PROTOCOL.md) for the protocol and its known limitations.

## Development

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

### Project layout

| Path | What |
|------|------|
| `src/engine` | Pure rules: tiles, shanten, decomposition, yaku, fu, points |
| `src/game` | Deterministic match reducer, legal actions, settlement |
| `src/protocol` | SRA fair-deal primitives |
| `src/net` | `GameBus`: in-process `LocalHub`, WebRTC `MeshBus`, chunking transport |
| `src/session` | `GameClient` (per-peer runtime), deciders, `GameSession` used by the UI |
| `src/bots`, `src/ai` | Rule-based bot; LLM agents and providers |
| `src/ui` | React + MUI screens, tile rendering, character portraits and voice lines |
| `src/i18n` | English, Chinese and Japanese text |
| `src/assets/tiles` | Tile artwork |
| `src/test-support` | Rigged walls, scripted deciders, headless simulations |
| `e2e` | Playwright specs (rigged-wall scenarios, 4-browser multiplayer, AI, refresh) |

### Deployment

Pushing to `main` runs `.github/workflows/deploy.yml`, which tests, builds and publishes `dist/` to
[GitHub Pages](https://www.predatorray.me/ronin-mahjong/). In a fork, enable Pages with source
**GitHub Actions** in the repository settings. The build uses hash routing and relative asset paths,
so it works under any sub-path. CI (`ci.yml`) runs type checks, unit tests with coverage and the
Playwright suite.

## Credits

The tile artwork is from [FluffyStuff/riichi-mahjong-tiles](https://github.com/FluffyStuff/riichi-mahjong-tiles)
(public domain, CC0). The character art and voices are AI-generated; see
[tools/character-art](tools/character-art/README.md).

## License

MIT
