#!/usr/bin/env node
/**
 * Turns timeline.json into a script a commentator can work from:
 *  - commentary-script.json: beats with start, end, a word budget, the events and why they matter
 *  - commentary-script.md: the same for reading
 *   node tools/agent-match/script.mjs match-output/<name>
 * An optional story.json in the folder ({ overview, hands: { "1": "..." } }) is added as the storyline.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const WORDS_PER_SECOND = 2.4;
/** routine moves are grouped into beats of about this length */
const BEAT_MS = 9000;
const HONOR = ['East', 'South', 'West', 'North', 'White', 'Green', 'Red'];
const SUIT = { m: 'characters', p: 'circles', s: 'bamboo' };

const name = (t) => (t[1] === 'z' ? HONOR[t[0] - 1] : t[0] === '0' ? `red 5${t[1]}` : t);
const list = (ts) => ts.map(name).join(' ');
const plain = (t) => (t[0] === '0' ? `5${t[1]}` : t);
const clock = (ms) => {
  // round first, so that 59.96 s becomes the next minute and not 60.0
  const tenths = Math.round(ms / 100);
  return `${String(Math.floor(tenths / 600)).padStart(2, '0')}:${((tenths % 600) / 10).toFixed(1).padStart(4, '0')}`;
};
const away = (n) => (n < 0 ? 'complete' : n === 0 ? 'ready (tenpai)' : `${n} away from ready`);
const signed = (n) => (n > 0 ? `+${n}` : `${n}`);

/** One factual sentence per event, how much it matters (1 routine, 5 must be covered), and the reasons it stands out. */
function describe(e, now, notes) {
  const who = e.name;
  switch (e.action) {
    case 'deal':
      return [4, `${e.round}, honba ${e.honba}. ${e.dealer} deals. Dora: ${list(e.dora)}. Riichi sticks on the table: ${e.riichiSticks}.`];
    case 'riichi':
      return [5, `${who} declares RIICHI, discarding ${name(e.tile)}, waiting on ${list(e.waits ?? [])} (${e.winningTilesInWall} left in the wall).`];
    case 'discard': {
      let level = 1;
      if (now.improved) level = 2;
      if (now.fellBack || now.newlyReady || notes.length) level = 3;
      if (now.newlyReady) level = 4;
      const drew = e.drew ? (e.drew === e.tile ? 'draws and discards' : `draws ${name(e.drew)}, discards`) : 'discards';
      const state = now.newlyReady ? `Now ready, waiting on ${list(e.waits ?? [])} (${e.winningTilesInWall ?? 0} left in the wall)${e.furiten ? ', furiten' : ''}` : e.tilesFromReady !== undefined ? away(e.tilesFromReady) : '';
      return [level, `${who} ${drew} ${name(e.tile)}.${state ? ` ${state[0].toUpperCase()}${state.slice(1)}.` : ''}`];
    }
    case 'pass':
      return [now.refusedWin ? 5 : 2, `${who} could claim the last discard (${e.refused} option${e.refused > 1 ? 's' : ''}) and passes.`];
    case 'pon':
    case 'chi':
    case 'kan':
      return [4, `${who} calls ${e.action.toUpperCase()} on ${name(e.tile)} from ${e.from}.`];
    case 'ankan':
    case 'kakan':
      return [4, `${who} makes a ${e.action === 'ankan' ? 'closed' : 'added'} KAN: ${list(e.openSets.at(-1).tiles)}.`];
    case 'kyuushu':
      return [5, `${who} aborts the hand with nine different terminals and honors.`];
    case 'tsumo':
      return [5, `${who} wins by TSUMO, drawing ${name(e.tile)}.`];
    case 'ron':
      return [5, `${who} wins by RON on ${name(e.tile)}.`];
    case 'result': {
      const how = e.wins.length
        ? e.wins.map((w) => `${w.name} (${w.model}) wins ${w.points} points ${w.from === 'tsumo' ? 'by tsumo' : `off ${w.from}`} with ${[...w.yaku, ...(w.dora ? [`dora ${w.dora}`] : []), ...(w.redFives ? [`red fives ${w.redFives}`] : []), ...(w.uraDora ? [`ura dora ${w.uraDora}`] : [])].join(', ')}: ${w.han} han ${w.fu} fu${w.limit ? `, ${w.limit}` : ''}`).join('; ')
        : `Draw (${e.draw}). Ready: ${e.tenpai.join(', ') || 'nobody'}`;
      return [5, `${how}.`];
    }
    case 'final':
      return [5, `Game over. ${e.standings.map((f) => `${f.rank}. ${f.name} (${f.model}) ${f.score} points, ${signed(f.points)}`).join('; ')}.`];
    default:
      return [1, `${who}: ${e.action}`];
  }
}

