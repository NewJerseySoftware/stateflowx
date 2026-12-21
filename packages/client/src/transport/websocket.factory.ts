import { TransportConfig } from './transport-config.interface.js';

/** Supply the endpoint passed unchanged to the WebSocket constructor on connection. */
export interface WebSocketTransportOptions {
  url: string;
}

/** Selects a socket client. Changing the URL does not redirect an open connection. */
export interface WebSocketTransportConfig extends TransportConfig {
  type: 'websocket';
  url: string;
}

/**
 * Copies the options into a new configuration without validating the URL or
 * opening a socket. Omit any extra `type` property: it overrides `websocket`.
 */
export function websocket(
  options: WebSocketTransportOptions
): WebSocketTransportConfig {
  return {
    type: 'websocket',
    ...options,
  };
}
