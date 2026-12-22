#!/usr/bin/env node
/**
 * Hosts a match for four agents: one isolated browser per player in one online room, over a local
 * PeerJS server. Agents play through seat.mjs; the page itself records the events.
 *   node tools/agent-match/run.mjs [config.json] [--out match-output/name]
 */
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { chromium } from '@playwright/test';
import express from 'express';
import { ExpressPeerServer } from 'peer';
import { createServer } from 'vite';
import { writeScript } from './script.mjs';
import { buildTimeline } from './timeline.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const { values, positionals } = parseArgs({ allowPositionals: true, options: { out: { type: 'string' } } });
const config = JSON.parse(readFileSync(positionals[0] ?? path.join(here, 'match.example.json'), 'utf8'));
const out = path.resolve(values.out ?? path.join(root, 'match-output', new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')));
mkdirSync(out, { recursive: true });

const PORT = Number(process.env.MATCH_PORT ?? 7420);
/** the default is shorter than the 2-minute limit of an agent's shell command; Node's fetch gives up at 5 minutes */
const WAIT_MS = Math.min(280, config.waitSeconds ?? 90) * 1000;
const DECISION_TIMEOUT_MS = (config.decisionTimeoutSeconds ?? 240) * 1000;
const RESULT_HOLD_MS = 8000;
/** 0 plays until the game itself ends */
const HANDS = (config.hands ?? 1) || Infinity;
/** a player's line is only aired if they stayed quiet for this many decisions; models overdo table talk */
const TALK_EVERY = config.talkEvery ?? 4;
const SIZE = { width: 1280, height: 720 };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const say = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

// --- servers -----------------------------------------------------------------

const vite = await createServer({ root, logLevel: 'warn', server: { port: 0, host: '127.0.0.1', watch: null, hmr: false } });
await vite.listen();
const appUrl = `http://127.0.0.1:${vite.httpServer.address().port}`;
const peerApp = express();
const peerServer = http.createServer(peerApp);
peerApp.use('/', ExpressPeerServer(peerServer, { path: '/', allow_discovery: false }));
await new Promise((r) => peerServer.listen(0, '127.0.0.1', r));

// --- players -----------------------------------------------------------------

const room = `match${randomBytes(4).toString('hex')}`;
const network = { peerHost: '127.0.0.1', peerPort: peerServer.address().port, peerPath: '/', peerSecure: false, stun: false };
// one agent may think for minutes: no turn or call timers
const rules = { length: config.length ?? 'east', turnSeconds: 0, callSeconds: 0 };
const players = [];
for (const [i, p] of config.players.entries()) {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    args: ['--host-resolver-rules=MAP www.googletagmanager.com ~NOTFOUND'],
  });
  const context = await browser.newContext({ viewport: SIZE, recordVideo: { dir: out, size: SIZE } });
  const page = await context.newPage();
  const videoStart = Date.now();
  page.on('pageerror', (e) => say(`${p.name} page error:`, e.message));
  await page.addInitScript((s) => (window.__roninSettings = s), { name: p.name, avatar: p.avatar, network, rules, language: 'en' });
  await page.addInitScript(([seat, labels]) => (window.__matchLabels = { seat, labels }), [i, config.players.map((x) => x.label ?? null)]);
  await page.addInitScript({ path: path.join(here, 'page.js') });
  await page.goto(`${appUrl}/#/${i ? 'room' : 'host'}/${room}?test=1`);
  await page.getByTestId('lobby').waitFor({ timeout: 60_000 });
  // join one at a time, so seats follow the order of the config
  await players[0]?.page.waitForFunction((n) => window.__ronin.state.lobbySeats.filter(Boolean).length === n, i + 1, { timeout: 60_000 });
  players.push({ ...p, seat: i, key: `${p.avatar}-${randomBytes(3).toString('hex')}`, browser, context, page, videoStart, decision: null, busy: false, heard: 0, quietFor: TALK_EVERY });
}

const notes = [];
const talk = [];
const log = [];
let hand = 0;
let lastHand = '';
let over = null;

