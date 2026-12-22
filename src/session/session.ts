/**
 * GameSession: what the UI talks to. Builds the bus (local or WebRTC mesh), the GameClient and the
 * deciders for locally controlled seats, and manages lobby automation for the host.
 */
import { AiDecider } from '../ai/agent';
import { builtinModel } from '../ai/builtinModel';
import { AnthropicProvider, LanguageModelProvider, LlmProvider, OpenAIProvider } from '../ai/providers';
import { BotDecider, BotLevel } from '../bots/bot';
import { GameEvent, MatchState, SEATS, Seat, SeatInfo } from '../game/types';
import type { GameBus } from '../net/bus';
import { LocalHub } from '../net/local';
import { MeshBus, MeshStatus, normalizeRoom } from '../net/mesh';
import { CHARACTERS, LineKey, characterById } from '../ui/avatars/characters';
import { Lang, character, resolveLang } from '../i18n';
import { GameClient, SessionSecretStore } from './client';
import { Decider } from './decider';
import { HumanDecider } from './human';
import { Settings } from './settings';
import type { TileId } from '../engine/tiles';
import { ScriptDecider } from '../test-support/rig';

export interface Bubble {
  id: number;
  seat: Seat;
  text: string;
  at: number;
  /** set for character call lines (the UI voices these) */
  line?: LineKey;
  avatar?: string;
}

export interface TestHooks {
  /** rigged decks by hand sequence number (tile id at each deck position) */
  rig?: Record<number, TileId[]>;
  /** 'tsumogiri': bots always discard the drawn tile and never call (deterministic scenarios) */
  bots?: 'tsumogiri';
}

let bubbleId = 0;

export class GameSession {
  readonly client: GameClient;
  readonly bus: GameBus;
  readonly mode: 'local' | 'online';
  readonly room: string | null;
  readonly isHost: boolean;
  readonly humans = new Map<Seat, HumanDecider>();
  bubbles: Bubble[] = [];
  meshStatus: MeshStatus | null = null;
  errors: string[] = [];
  private listeners = new Set<() => void>();
  private aiProviders = new Map<string, LlmProvider>();
  private seatedOnce = false;
  private seatsInFlight: { json: string; at: number } | null = null;
  private closed = false;
  /** peers the host removed from the lobby: not seated again until they reconnect */
  private removed = new Set<string>();
  private readonly test?: TestHooks;

  private constructor(
    private settings: Settings,
    opts: { mode: 'local' | 'online'; room: string | null; isHost: boolean; bus: GameBus; test?: TestHooks },
  ) {
    this.mode = opts.mode;
    this.room = opts.room;
    this.isHost = opts.isHost;
    this.bus = opts.bus;
    this.test = opts.test;
    const rig = opts.test?.rig;
    this.client = new GameClient({
      bus: this.bus,
      host: this.mode === 'local' ? this.bus.localPeer : `ronin-${opts.room}-host`,
      room: opts.room ?? 'local',
      secretStore: opts.mode === 'online' ? new SessionSecretStore() : undefined,
      autoReadyMs: settings.botDelayMs,
      stallMs: this.mode === 'online' ? 6000 : 0,
      deciderFor: (seat, info) => this.makeDecider(seat, info),
      onApplied: (ev, _sender, st) => this.onApplied(ev, st),
      onError: (e) => this.reportError(e),
      shuffleOverride: rig
        ? (seat, deck, seq) => {
            const wall = rig[seq];
            if (!wall) return null;
            return seat === 0 ? wall.map((id) => deck[id]) : deck.slice();
          }
        : undefined,
    });
    this.client.subscribe(() => {
      this.hostAutomation();
      this.notify();
    });
  }

