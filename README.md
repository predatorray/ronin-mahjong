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
  <a href="https://zetaplusae.itch.io/ronin-mahjong"><img alt="Play on itch.io" src="https://img.shields.io/badge/play-itch.io-fa5c5c?logo=itchdotio&logoColor=white"></a>
  <a href="https://github.com/predatorray/ronin-mahjong/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/predatorray/ronin-mahjong/ci.yml?branch=main&label=CI"></a>
  <a href="https://github.com/predatorray/ronin-mahjong/actions/workflows/deploy.yml"><img alt="Deploy" src="https://img.shields.io/github/actions/workflow/status/predatorray/ronin-mahjong/deploy.yml?branch=main&label=deploy"></a>
  <a href="#license"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-blue"></a>
</p>

<p align="center">
  <b>English</b> | <a href="README.zh-CN.md">简体中文</a> | <a href="README.ja.md">日本語</a>
</p>

<h3 align="center"><a href="https://www.predatorray.me/ronin-mahjong/">▶ Play now</a> &nbsp;·&nbsp; <a href="https://zetaplusae.itch.io/ronin-mahjong">Play on itch.io</a></h3>

---

<p align="center">
  <a href="https://www.predatorray.me/ronin-mahjong/"><img src="docs/screenshots/home.webp" alt="Main menu"></a>
</p>

<table>
  <tr>
    <td width="50%" align="center"><img src="docs/screenshots/table.webp" alt="The table"><br><sub>The table</sub></td>
    <td width="50%" align="center"><img src="docs/screenshots/cut-in.webp" alt="A cut-in for riichi"><br><sub>A cut-in for riichi</sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="docs/screenshots/result.webp" alt="A winning hand"><br><sub>A winning hand</sub></td>
    <td width="50%" align="center"><img src="docs/screenshots/online.webp" alt="Room with a QR code for the open seat"><br><sub>Room with a QR code for the open seat</sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="docs/screenshots/profile.webp" alt="Choosing a character"><br><sub>Choosing a character</sub></td>
    <td width="50%" align="center"><img src="docs/screenshots/calculator.webp" alt="Score calculator for games at a real table"><br><sub>Score calculator for games at a real table</sub></td>
  </tr>
</table>

<p align="center">
  <img src="docs/screenshots/home-phone.webp" alt="Main menu on a phone, in Japanese" width="250">
  &nbsp;&nbsp;
  <img src="docs/screenshots/solo-phone.webp" alt="New game on a phone" width="250">
  &nbsp;&nbsp;
  <img src="docs/screenshots/table-phone.webp" alt="Table on a phone" width="250">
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
  Big calls get a cut-in. The one you choose welcomes you on the main menu and answers a click.
