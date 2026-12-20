/**
 * Transport wrapper that splits large messages into chunks.
 *
 * PeerJS's JSON data channels reject messages over ~16 KB, while Raft batches every missing log entry
 * into one AppendEntries message (deck/audit events alone are several KB). Without chunking a
 * lagging follower would never catch up. Data channels are reliable and ordered, so chunks of one
 * message arrive in order and can be reassembled per sender.
 */
import type { Transport, TransportEventName, TransportEvents } from 'dandelion-mesh';

interface Chunk {
  __ck: number;
  i: number;
  n: number;
  s: string;
}

function isChunk(x: unknown): x is Chunk {
  return typeof x === 'object' && x !== null && '__ck' in x && 's' in x;
}

export const CHUNK_CHARS = 4000;

export class ChunkingTransport implements Transport {
  private nextId = 1;
  private readonly partial = new Map<string, { n: number; parts: string[] }>();
  private readonly wrapped = new Map<(...args: never[]) => void, (...args: never[]) => void>();

  constructor(
    private readonly inner: Transport,
    private readonly chunkChars = CHUNK_CHARS,
  ) {}

  get localPeerId() {
    return this.inner.localPeerId;
  }

  get connectedPeers() {
    return this.inner.connectedPeers;
  }

  connect(remotePeerId: string): void {
    this.inner.connect(remotePeerId);
  }

  /** Split a message into wire messages (exported for tests). */
  encode(data: unknown): unknown[] {
    const json = JSON.stringify(data);
    if (json.length <= this.chunkChars) return [data];
    const id = this.nextId++;
    const n = Math.ceil(json.length / this.chunkChars);
    return Array.from({ length: n }, (_, i) => ({ __ck: id, i, n, s: json.slice(i * this.chunkChars, (i + 1) * this.chunkChars) }));
  }

  /** Feed one wire message; returns the full message when complete (exported for tests). */
  decode(from: string, data: unknown): { done: true; value: unknown } | { done: false } {
    if (!isChunk(data)) return { done: true, value: data };
    const key = `${from}:${data.__ck}`;
    let p = this.partial.get(key);
    if (!p) this.partial.set(key, (p = { n: data.n, parts: [] }));
    p.parts[data.i] = data.s;
    if (p.parts.filter((x) => x !== undefined).length < p.n) return { done: false };
    this.partial.delete(key);
    return { done: true, value: JSON.parse(p.parts.join('')) };
  }

  async send(remotePeerId: string, data: unknown): Promise<void> {
    for (const part of this.encode(data)) await this.inner.send(remotePeerId, part);
  }

  async broadcast(data: unknown): Promise<void> {
    await Promise.all([...this.inner.connectedPeers].map((p) => this.send(p, data)));
  }

  on<E extends TransportEventName>(event: E, listener: TransportEvents[E]): void {
    if (event !== 'message') {
      this.inner.on(event, listener);
      return;
    }
    const fn = ((from: string, data: unknown) => {
      const r = this.decode(from, data);
      if (r.done) (listener as TransportEvents['message'])(from, r.value);
    }) as TransportEvents[E];
    this.wrapped.set(listener as never, fn as never);
    this.inner.on(event, fn);
  }

  off<E extends TransportEventName>(event: E, listener: TransportEvents[E]): void {
    const fn = (this.wrapped.get(listener as never) ?? listener) as TransportEvents[E];
    this.wrapped.delete(listener as never);
    this.inner.off(event, fn);
  }

  close(): void {
    this.partial.clear();
    this.inner.close();
  }
}