  static local(settings: Settings, test?: TestHooks): GameSession {
    const hub = new LocalHub();
    const s = new GameSession(settings, { mode: 'local', room: null, isHost: true, bus: hub.connect('local'), test });
    s.client.start();
    void s.client.publish({ t: 'join', peer: 'local', name: s.myName(), avatar: settings.avatar });
    const used = new Set([settings.avatar]);
    const bots = CHARACTERS.filter((c) => !used.has(c.id));
    const seats: SeatInfo[] = [
      s.humanSeat('local'),
      ...[0, 1, 2].map((i) => s.botSeat(bots[i].id, 'normal')),
    ];
    void s.client.publish({ t: 'seats', peer: 'local', seats });
    void s.client.publish({ t: 'rules', peer: 'local', rules: settings.rules });
    return s;
  }

  static online(settings: Settings, room: string, isHost: boolean, test?: TestHooks): GameSession {
    const code = normalizeRoom(room);
    const bus = new MeshBus({ room: code, isHost, network: settings.network, persist: true });
    const s = new GameSession(settings, { mode: 'online', room: code, isHost, bus, test });
    bus.onStatus((st) => {
      const wasReady = s.meshStatus?.ready;
      s.meshStatus = st;
      if (st.ready && !wasReady) {
        void s.client.publish({ t: 'join', peer: bus.localPeer, name: s.myName(), avatar: settings.avatar }).catch((e) => s.reportError(e));
        if (isHost) void s.client.publish({ t: 'rules', peer: bus.localPeer, rules: settings.rules }).catch((e) => s.reportError(e));
      }
      s.notify();
    });
    s.client.start();
    return s;
  }

  get state(): MatchState {
    return this.client.state;
  }

  get peer(): string {
    return this.client.peer;
  }

  /** Seats controlled by a human at this device */
  mySeats(): Seat[] {
    return SEATS.filter((s) => this.state.seats[s]?.controller === this.peer && this.state.seats[s]?.kind === 'human');
  }

  /** The seat shown at the bottom of the table */
  viewSeat(): Seat {
    return this.mySeats()[0] ?? 0;
  }

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  close(): void {
    this.closed = true;
    this.client.close();
  }

  updateSettings(s: Settings) {
    this.settings = s;
  }

  /** UI language of this device (bot names, speech lines) */
  get lang(): Lang {
    return resolveLang(this.settings.language);
  }

  // --- lobby (host) ----------------------------------------------------------

  publish(ev: GameEvent): Promise<void> {
    return this.client.publish(ev).catch((e) => this.reportError(e));
  }

  setSeats(seats: (SeatInfo | null)[]): Promise<void> {
    return this.publish({ t: 'seats', peer: this.peer, seats });
  }

  setSeat(i: number, info: SeatInfo | null) {
    const seats = this.state.lobbySeats.slice();
    seats[i] = info;
    return this.setSeats(seats);
  }

  /** Host: put a bot in every empty seat. */
  fillWithBots(level: BotLevel = 'normal') {
    const seats = this.state.lobbySeats.slice();
    const used = new Set(seats.filter(Boolean).map((s) => s!.avatar));
    for (let i = 0; i < seats.length; i++) {
      if (seats[i]) continue;
      const avatar = (CHARACTERS.find((c) => !used.has(c.id)) ?? CHARACTERS[0]).id;
      used.add(avatar);
      seats[i] = this.botSeat(avatar, level);
    }
    return this.setSeats(seats);
  }

  /** Host: set the strength of all bots at once. */
  setBotLevel(level: BotLevel) {
    return this.setSeats(this.state.lobbySeats.map((s) => (s?.kind === 'bot' ? { ...s, botLevel: level } : s)));
  }

  /** Host: take a player's seat away and keep it open for somebody else. */
  removePlayer(i: number) {
    const s = this.state.lobbySeats[i];
    if (s?.kind === 'human' && s.controller !== this.peer) this.removed.add(s.controller);
    return this.setSeat(i, null);
  }

  setRules(rules: Settings['rules']) {
    return this.publish({ t: 'rules', peer: this.peer, rules });
  }

  canStart(): boolean {
    return this.isHost && this.state.phase === 'lobby' && this.state.lobbySeats.every(Boolean);
  }

