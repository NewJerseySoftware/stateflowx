/** Connection settings consumed by the JSON-RPC client, not a live connection. */
export interface TransportConfig {
  /** `createClient` selects `http` or `websocket` once and throws synchronously for other names. */
  type: string;
  /** Read on each HTTP request or when opening a new WebSocket, not when selecting the client. */
  url: string;
}
