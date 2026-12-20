import { describe, expect, it } from 'vitest';
import { BestEffortStorageRaftLog, KeyValueStorage } from './raftlog';

class QuotaStorage implements KeyValueStorage {
  m = new Map<string, string>();
  constructor(private max = Infinity) {}
  getItem(k: string) {
    return this.m.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    const size = [...this.m.entries()].reduce((a, [kk, vv]) => a + (kk === k ? 0 : kk.length + vv.length), 0) + k.length + v.length;
    if (size > this.max) throw new Error('QuotaExceededError');
    this.m.set(k, v);
  }
  removeItem(k: string) {
    this.m.delete(k);
  }
}

describe('BestEffortStorageRaftLog', () => {
  it('persists entries and state and reloads them', () => {
    const s = new QuotaStorage();
    const a = new BestEffortStorageRaftLog<string>('x', s);
    a.saveState({ currentTerm: 3, votedFor: 'p' });
    a.append([{ term: 1, command: 'a' }, { term: 2, command: 'b' }]);
    a.append([{ term: 3, command: 'c' }]);
    a.truncateFrom(3);
    a.append([{ term: 3, command: 'd' }]);
    const b = new BestEffortStorageRaftLog<string>('x', s);
    expect(b.loadState()).toEqual({ currentTerm: 3, votedFor: 'p' });
    expect(b.getEntries(1, 3).map((e) => e.command)).toEqual(['a', 'b', 'd']);
    expect([b.lastIndex(), b.lastTerm(), b.getTerm(0), b.getTerm(2)]).toEqual([3, 3, 0, 2]);
    expect(b.persistent).toBe(true);
  });

  it('keeps working in memory when the quota is exceeded, and never restores a partial log', () => {
    const s = new QuotaStorage(400);
    const a = new BestEffortStorageRaftLog<string>('y', s);
    for (let i = 0; i < 20; i++) a.append([{ term: 1, command: 'z'.repeat(50) }]);
    expect(a.length()).toBe(20);
    expect(a.persistent).toBe(false);
    const b = new BestEffortStorageRaftLog<string>('y', s);
    expect(b.length()).toBe(0);
    expect(b.persistent).toBe(false);
  });

  it('works without storage', () => {
    const a = new BestEffortStorageRaftLog<number>('z', null);
    a.append([{ term: 1, command: 1 }]);
    expect(a.getEntry(1)?.command).toBe(1);
    expect(a.persistent).toBe(false);
  });
});
