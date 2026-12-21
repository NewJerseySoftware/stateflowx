/**
 * Selects the client protocol by name. Although `type` accepts any string,
 * `createClient` rejects names other than `json-rpc` before checking transport.
 */
export interface ClientProtocol {
  type: string;
}

/** Returns a fresh JSON-RPC configuration object without creating a client or connection. */
export function jsonRpc(): ClientProtocol {
  return {
    type: 'json-rpc',
  };
}
