import { WebSocket } from 'ws';

import { ConnectionMetadata } from './connection-metadata.interface.js';

/** Runtime contract declared on a socket, separate from the transport's message handler. */
export interface RuntimeInstance {
  /** Accepts a payload without exposing a reply or completion promise to the caller. */
  receiveAndSend(payload: unknown): void;
}

/**
 * Extends a WebSocket with connection state. The transport and gateway each
 * assign an ID on connection, but neither attaches `runtime` or `metadata`.
 * Verify those fields before relying on them on an incoming socket.
 */
export interface IWebSocket extends WebSocket {
  /** The transport uses this key to route replies and remove the socket on close. */
  id: string;

  /** The transport forwards decoded messages to its `onMessage` handler instead. */
  runtime: RuntimeInstance;

  metadata: ConnectionMetadata;
}
