#!/usr/bin/env node
/**
 * A player's only command. Plays a move (optional), then waits for that seat's next decision.
 *   node tools/agent-match/seat.mjs <key>
 *   node tools/agent-match/seat.mjs <key> <choice> --why "private reasoning" --say "table talk"
 */
import { parseArgs } from 'node:util';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { why: { type: 'string', default: '' }, say: { type: 'string', default: '' } },
});
const [key, choice] = positionals;
if (!key) {
  console.error('usage: seat.mjs <key> [choice] [--why text] [--say text]');
  process.exit(2);
}
try {
  const res = await fetch(`http://127.0.0.1:${process.env.MATCH_PORT ?? 7420}/play`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ key, choice: choice === undefined ? null : Number(choice), ...values }),
  });
  console.log(await res.text());
  process.exit(res.ok ? 0 : 1);
} catch (e) {
  console.error(`The match is not running (${e.cause?.code ?? e.message}).`);
  process.exit(1);
}