/** Append new events to disk as they happen. They say nothing about concealed tiles until the hand ends. */
async function saveLog() {
  log.push(...(await players[0].page.evaluate((n) => window.__match.log.slice(n), log.length)));
  writeFileSync(path.join(out, 'events.json'), JSON.stringify(log));
  writeFileSync(path.join(out, 'notes.json'), JSON.stringify(notes, null, 1));
}

/** Refresh a seat's pending decision from its page. */
async function look(p) {
  const status = await p.page.evaluate(() => window.__match.status());
  if (typeof status !== 'number') {
    p.decision = null;
  } else if (p.decision?.id !== status) {
    const askedAt = Date.now();
    const d = await p.page.evaluate(() => window.__match.describe());
    // the match loop and a player's request may look at the same time: keep the first
    if (p.decision?.id !== status) p.decision = { id: status, askedAt, ...d };
  }
  return p.decision;
}

async function play(p, index, { why = '', say: line = '', fallback = false } = {}) {
  const d = p.decision;
  const c = d.choices[index];
  // on calls and wins the character's own line is shown, so an extra one would clash with it
  const mayTalk = p.quietFor >= TALK_EVERY && (c.action === 'discard' || c.action === 'pass');
  const text = mayTalk ? String(line).slice(0, 80).trim() : '';
  p.quietFor = text ? 0 : p.quietFor + 1;
  if (text) {
    talk.push({ seat: p.seat, text });
    await Promise.all(players.map((x) => x.page.evaluate(([s, t]) => window.__ronin.addBubble(s, t), [p.seat, text])));
  }
  const playedAt = Date.now();
  for (const selector of c.click) await p.page.locator(selector).first().click({ timeout: 10_000 });
  await p.page.waitForFunction((id) => window.__match.status() !== id, d.id, { timeout: 10_000 });
  notes.push({
    seat: p.seat, hand: d.hand, kind: d.kind, action: c.action, choice: c.label, options: d.choices.length,
    askedAt: d.askedAt, playedAt, thinkMs: playedAt - d.askedAt,
    why: String(why).slice(0, 700), say: text, botFallback: fallback,
  });
  p.decision = null;
  say(`${p.name}: ${c.label}${fallback ? ' [timeout fallback]' : ''} (${((playedAt - d.askedAt) / 1000).toFixed(1)}s)`);
}

// --- agent endpoint ------------------------------------------------------------

const app = express();
app.use(express.json());
app.post('/play', async (req, res) => {
  const p = players.find((x) => x.key === req.body?.key);
  res.type('text/plain');
  if (!p) return res.status(403).send('Unknown seat key.');
  if (p.busy) return res.status(409).send('Another command for this seat is still running. Run one at a time.');
  p.busy = true;
  try {
    const { choice } = req.body;
    if (choice !== null) {
      const d = await look(p);
      if (!d) {
        if (!over) return res.send('No decision is pending. Your move was not played. Run the command again with only your key.');
      } else if (!d.shown) {
        // never apply a number chosen for an older list
        d.shown = true;
        return res.send(`That move came too late and was not played. The current decision is:\n${render(p, d)}`);
      } else if (!Number.isInteger(choice) || choice < 1 || choice > d.choices.length) {
        return res.send(`Choose a number from 1 to ${d.choices.length}.\n${render(p, d)}`);
      } else {
        await play(p, choice - 1, req.body);
      }
    }
    const end = Date.now() + WAIT_MS;
    while (Date.now() < end) {
      if (over) return res.send(`GAME OVER\n${over}`);
      const d = await look(p);
      if (d) {
        d.shown = true;
        return res.send(render(p, d));
      }
      await sleep(80);
    }
    res.send('WAITING for the other players. Run the command again with only your key.');
  } catch (e) {
    say(`${p.name} error:`, e.message);
    if (!res.headersSent) res.status(500).send('Something went wrong. Run the command again with only your key.');
  } finally {
    p.busy = false;
  }
});

