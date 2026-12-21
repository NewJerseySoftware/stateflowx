/**
 * Describes a WebSocket connection using JSON-RPC. The socket interface
 * requires this record, but neither built-in connection handler attaches it.
 */
export interface ConnectionMetadata {

  transport: 'websocket';
  
  protocol: 'json-rpc';

  /** The gateway logs `Date.now()` under this name without storing it here. */
  connectedAt: number;
}
