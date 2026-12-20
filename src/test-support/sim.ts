import { BotDecider, BotLevel } from '../bots/bot';
import { DEFAULT_RULES, RuleConfig } from '../engine/rules';
import { Seat, SeatInfo } from '../game/types';
import { LocalHub } from '../net/local';
import { GameClient, ClientOptions } from '../session/client';
import { Decider } from '../session/decider';

export interface SimOptions {
  rules?: Partial<RuleConfig>;
  /** one peer per seat (true) or one peer controlling all seats (false) */
  multiPeer?: boolean;
  levels?: BotLevel[];
  seed?: number;
  deciders?: (seat: Seat) => Decider | undefined;
  shuffleOverride?: ClientOptions['shuffleOverride'];
  onError?: (e: unknown) => void;
  /** seat kind; 'human' seats do not auto-ready after a hand (keeps the result on screen) */
  seatKind?: 'bot' | 'human';
}

export interface Sim {
  hub: LocalHub;
  clients: GameClient[];
  host: GameClient;
  start(): Promise<void>;
  close(): void;
}

export function createSim(opts: SimOptions = {}): Sim {
  const hub = new LocalHub();
  const multi = opts.multiPeer ?? true;
  const peers = multi ? ['p0', 'p1', 'p2', 'p3'] : ['p0'];
  const rules: RuleConfig = { ...DEFAULT_RULES, sraBits: 32, ...opts.rules };
  const clients = peers.map(
    (peer) =>
      new GameClient({
        bus: hub.connect(peer),
        host: 'p0',
        stallMs: 0,
        deciderFor: (seat) =>
          opts.deciders?.(seat) ?? new BotDecider(opts.levels?.[seat] ?? 'normal', (opts.seed ?? 1) * 31 + seat),
        shuffleOverride: opts.shuffleOverride,
        onError: opts.onError ?? ((e) => {
          throw e;
        }),
      }),
  );
  clients.forEach((c) => c.start());
  const host = clients[0];
  const seats: SeatInfo[] = [0, 1, 2, 3].map((s) => ({
    controller: multi ? `p${s}` : 'p0',
    name: `Bot ${s + 1}`,
    avatar: 'sakura',
    kind: opts.seatKind ?? 'bot',
    botLevel: opts.levels?.[s] ?? 'normal',
  }));
  return {
    hub,
    clients,
    host,
    async start() {
      for (const p of peers) await clients[peers.indexOf(p)].publish({ t: 'join', peer: p, name: p, avatar: 'sakura' });
      await host.publish({ t: 'start', peer: 'p0', seats, rules });
    },
    close() {
      clients.forEach((c) => c.close());
      hub.close();
    },
  };
}

export function waitFor(cond: () => boolean, timeoutMs = 60_000, intervalMs = 5): Promise<void> {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const check = () => {
      if (cond()) return resolve();
      if (Date.now() - start > timeoutMs) return reject(new Error('waitFor timeout'));
      setTimeout(check, intervalMs);
    };
    check();
  });
}
