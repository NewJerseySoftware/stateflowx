/** Selects a fresh, independent memory store on each factory call. */
export interface InMemoryStoreConfig {
    type: 'memory';
}

/**
 * Pool and table settings for one MySQL store. `StoreFactory.create` awaits
 * table initialization; direct `MySqlStore` callers must await `initialize()`.
 */
export interface MySqlStoreConfig {
    type: 'mysql';

    host: string;

    /** Defaults to 3306 when omitted. */
    port?: number;

    database: string;

    user: string;

    password: string;

    /**
     * Use one or more ASCII letters, digits or underscores. The store defaults
     * to `stateflow_store`; the host supplies `stateflowx_store` by default.
     */
    table?: string;

    /** The store passes 10 to the pool when this setting is omitted. */
    connectionLimit?: number;
}

/**
 * Built-in factory options, not a store instance. Pass the resulting store
 * to `createRuntime`, or pass `false` directly to disable runtime storage.
 * `StoreFactory.create(false)` resolves to `undefined`, which selects the
 * runtime's memory default.
 */
export type StoreConfig =
    | InMemoryStoreConfig
    | MySqlStoreConfig;