export function writeScript(dir) {
  const tl = JSON.parse(readFileSync(path.join(dir, 'timeline.json'), 'utf8'));
  const storyFile = path.join(dir, 'story.json');
  const story = existsSync(storyFile) ? JSON.parse(readFileSync(storyFile, 'utf8')) : {};
  const P = tl.players.map((p) => ({ ...p, model: p.label ?? p.model }));
  const events = [];
  const hands = [];
  let seats = [];
  let riichi = [];

  for (const [i, e] of tl.entries.entries()) {
    if (e.action === 'deal') {
      seats = e.hands.map((h) => ({ away: h.tilesFromReady, hand: h.tiles, waits: [] }));
      riichi = [];
      hands.push({ hand: e.hand, round: e.round, honba: e.honba, dealer: e.dealer, dora: e.dora, scoresBefore: e.scores, startMs: e.videoMs, hands: e.hands });
    }
    const notes = [];
    const now = {};
    const mine = e.seat !== undefined ? seats[e.seat] : null;
    if (e.tilesFromReady !== undefined && mine) {
      now.newlyReady = e.tilesFromReady === 0 && mine.away !== 0;
      now.improved = e.tilesFromReady < mine.away;
      now.fellBack = e.tilesFromReady > mine.away;
      if (now.fellBack) notes.push(`steps back from ${away(mine.away)} to ${away(e.tilesFromReady)}`);
      mine.away = e.tilesFromReady;
    }
    if (e.handAfter && mine) {
      mine.hand = e.handAfter;
      if (e.waits || e.tilesFromReady !== undefined) mine.waits = e.waits ?? [];
    }
    if (mine && (e.action === 'discard' || e.action === 'riichi')) {
      for (const [x, other] of seats.entries()) {
        if (x === e.seat || !other.waits.length) continue;
        const threat = `${P[x].name}${riichi[x] ? ' (in riichi)' : ''}`;
        // whether it was ronned shows in the next events
        if (other.waits.includes(plain(e.tile))) notes.push(`this is a tile ${threat} is waiting on`);
        const held = [...new Set(e.handAfter.filter((t) => other.waits.includes(plain(t))))];
        if (held.length && riichi[x]) notes.push(`holds ${list(held)}, which ${threat} is waiting on`);
      }
      if (e.tilesLeft <= 4 && e.action === 'discard') notes.push(e.tilesLeft === 0 ? 'the last discard of the hand' : `only ${e.tilesLeft} tile${e.tilesLeft > 1 ? 's' : ''} left`);
    }
    if (e.action === 'riichi') riichi[e.seat] = true;
    if (e.action === 'pass') {
      const last = tl.entries.slice(0, i).findLast((x) => ['discard', 'riichi'].includes(x.action));
      if (last && mine?.waits.includes(plain(last.tile))) {
        now.refusedWin = true;
        notes.push(`${name(last.tile)} was a tile ${e.name} is waiting on`);
      }
    }
    if (e.botFallback) notes.push('played by the host because the agent did not answer');
    const [importance, text] = describe(e, now, notes);
    events.push({
      videoMs: e.videoMs, clock: clock(e.videoMs), hand: e.hand, importance, actor: e.name, model: e.model, action: e.action, text,
      notes: notes.length ? notes : undefined, reasoning: e.why || undefined, tableTalk: e.say, thinkSeconds: e.thinkMs ? Math.round(e.thinkMs / 1000) : undefined,
      handAfter: e.handAfter, openSets: e.openSets, waits: e.waits, winningTilesInWall: e.winningTilesInWall, tilesLeft: e.tilesLeft,
    });
    const h = hands.at(-1);
    if (e.action === 'result') Object.assign(h, { result: text, scoreChanges: e.scoreChanges, scoresAfter: e.scores, finalHands: e.finalHands });
    h.endMs = tl.entries[i + 1]?.videoMs ?? tl.videoLengthMs;
  }

  // a beat is one stretch of speech: routine moves together, big moments on their own
  const beats = [];
  for (const e of events) {
    const b = beats.at(-1);
    const lasted = b && e.videoMs - b.startMs;
    const big = e.importance >= 4;
    const same = b && b.hand === e.hand && (b.importance >= 4 ? lasted < (big ? 2500 : 3500) : !big && lasted < BEAT_MS);
    if (same) {
      b.events.push(e);
      b.importance = Math.max(b.importance, e.importance);
    } else {
      beats.push({ hand: e.hand, startMs: e.videoMs, importance: e.importance, events: [e] });
    }
  }
  beats.forEach((b, i) => {
    b.endMs = beats[i + 1]?.startMs ?? tl.videoLengthMs;
    b.maxWords = Math.floor(((b.endMs - b.startMs) / 1000) * WORDS_PER_SECOND);
  });
  for (const h of hands) h.beats = beats.filter((b) => b.hand === h.hand).map((b, i) => ({ id: `${h.hand}.${i + 1}`, start: clock(b.startMs), end: clock(b.endMs), startMs: b.startMs, endMs: b.endMs, maxWords: b.maxWords, importance: b.importance, events: b.events }));

  const final = tl.entries.find((e) => e.action === 'final');
  const guide = {
    task: 'Write voice commentary for the video. The video has no sound.',
    timing: `Times are positions in ${tl.video}. Each beat has a word budget for about ${WORDS_PER_SECOND} words a second; it is fine to run a big moment into the routine beat after it. What an event describes appears within half a second of its time.`,
    importance: '5 must be covered, 4 should be, 3 is worth a mention, 1 and 2 are routine and can be summed up or left out.',
    privacy: '`reasoning` is what the player was thinking; no opponent ever saw it. `tableTalk` was heard by everyone and appears as a speech bubble. `notes` and `winningTilesInWall` use hidden information that only the audience has.',
    accuracy: 'Reasoning is quoted as the model wrote it and may be mistaken. Trust `text`, `handAfter`, `waits` and `notes` for facts.',
    scores: 'Points won in `result` do not count riichi sticks, but `scoreChanges` do: a winner in riichi also gets back their own 1,000-point stick.',
    tiles: '1m-9m characters, 1p-9p circles, 1s-9s bamboo, plus East South West North White Green Red. In handAfter, openSets and waits: 1z-7z are those seven honors in that order, and 0m 0p 0s are red fives.',
    speech: `Say tiles in words: 7p is "seven of circles" (${Object.entries(SUIT).map(([k, v]) => `${k} = ${v}`).join(', ')}).`,
  };
  const script = { video: tl.video, videoLengthMs: tl.videoLengthMs, playedForMs: tl.playedForMs, guide, layout: tl.layout, players: P, overview: story.overview, final: final?.standings, hands: hands.map((h) => ({ ...h, story: story.hands?.[h.hand] })) };
  writeFileSync(path.join(dir, 'commentary-script.json'), JSON.stringify(script, null, 1));

  // --- the same for reading ---
  const corner = Object.fromEntries(Object.entries(tl.layout).map(([k, v]) => [v, k.replace(/([A-Z])/g, ' $1').toLowerCase()]));
  const out = [
    '# Commentary script', '',
    `Video: \`${tl.video}\`, ${clock(tl.videoLengthMs)} long, cut from ${Math.round(tl.playedForMs / 60000)} minutes of play. Machine-readable version: \`commentary-script.json\`.`, '',
    '## How to use this script', '', ...Object.values(guide).map((x) => `- ${x}`), '',
    '## Players', '', '| Seat at the start | Character | Model | View in the video |', '|---|---|---|---|',
    ...P.map((p) => `| ${HONOR[p.seat]} | ${p.name} | ${p.model} | ${corner[p.name]} |`), '',
  ];
  if (story.overview) out.push('## The story of the match', '', story.overview, '');
  out.push('## Hands at a glance', '', `| Hand | Video | Result | ${P.map((p) => p.name).join(' | ')} |`, `|---|---|---|${P.map(() => '---').join('|')}|`);
  for (const h of hands) out.push(`| ${h.hand}. ${h.round}${h.honba ? `, honba ${h.honba}` : ''} | ${clock(h.startMs)} | ${h.result ?? ''} | ${(h.scoresAfter ?? []).map((s, i) => `${s} (${signed(h.scoreChanges[i])})`).join(' | ')} |`);
  if (final) out.push('', `Final: ${final.standings.map((f) => `${f.rank}. ${f.name} (${f.model}) ${f.score} points, ${signed(f.points)}`).join('; ')}.`);
  for (const h of hands) {
    out.push('', `## Hand ${h.hand}: ${h.round}, honba ${h.honba} (${clock(h.startMs)} to ${clock(h.endMs)})`, '');
    if (story.hands?.[h.hand]) out.push(story.hands[h.hand], '');
    out.push(`Dealer: ${h.dealer}. Dora: ${list(h.dora)}. Scores: ${P.map((p, i) => `${p.name} ${h.scoresBefore[i]}`).join(', ')}.`, '', 'Starting hands:', '');
    for (const s of h.hands) out.push(`- ${s.name}: ${list(s.tiles)} (${away(s.tilesFromReady)})`);
    for (const b of h.beats) {
      out.push('', `### Beat ${b.id} | ${b.start} to ${b.end} | importance ${b.importance} | up to ${b.maxWords} words`, '');
      for (const e of b.events) {
        out.push(`- **${e.clock}** ${e.text}${e.notes ? ` _Note: ${e.notes.join('; ')}._` : ''}`);
        if (e.reasoning) out.push(`  - Thinking${e.thinkSeconds >= 45 ? ` (took ${e.thinkSeconds} s)` : ''}: ${e.reasoning}`);
        if (e.tableTalk) out.push(`  - Says aloud: "${e.tableTalk}"`);
        if (e.handAfter && e.importance >= 3) out.push(`  - Hand: ${list(e.handAfter)}${e.openSets ? ` | open: ${e.openSets.map((m) => `${m.type} ${list(m.tiles)}`).join(', ')}` : ''}`);
      }
    }
    if (h.finalHands) out.push('', 'Hands at the end:', '', ...h.finalHands.map((s) => `- ${s.name}: ${list(s.tiles)}`));
  }
  writeFileSync(path.join(dir, 'commentary-script.md'), `${out.join('\n')}\n`);
  console.log(`script: ${hands.length} hands, ${beats.length} beats, ${events.length} events`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) writeScript(path.resolve(process.argv[2]));
