/**
 * Raft log kept in memory and mirrored to sessionStorage on a best-effort basis.
 *
 * dandelion-mesh's storage logs throw when the storage quota is exceeded, which would crash the Raft
 * node in a long game. This log never throws: if a write fails it stops persisting and marks the
 * stored copy as unusable (a refresh then rejoins with an empty log and catches up from the leader).
 */
import type { LogEntry, RaftLog, RaftPersistentState } from 'dandelion-mesh';

export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export class BestEffortStorageRaftLog<T = unknown> implements RaftLog<T> {
  private entries: LogEntry<T>[] = [];
  private state: RaftPersistentState = { currentTerm: 0, votedFor: null };
  private persisting = true;

  constructor(
    private readonly prefix: string,
    private readonly storage: KeyValueStorage | null = globalThis.sessionStorage ?? null,
  ) {
    if (!storage) {
      this.persisting = false;
      return;
    }
    try {
      if (storage.getItem(`${prefix}:broken`)) {
        this.persisting = false;
        return;
      }
      const st = storage.getItem(`${prefix}:state`);
      if (st) this.state = JSON.parse(st);
      const len = Number(storage.getItem(`${prefix}:len`) ?? 0);
      for (let i = 1; i <= len; i++) {
        const raw = storage.getItem(`${prefix}:e:${i}`);
        if (!raw) throw new Error('missing entry');
        this.entries.push(JSON.parse(raw));
      }
    } catch {
      this.entries = [];
      this.state = { currentTerm: 0, votedFor: null };
      this.disable();
    }
  }

  /** Whether the log is still being mirrored to storage */
  get persistent(): boolean {
    return this.persisting;
  }

  private write(fn: (s: KeyValueStorage) => void) {
    if (!this.persisting || !this.storage) return;
    try {
      fn(this.storage);
    } catch {
      this.disable();
    }
  }

  private disable() {
    this.persisting = false;
    try {
      // forget the stored length first (always possible), so a partial log is never restored
      this.storage?.removeItem(`${this.prefix}:len`);
      this.storage?.setItem(`${this.prefix}:broken`, '1');
    } catch {
      // nothing more we can do
    }
  }

  loadState(): RaftPersistentState {
    return { ...this.state };
  }

  saveState(state: RaftPersistentState): void {
    this.state = { ...state };
    this.write((s) => s.setItem(`${this.prefix}:state`, JSON.stringify(state)));
  }

  length(): number {
    return this.entries.length;
  }

  getEntry(index: number): LogEntry<T> | undefined {
    return this.entries[index - 1];
  }

  getTerm(index: number): number {
    if (index === 0) return 0;
    return this.entries[index - 1]?.term ?? 0;
  }

  append(entries: LogEntry<T>[]): void {
    const start = this.entries.length;
    this.entries.push(...entries);
    this.write((s) => {
      entries.forEach((e, k) => s.setItem(`${this.prefix}:e:${start + k + 1}`, JSON.stringify(e)));
      s.setItem(`${this.prefix}:len`, String(this.entries.length));
    });
  }

  truncateFrom(index: number): void {
    const old = this.entries.length;
    this.entries.length = Math.max(0, index - 1);
    this.write((s) => {
      for (let i = index; i <= old; i++) s.removeItem(`${this.prefix}:e:${i}`);
      s.setItem(`${this.prefix}:len`, String(this.entries.length));
    });
  }

  getEntries(startIndex: number, endIndex: number): LogEntry<T>[] {
    return this.entries.slice(startIndex - 1, endIndex);
  }

  lastIndex(): number {
    return this.entries.length;
  }

  lastTerm(): number {
    return this.getTerm(this.entries.length);
  }
}
