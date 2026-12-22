#!/usr/bin/env node
/**
 * Seats the four players of a running match as headless Claude Code processes, one exact model each.
 * Use it instead of subagents when the match needs specific model versions.
 *   node tools/agent-match/players.mjs <config.json> <match folder>
 * Every player may run seat.mjs and nothing else, which Claude Code enforces.
 */
import { spawn } from 'node:child_process';
import { createWriteStream, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const [configFile, dir] = process.argv.slice(2);
const config = JSON.parse(readFileSync(configFile, 'utf8'));
const seats = JSON.parse(readFileSync(path.join(dir, 'seats.json'), 'utf8'));
const prompt = readFileSync(path.join(root, config.playerPrompt ?? '.claude/agents/mahjong-player.md'), 'utf8').replace(/^---\n[\s\S]*?\n---\n/, '');
const MAX_RUNS = 25;

/** what the character picker shows: only for the tone of table talk */
const characters = Object.fromEntries(
  [...readFileSync(path.join(root, 'src/ui/avatars/characters.ts'), 'utf8').matchAll(/id: '(\w+)',\s+name: '[^']+',\s+title: '([^']+)',\s+personality: '([^']+)'/g)].map((m) => [m[1], `${m[2]}: ${m[3]}`]),
);

/** Run one player until its process ends. Resolves with whether the game is over. */
function run(p, resume) {
  const message = resume
    ? `The game is not over. Continue with: node tools/agent-match/seat.mjs ${p.key}`
    : `Your seat key is ${p.key}. You are ${p.name} (${characters[p.avatar]}). Start now.`;
  const args = [
    '-p', message, ...(resume ? ['--resume', resume] : []),
    '--model', p.model, '--effort', config.effort ?? 'medium',
    '--system-prompt', prompt,
    '--tools', 'Bash', '--allowedTools', 'Bash(node tools/agent-match/seat.mjs:*)', '--permission-mode', 'dontAsk',
    // no personal or project settings, hooks or MCP servers: all four play under the same conditions
    '--setting-sources', '', '--strict-mcp-config',
    '--output-format', 'stream-json', '--verbose',
  ];
  return new Promise((resolve) => {
    const child = spawn('claude', args, {
      cwd: root,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, BASH_DEFAULT_TIMEOUT_MS: '590000', BASH_MAX_TIMEOUT_MS: '600000', CLAUDE_CODE_DISABLE_BACKGROUND_TASKS: '1', CLAUDE_CODE_DISABLE_AUTO_MEMORY: '1' },
    });
    const logFile = createWriteStream(path.join(dir, `player${p.seat}-${p.avatar}.jsonl`), { flags: 'a' });
    child.stderr.pipe(logFile, { end: false });
    createInterface({ input: child.stdout }).on('line', (line) => {
      logFile.write(`${line}\n`);
      let e;
      try {
        e = JSON.parse(line);
      } catch {
        return;
      }
      if (e.session_id) p.session = e.session_id;
      // the model that really answered, message by message
      if (e.type === 'assistant' && e.message?.id && !p.messages.has(e.message.id)) {
        p.messages.add(e.message.id);
        p.served[e.message.model] = (p.served[e.message.model] ?? 0) + 1;
      }
      if (e.type === 'user' && JSON.stringify(e.message).includes('GAME OVER\\n')) p.over = true;
      if (e.type === 'result') {
        p.costUsd += e.total_cost_usd ?? 0;
        p.review = e.result;
        p.denied += e.permission_denials?.length ?? 0;
      }
    });
    child.on('close', (code) => resolve(code));
  });
}

await Promise.all(
  seats.map(async (p) => {
    Object.assign(p, { messages: new Set(), served: {}, costUsd: 0, denied: 0, over: false, runs: 0 });
    while (!p.over && p.runs < MAX_RUNS) {
      p.runs++;
      const code = await run(p, p.session);
      console.log(new Date().toISOString().slice(11, 19), `${p.name}: process ended (${code}), game over: ${p.over}`);
      if (!p.over) await new Promise((r) => setTimeout(r, 15_000));
    }
  }),
);
writeFileSync(
  path.join(dir, 'players.json'),
  JSON.stringify(seats.map(({ seat, name, model, served, runs, denied, costUsd, review }) => ({ seat, name, model, effort: config.effort ?? 'medium', served, runs, denied, costUsd, review })), null, 1),
);
console.log('all players done');