function render(p, d) {
  const heard = talk.slice(p.heard).filter((t) => t.seat !== p.seat).map((t) => `${players[t.seat].name}: "${t.text}"`);
  p.heard = talk.length;
  const news = lastHand && p.toldHand !== hand ? [`The last hand ended: ${lastHand}`] : [];
  p.toldHand = hand;
  return [...news, ...(heard.length ? [`Table talk: ${heard.join('  ')}`] : []), d.text, 'Choices:', ...d.choices.map((c, i) => `${i + 1}. ${c.label}`)].join('\n');
}

const api = await new Promise((r) => {
  const s = app.listen(PORT, '127.0.0.1', () => r(s));
});

// --- match -------------------------------------------------------------------

const meta = () => ({
  room, rules, handsPlayed: hand, video: SIZE, videoScale: config.videoScale,
  players: players.map((p) => ({ seat: p.seat, name: p.name, avatar: p.avatar, model: p.model, label: p.label, videoStart: p.videoStart, videoFile: `seat${p.seat}-${p.avatar}.webm` })),
});
const seated = await players[0].page.evaluate(() => window.__ronin.state.lobbySeats.map((s) => s.name));
if (seated.some((n, i) => n !== players[i].name)) throw new Error(`unexpected seat order: ${seated.join(', ')}`);
await players[0].page.getByTestId('lobby-start').click();
writeFileSync(path.join(out, 'seats.json'), JSON.stringify(players.map(({ seat, name, model, avatar, key }) => ({ seat, name, model, avatar, key })), null, 1));
say(`match ready, output in ${out}`);
for (const p of players) console.log(`SEAT ${p.seat} ${p.name} model=${p.model} key=${p.key}`);

let failed = null;
try {
  while (!over) {
    await sleep(500);
    if ((await players[0].page.evaluate(() => window.__match.status())) === 'result') {
      hand++;
      const summary = await players[0].page.evaluate(() => window.__match.result());
      say(`hand ${hand}: ${summary}`);
      await sleep(RESULT_HOLD_MS);
      await saveLog();
      if (hand >= HANDS) {
        over = summary;
        break;
      }
      lastHand = summary;
      for (const p of players) await p.page.getByTestId('result-ok').click({ timeout: 5000 }).catch(() => {});
      await players[0].page.waitForFunction(() => window.__match.ended() || window.__match.status() !== 'result', null, { timeout: 60_000 });
      if (await players[0].page.evaluate(() => window.__match.ended())) {
        over = `${summary}\n${await players[0].page.evaluate(() => window.__match.standings())}`;
        say(over);
        // film the final standings
        await sleep(RESULT_HOLD_MS + 2000);
        await saveLog();
      }
      continue;
    }
    // an agent that stopped answering must not block the table
    for (const p of players) {
      const d = p.busy ? null : await look(p);
      if (!d || Date.now() - d.askedAt < DECISION_TIMEOUT_MS) continue;
      p.busy = true;
      try {
        await play(p, d.fallback, { fallback: true });
      } finally {
        p.busy = false;
      }
    }
    if (notes.length !== players.lastSaved) {
      players.lastSaved = notes.length;
      await saveLog();
    }
  }
} catch (e) {
  failed = e;
  over ??= `The match stopped early: ${e.message}`;
}

const logs = await Promise.all(players.map((p) => p.page.evaluate(() => JSON.stringify(window.__match.log.map((e) => e.ev))).catch(() => null)));
say(`event logs identical in all four browsers: ${logs.every((l) => l !== null && l === logs[0])}`);
writeFileSync(path.join(out, 'match.json'), JSON.stringify(meta(), null, 1));
for (const p of players) {
  const video = p.page.video();
  await p.context.close();
  renameSync(await video.path(), path.join(out, `seat${p.seat}-${p.avatar}.webm`));
  await p.browser.close();
}
// let waiting agents collect GAME OVER
await sleep(3000);
if (!failed) {
  await buildTimeline(out, vite);
  writeScript(out);
}
const linger = Number(process.env.MATCH_LINGER_MS ?? 60_000);
say(failed ? `FAILED: ${failed.stack}` : `done: ${out}`);
await sleep(linger);
api.close();
peerServer.close();
await vite.close();
process.exit(failed ? 1 : 0);
