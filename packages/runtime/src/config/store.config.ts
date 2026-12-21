import {
  StoreFactory,
} from '../core/store/store.factory.js';

/**
 * Creates the host's MySQL store from `MYSQL_*` environment variables.
 * Missing settings default to localhost:3306, database `stateflowx`, user
 * `root` and table `stateflowx_store`. The port is converted with `Number`.
 *
 * The promise rejects before store creation for an absent or empty password.
 * Store construction and table initialization failures also propagate.
 */
export async function mysql() {

  const password =
    process.env.MYSQL_PASSWORD;

  if (!password) {
    throw new Error(
      'MYSQL_PASSWORD is required when STORE_TYPE=mysql'
    );
  }

  return StoreFactory.create({
    type: 'mysql',

    host:
      process.env.MYSQL_HOST ??
      'localhost',

    port: Number(
      process.env.MYSQL_PORT ??
      3306
    ),

    database:
      process.env.MYSQL_DATABASE ??
      'stateflowx',

    user:
      process.env.MYSQL_USER ??
      'root',

    password,

    table:
      process.env.MYSQL_TABLE ??
      'stateflowx_store',
  });
}

/** Creates a fresh in-memory store without reading MySQL settings. */
export async function memory() {
  return StoreFactory.create({
    type: 'memory',
  });
}