  start(): Promise<void> {
    if (!this.canStart()) return Promise.resolve();
    // still inside the click on "Start", which the browser requires for the download
    if (this.usesBuiltinModel()) void builtinModel.download();
    return this.publish({ t: 'start', peer: this.peer, seats: this.state.lobbySeats as SeatInfo[], rules: this.state.rules });
  }

  /** Whether this device runs an AI seat on the browser's built-in model */
  usesBuiltinModel(): boolean {
    const seats = this.state.phase === 'lobby' ? this.state.lobbySeats : this.state.seats;
    return seats.some((s) => s?.kind === 'ai' && s.controller === this.peer && s.ai?.provider === 'languageModel');
  }

  /** Host: hand a seat over to a bot (e.g. the player disconnected). */
  replaceWithBot(seat: Seat) {
    const cur = this.state.seats[seat];
    return this.publish({
      t: 'replace',
      peer: this.peer,
      seat,
      info: { controller: this.peer, name: `${cur?.name ?? 'Bot'} (bot)`, avatar: cur?.avatar ?? 'sakura', kind: 'bot', botLevel: 'normal' },
    });
  }

  ready(seat: Seat) {
    this.client.ready(seat);
  }

  unusedAvatar(): string {
    const used = new Set(this.state.lobbySeats.filter(Boolean).map((s) => s!.avatar));
    return (CHARACTERS.find((c) => !used.has(c.id)) ?? CHARACTERS[0]).id;
  }

  botSeat(avatar: string, level: BotLevel): SeatInfo {
    return { controller: this.peer, name: character(this.lang, avatar).name, avatar, kind: 'bot', botLevel: level };
  }

  aiSeat(avatar: string, provider: 'languageModel' | 'openai' | 'anthropic', model?: string): SeatInfo {
    return { controller: this.peer, name: `${character(this.lang, avatar).name} (AI)`, avatar, kind: 'ai', ai: { provider, model } };
  }

  humanSeat(peer: string): SeatInfo {
    const p = this.state.peers[peer];
    return { controller: peer, name: p?.name ?? this.myName(), avatar: p?.avatar ?? this.settings.avatar, kind: 'human' };
  }

  private myName(): string {
    return this.settings.name || character(this.lang, this.settings.avatar).name;
  }

  /** Host: seat newly joined peers into open seats; free seats of peers who left. */
  private hostAutomation() {
    if (!this.isHost || this.mode !== 'online' || this.state.phase !== 'lobby' || this.closed) return;
    const st = this.state;
    if (!st.peers[this.peer]) return; // wait for own join
    // one seat assignment at a time: wait until the last one is applied (or times out)
    const current = JSON.stringify(st.lobbySeats);
    if (this.seatsInFlight) {
      if (current === this.seatsInFlight.json || Date.now() - this.seatsInFlight.at > 8000) this.seatsInFlight = null;
      else return;
    }
    const seats = st.lobbySeats.slice();
    let changed = false;
    if (!this.seatedOnce && !seats.some((s) => s?.controller === this.peer)) {
      const free = seats[0] === null ? 0 : seats.findIndex((s) => s === null);
      if (free >= 0) seats[free] = this.humanSeat(this.peer);
      changed = true;
    }
    this.seatedOnce = true;
    for (const [peer, info] of Object.entries(st.peers)) {
      if (peer === this.peer) continue;
      const seatIdx = seats.findIndex((s) => s?.kind === 'human' && s.controller === peer);
      if (!info.present) {
        this.removed.delete(peer);
        if (seatIdx >= 0) {
          seats[seatIdx] = null;
          changed = true;
        }
        continue;
      }
      if (this.removed.has(peer)) continue;
      if (seatIdx < 0) {
        const free = seats.findIndex((s) => s === null);
        if (free >= 0) {
          seats[free] = { controller: peer, name: info.name, avatar: info.avatar, kind: 'human' };
          changed = true;
        }
      } else if (seats[seatIdx]!.name !== info.name || seats[seatIdx]!.avatar !== info.avatar) {
        seats[seatIdx] = { ...seats[seatIdx]!, name: info.name, avatar: info.avatar };
        changed = true;
      }
    }
    if (changed) {
      this.seatsInFlight = { json: JSON.stringify(seats), at: Date.now() };
      void this.setSeats(seats);
    }
  }

