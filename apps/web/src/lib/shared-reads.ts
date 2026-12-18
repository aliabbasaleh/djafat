/**
 * FEAT-039 (F-77): one page asked the server for the cart twice (the header's counter and the page
 * itself) and for the addresses twice (the « Livrer à » chip and the page). On slow 3G the page's
 * content waited for its own, second request. A shared read gives every caller of the same moment
 * the same request, and its answer for a few seconds after; any change forgets it, so the next read
 * asks the server again — never an out-of-date cart.
 */

export interface SharedRead<T> {
  /** The answer of the read in flight or just done (same scope), else a new request. */
  read(): Promise<T>;
  /** After a change: the next `read()` asks the server again. */
  forget(): void;
}

interface Entry<T> {
  readonly scope: string;
  readonly promise: Promise<T>;
  settledAt: number | null;
}

/**
 * `keepMs`: how long a finished answer is reused. `scope`: a read made for another session (another
 * access token, signed out) never reuses the previous one. A failed read is never kept.
 */
export function sharedRead<T>(
  load: () => Promise<T>,
  keepMs: number,
  scope: () => string,
  now: () => number = () => Date.now(),
): SharedRead<T> {
  let entry: Entry<T> | null = null;
  return {
    read() {
      const current = scope();
      if (
        entry &&
        entry.scope === current &&
        (entry.settledAt === null || now() - entry.settledAt < keepMs)
      ) {
        return entry.promise;
      }
      const promise = load();
      const mine: Entry<T> = { scope: current, promise, settledAt: null };
      entry = mine;
      promise.then(
        () => {
          if (entry === mine) mine.settledAt = now();
        },
        () => {
          if (entry === mine) entry = null;
        },
      );
      return promise;
    },
    forget() {
      entry = null;
    },
  };
}

/** Any method of an SDK namespace (`never[]`: every parameter list fits). */
type Method = (...args: never[]) => Promise<unknown>;

/**
 * An SDK namespace whose read `shared` (if any) goes through its shared read, whose `untouched`
 * methods (reads that change nothing) are left as they are, and whose every other method (a change,
 * including one added later) forgets the shared reads in `forgets` once it has answered, failed or
 * not.
 */
export function withSharedRead<N extends Record<string, Method>>(
  namespace: N,
  options: {
    readonly shared?: { readonly name: keyof N; readonly read: SharedRead<unknown> };
    readonly untouched: ReadonlyArray<keyof N>;
    readonly forgets: ReadonlyArray<SharedRead<unknown>>;
  },
): N {
  const { shared, untouched, forgets } = options;
  const out: Record<string, Method> = {};
  for (const [name, method] of Object.entries(namespace)) {
    if (shared && name === shared.name) out[name] = () => shared.read.read();
    else if (untouched.includes(name)) out[name] = method;
    else
      out[name] = async (...args: never[]) => {
        try {
          return await method(...args);
        } finally {
          for (const r of forgets) r.forget();
        }
      };
  }
  return out as N;
}
