import { StoreConfig } from './store-config.interface.js';

import { Store } from './store-interface.js';

import { InMemoryStore } from './in-memory.store.js';

import { MySqlStore } from './mysql.store.js';

/** Constructs stores independently of the runtime's storage defaults. */
export class StoreFactory {
  /**
   * Creates a fresh memory store for omitted or memory configuration.
   * MySQL creation awaits table initialization before returning the store.
   * Until initialization succeeds, the factory owns the store. On failure it
   * awaits one close attempt and rejects with the original initialization error.
   * Unsupported types and initialization failures reject the promise.
   *
   * @returns `undefined` for `false`. Passing that result to `createRuntime`
   * selects its memory default; pass `false` directly to disable runtime storage.
   */
  static async create(
    config?: StoreConfig | false
  ): Promise<Store | undefined> {
    if (config === false) {
      return undefined;
    }

    if (!config || config.type === 'memory') {
      return new InMemoryStore();
    }

    if (config.type === 'mysql') {
      const store =
        new MySqlStore(config);

      try {
        await store.initialize();
      } catch (error) {
        try {
          await store.close();
        } catch {
          console.warn('MySQL store cleanup failed after initialization error');
        }
        throw error;
      }

      return store;
    }

    throw new Error(
      'Unsupported store configuration'
    );
  }
}