* **A [score calculator](https://www.predatorray.me/ronin-mahjong/calculator/)** for games at a real table: enter the winning hand and see its yaku, han, fu and
  who pays how much.
* **Your game waits for you.** Leave a game against bots and continue it later, also after closing the
  browser. In an online game you can go to the main menu and return to the room.
* **For mouse, touch and keyboard,** in a window of any size and on a phone held either way.
* **Install it on your phone** from the browser, without an app store. It opens like an app, and games
  against bots also work offline.
* **Japanese background music** during a game: five pieces to choose from, or none (Settings → Sound).
* **Classic riichi tiles** in ivory or black (Settings → Gameplay).
* **English, 简体中文, 繁體中文 and 日本語.** The language follows your browser and can be changed on the
  main menu or in Settings. Yaku, limits, character names and speech lines are translated.

## How to play

Open **[www.predatorray.me/ronin-mahjong](https://www.predatorray.me/ronin-mahjong/)**, or play on **[itch.io](https://zetaplusae.itch.io/ronin-mahjong)**, and pick one:

* **Play vs bots:** seats you with three bots. Pick the game length and bot strength, then start.
* **Host a room:** creates a room code, an invite link and a QR code. Friends join with any of them.
  The host can fill empty seats with bots in one click.
* **Join a room:** type the code, paste the invite link, or scan the QR code on the host's screen.

Click the name plate on the main menu to change your name or character. In a room, the host clicks a
seat to choose a friend, a bot or an AI agent for it. **Rules** opens the turn timer and optional
rules, each with a short explanation.

<table>
  <tr>
    <td width="50%" align="center"><img src="docs/screenshots/solo.webp" alt="Seats and rules before a game with bots"><br><sub>Seats and rules before a game with bots</sub></td>
    <td width="50%" align="center"><img src="docs/screenshots/join.webp" alt="Joining with a code, a link or a QR code"><br><sub>Joining with a code, a link or a QR code</sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="docs/screenshots/seat-ai.webp" alt="An AI agent for a seat"><br><sub>An AI agent for a seat</sub></td>
    <td width="50%" align="center"><img src="docs/screenshots/rules.webp" alt="Turn timer and optional rules"><br><sub>Turn timer and optional rules</sub></td>
  </tr>
</table>

### On your home screen

Installing is optional; the game plays the same in a browser. On a phone, the button in the top right
corner of the main menu shows how:

* **iPhone and iPad:** Share → **Add to Home Screen**. Open the app once while you are online, so that it
  can save the game. The app has its own profile and saved game, and invite links open in the browser:
  join a room in the app with the code or the QR code.
* **Android:** tap **Install**, or choose **Install app** or **Add to Home screen** in the menu of the
  browser.

Online rooms and the OpenAI and Anthropic agents need a connection.

### At the table

* **Discard** with a click, or by swiping the tile up. On a touch screen the first tap lifts the tile
  and the second one discards it. Settings → Gameplay has a switch for this. With the keyboard, choose
  a tile with the arrow keys and press Enter.
* **Waits:** when your hand is ready, or would be after the discard you point at, the table shows the
  tiles you wait for and how many of them are left.
* **Auto win** takes every win for you, and **No calls** passes on pon, chi and kan. Both are next to
  your hand and turn themselves off when the hand ends.
* **Offline players:** if somebody loses the connection, the game waits for them. The host can click
  **Offline** under their portrait and let a bot take over. The current hand is aborted then, because
  it cannot go on without that player's keys.

### AI agents

AI agents use the browser's built-in `LanguageModel` (Chrome Prompt API, free and on device) or
OpenAI / Anthropic with your own API key. The built-in model is a large one-time download; the game
shows its progress, and a bot plays the AI seat until it is ready.

### Settings

The gear icon opens the tile style and labels, discarding with one click, bot speed, music, character
voices, sound effects and vibration, your own PeerJS and TURN servers, and AI API keys and models.
Keys stay in your browser and are only used when *your* AI seats call the provider.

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
| `src/ui` | React + MUI screens, the table in perspective, character portraits, voices, sounds and music |
| `pwa` | Service worker for playing offline, and the Vite plugin that lists the files it stores |
| `site` | The pages around the game: a home page for each language, the calculator, the guides, the sitemap, and the Vite plugin that writes them |
| `src/i18n` | English, Chinese (Simplified and Traditional) and Japanese text |
| `src/assets/tiles` | Tile artwork |
| `src/test-support` | Rigged walls, scripted deciders, headless simulations |
| `e2e` | Playwright specs (rigged-wall scenarios, table controls, calculator, 4-browser multiplayer, AI, refresh, installing, offline, pages of the site, the itch.io build) |

### Pages for search engines

The build writes 24 pages: the game, the calculator and four guides (how to play, yaku, scoring, rules),
each in English (`/`), Japanese (`/ja/`), Simplified Chinese (`/zh-hans/`) and Traditional Chinese
(`/zh-hant/`). Their text is in `site/text`, one file per language. The unit tests score every hand in
the guides with the engine of the game, so an example with the wrong han fails the build.

These pages contain their full address. It is `SITE_URL` in `vite.config.ts`. **Set it to your own address
in a fork**, or search engines take your site for a copy of this one. The environment variable
`SITE_URL` overrides it.

### Deployment

Pushing to `main` runs `.github/workflows/deploy.yml`, which tests, builds and publishes `dist/` to
[GitHub Pages](https://www.predatorray.me/ronin-mahjong/). In a fork, enable Pages with source
**GitHub Actions** in the repository settings. The build uses hash routing and relative asset paths,
so it works under any sub-path. The service worker is part of the build only, not of `npm run dev`. It
loads the page from the network first, so players get a new version the next time they open or reload
the game. CI (`ci.yml`) runs type checks, unit tests with coverage and the
Playwright suite.

The same push runs `.github/workflows/itch.yml`, which makes `ronin-mahjong-itch.zip` for
[itch.io](https://zetaplusae.itch.io/ronin-mahjong). Download it from **Artifacts** on the page of the run and upload it on the
game's edit page as a file that is played in the browser. It is made with `npm run build:itch` and holds
the game alone, without the other pages and the service worker. Inside itch.io the game has no lasting
address of its own, so invitations and the guides button lead to `SITE_URL`.

## Credits

The tile artwork is from [FluffyStuff/riichi-mahjong-tiles](https://github.com/FluffyStuff/riichi-mahjong-tiles)
(public domain, CC0). The character art and voices are AI-generated; see
[tools/character-art](tools/character-art/README.md).

The background music is in the public domain (CC0) as well:

* [Hot Springs Town](https://opengameart.org/content/hot-springs-town) by Kistol
* [Asianoriental1](https://opengameart.org/content/asianoriental1) by Tozan
* [Oriental flute](https://freesound.org/s/553217/) by t-man95
* [Self Discipline](https://opengameart.org/content/self-discipline) by Tsorthan Grove
* [Tokyo - Festival Drums and Flute](https://freesound.org/s/315888/) by manuke

## License

MIT
