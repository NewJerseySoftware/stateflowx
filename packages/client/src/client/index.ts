/**
 * Re-exports `createClient` and its `ClientApi` result type. Creating a client
 * selects a transport; WebSocket callers must still await `connect()`.
 */
export * from './create-client.js';
