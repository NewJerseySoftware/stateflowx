import { TransportConfig } from './transport-config.interface.js';

/** Supply the complete RPC endpoint. The factory does not append a route or validate the URL. */
export interface HttpTransportOptions {
  url: string;
}

/** Selects a connectionless client that POSTs each JSON-RPC request to the configured URL. */
export interface HttpTransportConfig extends TransportConfig {
  type: 'http';

  url: string;
}

/**
 * Returns a shallow copy of the options without making a request. Omit any
 * extra `type` property: options are spread last and can replace `http`.
 */
export function http(options: HttpTransportOptions): HttpTransportConfig {
  return {
    type: 'http',
    ...options,
  };
}
