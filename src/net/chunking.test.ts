import { describe, expect, it } from 'vitest';
import type { Transport, TransportEvents } from 'dandelion-mesh';
import { ChunkingTransport } from './chunking';

class FakeTransport implements Transport {
  localPeerId = 'a';
  connectedPeers = ['b'];
  sent: unknown[] = [];
  listeners = new Set<TransportEvents['message']>();
  connect() {}
  async send(_peer: string, data: unknown) {
    // the real JSON channel rejects messages over ~16 KB
    if (JSON.stringify(data).length > 16000) throw new Error('too big');
    this.sent.push(data);
  }
  async broadcast(data: unknown) {
    await this.send('b', data);
  }
  on(event: string, l: never) {
    if (event === 'message') this.listeners.add(l);
  }
  off(event: string, l: never) {
    if (event === 'message') this.listeners.delete(l);
  }
  close() {}
  deliver(from: string, data: unknown) {
    for (const l of this.listeners) l(from, data);
  }
}

describe('ChunkingTransport', () => {
  it('passes small messages through and reassembles big ones', async () => {
    const inner = new FakeTransport();
    const t = new ChunkingTransport(inner, 1000);
    const got: unknown[] = [];
    const listener = (_from: string, d: unknown) => got.push(d);
    t.on('message', listener);
    const big = { channel: 'raft', payload: { entries: Array.from({ length: 300 }, (_, i) => ({ i, deck: 'ab'.repeat(50) })) } };
    await t.send('b', { small: true });
    await t.send('b', big);
    expect(inner.sent.length).toBeGreaterThan(5);
    // interleave chunks from two senders to make sure reassembly is per sender
    const other = new ChunkingTransport(new FakeTransport(), 1000);
    const otherParts = other.encode({ from: 'c' });
    for (const m of inner.sent) {
      inner.deliver('b', m);
      for (const p of otherParts.splice(0, 1)) inner.deliver('c', p);
    }
    expect(got).toContainEqual({ small: true });
    expect(got).toContainEqual(big);
    expect(got).toContainEqual({ from: 'c' });
    t.off('message', listener);
    inner.deliver('b', { after: 'off' });
    expect(got).not.toContainEqual({ after: 'off' });
  });

  it('broadcasts in chunks too', async () => {
    const inner = new FakeTransport();
    const t = new ChunkingTransport(inner, 500);
    await t.broadcast({ x: 'y'.repeat(20_000) });
    expect(inner.sent.length).toBeGreaterThan(30);
  });
});