  // --- deciders --------------------------------------------------------------

  private makeDecider(seat: Seat, info: SeatInfo): Decider {
    if (info.kind === 'human') {
      const h = new HumanDecider(() => ({
        turn: this.state.rules.turnSeconds,
        call: this.state.rules.callSeconds,
        autoRiichiDiscard: this.settings.autoRiichiDiscard,
      }));
      h.subscribe(() => this.notify());
      this.humans.set(seat, h);
      return h;
    }
    if (info.kind === 'ai') {
      const provider = this.providerFor(seat, info);
      const c = characterById(info.avatar);
      const persona = `${c.name}, ${c.personality}`;
      return new AiDecider(provider, persona, {
        error: (s, e) => this.reportError(`AI seat ${Number(s) + 1}: ${e instanceof Error ? e.message : String(e)}`),
      });
    }
    if (this.test?.bots === 'tsumogiri') return new ScriptDecider();
    return new BotDecider((info.botLevel ?? 'normal') as BotLevel, undefined, this.settings.botDelayMs);
  }

  private providerFor(seat: Seat, info: SeatInfo): LlmProvider {
    const key = `${seat}:${info.ai?.provider}:${info.ai?.model}`;
    let p = this.aiProviders.get(key);
    if (p) return p;
    const ai = this.settings.ai;
    switch (info.ai?.provider) {
      case 'openai':
        p = new OpenAIProvider(ai.openaiKey, info.ai.model || ai.openaiModel, ai.openaiBaseUrl);
        break;
      case 'anthropic':
        p = new AnthropicProvider(ai.anthropicKey, info.ai.model || ai.anthropicModel, ai.anthropicBaseUrl);
        break;
      default:
        p = new LanguageModelProvider();
    }
    this.aiProviders.set(key, p);
    return p;
  }

  // --- UI effects --------------------------------------------------------------

  private onApplied(ev: GameEvent, st: MatchState) {
    const line = (seat: Seat, k: LineKey) => {
      const avatar = st.seats[seat]?.avatar;
      // In Japanese, show exactly what the voice clip says.
      const text = this.lang === 'ja' ? characterById(avatar).voice[k] : character(this.lang, avatar).lines[k];
      this.addBubble(seat, text, { line: k, avatar });
    };
    switch (ev.t) {
      case 'discard':
        if (ev.riichi) line(ev.seat, 'riichi');
        break;
      case 'tsumo':
        line(ev.seat, 'tsumo');
        break;
      case 'ankan':
      case 'kakan':
        line(ev.seat, 'kan');
        break;
      case 'call':
        if (ev.call === 'ron') line(ev.seat, 'ron');
        else if (ev.call === 'pon') line(ev.seat, 'pon');
        else if (ev.call === 'chi') line(ev.seat, 'chi');
        else if (ev.call === 'kan') line(ev.seat, 'kan');
        break;
    }
  }

  addBubble(seat: Seat, text: string, voice?: { line: LineKey; avatar?: string }) {
    const b: Bubble = { id: ++bubbleId, seat, text, at: Date.now(), ...voice };
    this.bubbles = [...this.bubbles.filter((x) => x.seat !== seat), b];
    this.notify();
    setTimeout(() => {
      this.bubbles = this.bubbles.filter((x) => x.id !== b.id);
      this.notify();
    }, 2600);
  }

  private reportError(e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    this.errors = [...this.errors.slice(-4), msg];
    console.warn('[ronin]', e);
    this.notify();
  }

  private notify() {
    for (const fn of this.listeners) fn();
  }
}
