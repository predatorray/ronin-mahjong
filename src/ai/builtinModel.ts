/**
 * Chrome's built-in model (Prompt API, `LanguageModel` global). The model is a large one-time download
 * that the browser only starts from a user gesture, so its progress is tracked here, once per page,
 * for the lobby, the settings and the table to show.
 */

export interface LanguageModelSession {
  prompt(input: string, opts?: { responseConstraint?: unknown; signal?: AbortSignal }): Promise<string>;
  clone?(opts?: { signal?: AbortSignal }): Promise<LanguageModelSession>;
  destroy?(): void;
}

interface LanguageModelStatic {
  availability(opts?: unknown): Promise<'unavailable' | 'downloadable' | 'downloading' | 'available' | string>;
  create(opts?: {
    initialPrompts?: { role: 'system' | 'user' | 'assistant'; content: string }[];
    expectedInputs?: { type: string; languages?: string[] }[];
    expectedOutputs?: { type: string; languages?: string[] }[];
    monitor?: (m: EventTarget) => void;
    signal?: AbortSignal;
  }): Promise<LanguageModelSession>;
}

/** Availability is only meaningful for the same options that sessions are created with. */
export const LANGUAGE_MODEL_IO = {
  expectedInputs: [{ type: 'text', languages: ['en'] }],
  expectedOutputs: [{ type: 'text', languages: ['en'] }],
};

export function getLanguageModel(): LanguageModelStatic | null {
  const g = globalThis as unknown as { LanguageModel?: LanguageModelStatic };
  return g.LanguageModel ?? null;
}

export type BuiltinModelStatus =
  | 'checking'
  /** the browser has no Prompt API */
  | 'unsupported'
  /** the device cannot run the model */
  | 'unavailable'
  | 'downloadable'
  /** started elsewhere (another tab, or before a reload): no progress until this page joins in */
  | 'downloadingElsewhere'
  | 'downloading'
  /** downloaded; the browser is unpacking and loading it */
  | 'preparing'
  | 'available'
  | 'failed';

export interface BuiltinModelState {
  status: BuiltinModelStatus;
  /** whole percent while downloading; null until the browser reports any */
  percent: number | null;
}

export class BuiltinModel {
  private current: BuiltinModelState = { status: 'checking', percent: null };
  private readonly listeners = new Set<() => void>();
  private downloading: Promise<void> | null = null;

  /** Current state; the same object until something changes. */
  readonly getState = (): BuiltinModelState => this.current;

  readonly subscribe = (fn: () => void): (() => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };

  /** Ask the browser again (does nothing while this page is downloading). */
  async refresh(): Promise<BuiltinModelStatus> {
    if (this.downloading) return this.current.status;
    const status = await this.availability();
    // a failed download is "downloadable" again: keep saying that it failed
    const keepFailure = this.current.status === 'failed' && status === 'downloadable';
    if (!this.downloading && !keepFailure) this.set(status);
    return this.current.status;
  }

  /** Whether the model still has to be downloaded before it can play. */
  async needsDownload(): Promise<boolean> {
    if (this.current.status === 'available') return false;
    const status = await this.refresh();
    return status !== 'available' && status !== 'unsupported' && status !== 'unavailable';
  }

  /** Start the download, or join one in progress. Call it from a click: browsers require a user gesture. */
  download(): Promise<void> {
    this.downloading ??= this.run().finally(() => {
      this.downloading = null;
    });
    return this.downloading;
  }

  private async run(): Promise<void> {
    const lm = getLanguageModel();
    const status = await this.availability();
    if (!lm || status === 'available' || status === 'unsupported' || status === 'unavailable') return this.set(status);
    this.set('downloading');
    try {
      const session = await lm.create({
        ...LANGUAGE_MODEL_IO,
        monitor: (m) =>
          m.addEventListener('downloadprogress', (e) => {
            const { loaded, total } = e as ProgressEvent;
            const done = total > 0 ? loaded / total : loaded;
            if (done >= 1) this.set('preparing');
            else this.set('downloading', Math.floor(done * 100));
          }),
      });
      session.destroy?.();
      this.set('available');
    } catch (e) {
      console.warn('[ronin] built-in model download', e);
      this.set('failed');
    }
  }

  private async availability(): Promise<BuiltinModelStatus> {
    const lm = getLanguageModel();
    if (!lm) return 'unsupported';
    try {
      const a = await lm.availability(LANGUAGE_MODEL_IO);
      if (a === 'downloading') return 'downloadingElsewhere';
      return a === 'available' || a === 'downloadable' ? a : 'unavailable';
    } catch {
      return 'unavailable';
    }
  }

  private set(status: BuiltinModelStatus, percent: number | null = null) {
    if (status === this.current.status && percent === this.current.percent) return;
    this.current = { status, percent };
    for (const fn of this.listeners) fn();
  }
}

/** The model is shared by every tab and seat, so one instance per page. */
export const builtinModel = new BuiltinModel();
