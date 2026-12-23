import { createRequire } from 'node:module';

import type {
    Pool,
    ResultSetHeader,
    RowDataPacket,
} from 'mysql2/promise';

import { Store } from './store-interface.js';

import {
    MySqlStoreConfig,
} from './store-config.interface.js';

interface StoreRow extends RowDataPacket {
    store_value: unknown;
}

/** Stores JSON values in one MySQL table using a pool owned by this instance. */
export class MySqlStore implements Store {

    readonly type = 'mysql' as const;

    private readonly pool: Pool;

    private readonly table: string;

    /**
     * Creates a pool with defaults of port 3306 and ten connections. The table
     * defaults to `stateflow_store`. Direct callers must await `initialize`
     * for table setup; construction alone does not execute the schema statement.
     *
     * @throws If the table name is empty or contains characters other than
     * ASCII letters, digits and underscores. Validation precedes synchronous
     * driver loading; driver and pool creation errors propagate to the caller.
     */
    constructor(
        config: MySqlStoreConfig
    ) {
        this.table =
            config.table ?? 'stateflow_store';

        this.validateTableName(this.table);

        const { createPool }: typeof import('mysql2/promise') =
            createRequire(import.meta.url)('mysql2/promise');

        this.pool = createPool({
            host: config.host,
            port: config.port ?? 3306,
            database: config.database,
            user: config.user,
            password: config.password,
            waitForConnections: true,
            connectionLimit:
                config.connectionLimit ?? 10,
            queueLimit: 0,
        });
    }

    /** Creates the table if absent. Does not migrate or verify an existing schema. */
    async initialize(): Promise<void> {
        await this.pool.execute(`
      CREATE TABLE IF NOT EXISTS \`${this.table}\` (
        store_key VARCHAR(255) NOT NULL,
        store_value JSON NOT NULL,
        created_at TIMESTAMP NOT NULL
          DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL
          DEFAULT CURRENT_TIMESTAMP
          ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (store_key)
      )
    `);
    }

    /**
     * Returns `undefined` when no row matches. Every string returned by the
     * driver is parsed as JSON, even if the driver already decoded the column.
     * Invalid JSON rejects the read. Other values pass through unchanged.
     */
    async get<T = unknown>(
        key: string
    ): Promise<T | undefined> {
        const [rows] =
            await this.pool.execute<StoreRow[]>(
                `
          SELECT store_value
          FROM \`${this.table}\`
          WHERE store_key = ?
          LIMIT 1
        `,
                [key]
            );

        if (rows.length === 0) {
            return undefined;
        }

        const value = rows[0].store_value;

        if (typeof value === 'string') {
            return JSON.parse(value) as T;
        }

        return value as T;
    }

    /**
     * Serializes the value before inserting or replacing the row. The promise
     * rejects before issuing SQL if serialization throws or yields `undefined`.
     */
    async set<T = unknown>(
        key: string,
        value: T
    ): Promise<void> {
        const serializedValue =
            JSON.stringify(value);

        if (serializedValue === undefined) {
            throw new Error(
                `Cannot store undefined value for key "${key}"`
            );
        }

        await this.pool.execute<ResultSetHeader>(
            `
        INSERT INTO \`${this.table}\`
          (store_key, store_value)
        VALUES (?, ?)
        ON DUPLICATE KEY UPDATE
          store_value = VALUES(store_value)
      `,
            [
                key,
                serializedValue,
            ]
        );
    }

    /** Checks for a matching row without fetching or decoding its JSON value. */
    async has(
        key: string
    ): Promise<boolean> {
        const [rows] =
            await this.pool.execute<RowDataPacket[]>(
                `
          SELECT 1
          FROM \`${this.table}\`
          WHERE store_key = ?
          LIMIT 1
        `,
                [key]
            );

        return rows.length > 0;
    }

    /** Deletes the matching row without checking how many rows were affected. */
    async delete(
        key: string
    ): Promise<void> {
        await this.pool.execute(
            `
        DELETE FROM \`${this.table}\`
        WHERE store_key = ?
      `,
            [key]
        );
    }

    /** Deletes every row in the configured table, including rows written by other instances. */
    async clear(): Promise<void> {
        await this.pool.execute(
            `DELETE FROM \`${this.table}\``
        );
    }

    /** Waits for the pool to end without deleting the table or its contents. */
    async close(): Promise<void> {
        await this.pool.end();
    }

    private validateTableName(
        table: string
    ): void {
        if (!/^[a-zA-Z0-9_]+$/.test(table)) {
            throw new Error(
                `Invalid MySQL store table name: "${table}"`
            );
        }
    }


    /**
     * Reads the key, appends to an array or wraps a prior scalar or object,
     * then writes the entire array. A missing key starts with one element.
     * The read and write are separate statements, so overlapping calls can
     * replace each other's updates.
     */
    async insert<T = unknown>(
        key: string,
        value: T
    ): Promise<void> {
        const existing =
            await this.get<unknown>(key);

        if (existing === undefined) {
            await this.set(
                key,
                [value]
            );

            return;
        }

        if (Array.isArray(existing)) {
            existing.push(value);

            await this.set(
                key,
                existing
            );

            return;
        }

        await this.set(
            key,
            [
                existing,
                value,
            ]
        );
    }
}
