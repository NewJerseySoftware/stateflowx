import { Store } from "./store-interface.js";


/**
 * Keeps entries in a map owned by this instance. Operations access the map
 * before returning their promises; no serialization or copying takes place.
 */
export class InMemoryStore implements Store {
  readonly type = 'memory' as const;

  private readonly store =
    new Map<string, unknown>();

  /** Returns the stored reference, or `undefined` for both missing and explicitly undefined values. */
  async get<T = unknown>(
    key: string
  ): Promise<T | undefined> {
    return this.store.get(key) as
      | T
      | undefined;
  }

  /** Replaces the entry. Mutations to a supplied object remain visible to readers. */
  async set<T = unknown>(
    key: string,
    value: T
  ): Promise<void> {
    this.store.set(key, value);
  }

  /** Reports `true` even when the key maps to `undefined`. */
  async has(
    key: string
  ): Promise<boolean> {
    return this.store.has(key);
  }

  /** Removes this map's entry, doing nothing if the key is absent. */
  async delete(
    key: string
  ): Promise<void> {
    this.store.delete(key);
  }

  /** Empties this instance's map without modifying objects held by callers. */
  async clear(): Promise<void> {
    this.store.clear();
  }


  /**
   * Pushes onto an existing array in place, so earlier readers see the append.
   * A missing or undefined value starts a new array; any other non-array
   * value is retained before the new element. A failed push rejects the call.
   */
  async insert<T = unknown>(
    key: string,
    value: T
  ): Promise<void> {
    const existing = this.store.get(key);

    if (existing === undefined) {
      this.store.set(key, [value]);
      return;
    }

    if (Array.isArray(existing)) {
      existing.push(value);
      return;
    }

    this.store.set(
      key,
      [existing, value]
    );
  }
}
