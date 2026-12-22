#!/usr/bin/env node
/**
 * Turns a finished match folder into timeline.json (what happened, when in the video, why) and
 * match.mp4 (the four player views side by side, with the thinking time cut out).
 *   node tools/agent-match/timeline.mjs match-output/<name>
 */
import { execFile } from 'node:child_process';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const run = promisify(execFile);
const FPS = 25;
/** how much video to keep around each event (ms) */
const LEAD = 500;
const HOLD = { deal: 2500, discard: 1300, riichi: 3000, win: 3500, result: 7500, final: 9000, default: 2200 };
const WIND = ['East', 'South', 'West', 'North'];

export async function buildTimeline(dir, vite) {
  const read = (f) => JSON.parse(readFileSync(path.join(dir, f), 'utf8'));
  const [log, notes, match] = [read('events.json'), read('notes.json'), read('match.json')];
  const host = `ronin-${match.room}-host`;
  const load = (f) => vite.ssrLoadModule(f);
  const { applyEvent, createMatch } = await load('/src/game/reducer.ts');
  const { liveEnd, liveRemaining } = await load('/src/game/helpers.ts');
  const { DEAL_END, DORA_START } = await load('/src/game/types.ts');
  const { shantenOfIds, waits } = await load('/src/engine/hand.ts');
  const { compareTiles, doraFromIndicator, idsToCounts, kindOf, kindToString, tileToString } = await load('/src/engine/tiles.ts');

  // First pass: the end-of-hand audit reveals the whole wall of every finished hand.
  const walls = {};
  const first = createMatch(host);
  for (const { ev, sender } of log) {
    applyEvent(first, ev, sender);
    if (first.hand?.result) walls[first.hand.seq] = { ...first.hand.faces };
  }

  // Second pass: tell the story with every hand open.
  const st = createMatch(host);
  const entries = [];
  const unused = notes.map((n) => ({ ...n }));
  const claims = {};
  let lastDeal = 0;
  let resulted = 0;
  let finished = false;

  const names = (ids) => [...ids].sort(compareTiles).map(tileToString);
  for (const { ms, ev, sender } of log) {
    const before = st.hand && { drawn: st.hand.drawn, turn: st.hand.turn };
    const rejected = st.rejected.length;
    applyEvent(st, ev, sender);
    const h = st.hand;
    const wall = h && walls[h.seq];
    if (!wall || st.rejected.length > rejected) continue;
    const label = { hand: h.seq, round: `${WIND[st.roundWind]} ${st.kyoku}`, honba: st.honba };
    const handOf = (s) => h.hands[s].map((i) => wall[i]);
    const player = (s) => ({ seat: s, name: match.players[s].name, model: match.players[s].label ?? match.players[s].model });

    const dealt = (ids) => ({ tiles: names(ids), tilesFromReady: shantenOfIds(ids, 0) });

    if (h.deck.length && lastDeal !== h.seq) {
      lastDeal = h.seq;
      entries.push({
        ms, ...label, action: 'deal', dealer: match.players[h.dealer].name, scores: [...st.scores], riichiSticks: st.riichiSticks,
        dora: [kindToString(doraFromIndicator(kindOf(wall[DORA_START])))],
        hands: match.players.map((p, s) => ({ ...player(s), ...dealt(h.hands[s].filter((i) => i < DEAL_END).map((i) => wall[i])) })),
      });
    }

    // the agent's note for this move: same seat and kind, played just before the event
    const kind = ev.t === 'call' ? 'call' : ['discard', 'tsumo', 'ankan', 'kakan', 'kyuushu'].includes(ev.t) ? 'turn' : null;
    let note = null;
    if (kind) {
      const at = unused.findIndex((n) => n.seat === ev.seat && n.hand === h.seq && n.kind === kind && n.playedAt <= ms + 50);
      if (at >= 0) [note] = unused.splice(at, 1);
    }
    const said = (n) => (n ? { thinkMs: n.thinkMs, why: n.why, say: n.say || undefined, botFallback: n.botFallback } : { automatic: true });
    /** the seat's hand after the move */
    const shape = (s) => {
      const ids = handOf(s);
      const melds = h.melds[s].map((m) => ({ type: m.type, tiles: names(m.tiles) }));
      const out = { handAfter: names(ids), openSets: melds.length ? melds : undefined };
      if (ids.length % 3 !== 1) return out;
      const w = waits(idsToCounts(ids), h.melds[s].length);
      out.tilesFromReady = shantenOfIds(ids, h.melds[s].length);
      if (w.length) {
        out.waits = w.map(kindToString);
        // a player whose own discards hold a winning tile cannot win by ron
        if (h.discards[s].some((d) => w.includes(kindOf(d.tile)))) out.furiten = true;
        // only the commentator can know this: matching tiles that are really still in the live wall
        out.winningTilesInWall = Array.from({ length: Math.max(0, liveEnd(h) - h.liveNext) }, (_, i) => wall[h.liveNext + i]).filter((t) => w.includes(kindOf(t))).length;
      }
      return out;
    };
    const push = (e) => entries.push({ ms, ...label, ...e, tilesLeft: liveRemaining(h), scores: [...st.scores] });

    if (ev.t === 'discard') {
      const drew = before.drawn !== null ? tileToString(wall[before.drawn]) : undefined;
      push({ ...player(ev.seat), action: ev.riichi ? 'riichi' : 'discard', tile: tileToString(wall[ev.tile.i]), drew, ...shape(ev.seat), ...said(note) });
    } else if (ev.t === 'ankan' || ev.t === 'kakan') {
      push({ ...player(ev.seat), action: ev.t, ...shape(ev.seat), ...said(note) });
    } else if (ev.t === 'kyuushu') {
      push({ ...player(ev.seat), action: 'kyuushu', ...said(note) });
    } else if (ev.t === 'tsumo') {
      push({ ...player(ev.seat), action: 'tsumo', tile: tileToString(wall[before.drawn]), ...said(note) });
    } else if (ev.t === 'call' && ev.call === 'ron') {
      push({ ...player(ev.seat), action: 'ron', tile: tileToString(h.window?.tile ?? wall[h.ending.wins[0].hand.at(-1)]), ...said(note) });
    } else if (ev.t === 'call' && ev.call === 'pass') {
      // only when the player really had a claim to refuse
      if (note) push({ ...player(ev.seat), action: 'pass', refused: note.options - 1, ...said(note) });
    } else if (ev.t === 'call') {
      claims[ev.seat] = note;
    } else if (ev.t === 'meld') {
      const m = h.melds[ev.seat].at(-1);
      push({ ...player(ev.seat), action: ev.type, tile: tileToString(m.calledTile), from: match.players[m.from].name, ...shape(ev.seat), ...said(claims[ev.seat]) });
      delete claims[ev.seat];
    }

    if (h.result && resulted !== h.seq) {
      resulted = h.seq;
      const r = h.result;
      push({
        action: 'result', result: r.type, draw: r.draw,
        wins: r.wins.map((w) => ({
          ...player(w.seat), from: w.from === null ? 'tsumo' : match.players[w.from].name, winTile: tileToString(w.winTile),
          yaku: w.score.yaku.map((y) => y.name), dora: w.score.dora, redFives: w.score.aka, uraDora: w.score.ura, han: w.score.han, fu: w.score.fu, limit: w.score.limit || undefined, points: w.points,
        })),
        tenpai: r.tenpai.map((s) => match.players[s].name), scoreChanges: r.deltas, scores: r.scoresAfter,
        finalHands: r.hands.map((t, s) => ({ ...player(s), tiles: names(t) })),
      });
    }
    if (st.phase === 'ended' && !finished) {
      finished = true;
      entries.push({ ms, ...label, action: 'final', standings: st.final.map((f) => ({ rank: f.rank, ...player(f.seat), score: f.score, points: f.points })) });
    }
  }
  if (!entries.length) throw new Error('no finished hand in this match');

  // --- cut plan: keep a moment around everything visible, drop the waiting ---
  const keep = [];
  for (const e of entries) {
    if (e.action === 'pass' && !e.say) continue;
    const hold = HOLD[e.action === 'ron' || e.action === 'tsumo' ? 'win' : e.action] ?? HOLD.default;
    const [a, b] = [e.ms - LEAD, e.ms + (e.say ? Math.max(hold, 2600) : hold)];
    const last = keep.at(-1);
    if (last && a <= last[1]) last[1] = Math.max(last[1], b);
    else keep.push([a, b]);
  }
  // whole frames only, so that rounding does not add up over many cuts
  const frame = 1000 / FPS;
  for (const k of keep) k[1] = k[0] + Math.ceil((k[1] - k[0]) / frame) * frame;
  const toVideo = (ms) => {
    let t = 0;
    for (const [a, b] of keep) {
      if (ms < a) return t;
      if (ms <= b) return t + ms - a;
      t += b - a;
    }
    return t;
  };
  const start = entries[0].ms;
  const timeline = {
    video: 'match.mp4',
    videoLengthMs: Math.round(keep.reduce((n, [a, b]) => n + b - a, 0)),
    playedForMs: entries.at(-1).ms - start,
    notation: '1m-9m characters, 1p-9p circles, 1s-9s bamboo, 1z-4z East South West North, 5z White, 6z Green, 7z Red; 0m/0p/0s red five',
    leadMs: LEAD,
    layout: { topLeft: match.players[0].name, topRight: match.players[1].name, bottomLeft: match.players[2].name, bottomRight: match.players[3].name },
    players: match.players.map(({ seat, name, avatar, model, label }) => ({ seat, name, avatar, model, label })),
    unmatchedNotes: unused.length,
    entries: entries.map(({ ms, ...e }) => ({ videoMs: Math.round(toVideo(ms)), playedMs: ms - start, ...e })),
  };
  writeFileSync(path.join(dir, 'timeline.json'), JSON.stringify(timeline, null, 1));

  // --- video ---
  const scale = Number(process.env.MATCH_VIDEO_SCALE ?? match.videoScale ?? 0.75);
  const [w, h2] = [match.video.width * scale, match.video.height * scale];
  const inputs = match.players.flatMap((p) => ['-i', path.join(dir, p.videoFile)]);
  // whose view this is, in the free space above the table
  const badge = (p) => (p.label ? `,drawtext=text='${p.name} · ${p.label}':x=${Math.round(212 * scale)}:y=${Math.round(12 * scale)}:fontsize=${Math.round(23 * scale)}:fontcolor=white:box=1:boxcolor=0x2a2430@0.92:boxborderw=${Math.round(8 * scale)}` : '');
  const views = match.players.map((p, i) => {
    // half a millisecond off, so that a cut never falls exactly on a frame
    const at = (ms) => ((ms - p.videoStart - 0.5) / 1000).toFixed(4);
    const between = keep.map(([a, b]) => `gte(t,${at(a)})*lt(t,${at(b)})`).join('+');
    return `[${i}:v]fps=${FPS},select='${between}',setpts=N/${FPS}/TB,scale=${w}:${h2}${badge(p)}[v${i}]`;
  });
  const graph = `${views.join(';')};[v0][v1][v2][v3]xstack=inputs=4:layout=0_0|w0_0|0_h0|w0_h0:shortest=1[out]`;
  // in a file: a full game has hundreds of cuts, too long for one argument
  const graphFile = path.join(dir, 'cuts.ffgraph');
  writeFileSync(graphFile, graph);
  await run('ffmpeg', ['-y', '-v', 'error', ...inputs, '-filter_complex_script', graphFile, '-map', '[out]', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path.join(dir, 'match.mp4')], { maxBuffer: 1 << 26 });
  rmSync(graphFile);
  console.log(`timeline: ${entries.length} entries, video ${(timeline.videoLengthMs / 1000).toFixed(0)}s from ${(timeline.playedForMs / 1000).toFixed(0)}s of play, unmatched notes: ${unused.length}`);
  return timeline;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { createServer } = await import('vite');
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
  const vite = await createServer({ root, logLevel: 'warn', server: { middlewareMode: true, watch: null, hmr: false } });
  await buildTimeline(path.resolve(process.argv[2]), vite);
  await vite.close();
}
