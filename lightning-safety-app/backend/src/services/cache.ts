interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

/** Tiny in-memory TTL cache. For a multi-instance deployment, swap this for
 * Redis - the interface is intentionally small so that is a drop-in change. */
export class TtlCache<T> {
  private store = new Map<string, CacheEntry<T>>();

  constructor(private readonly ttlSeconds: number) {}

  get(key: string): T | undefined {
    const entry = this.store.get(key);
    if (!entry) return undefined;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return undefined;
    }
    return entry.value;
  }

  set(key: string, value: T) {
    this.store.set(key, { value, expiresAt: Date.now() + this.ttlSeconds * 1000 });
  }

  clear() {
    this.store.clear();
  }
}
