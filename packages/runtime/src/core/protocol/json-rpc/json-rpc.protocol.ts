import { JSONRPCServer } from 'json-rpc-2.0';

import { Protocol } from '../protocol.interface.js';

/** Adapts a JSON-RPC server to the runtime's decoded message protocol. */
export class JsonRpcProtocol implements Protocol {
  /** Uses the supplied method registry or creates a separate server for this instance. */
  constructor(private server: JSONRPCServer = new JSONRPCServer()) {}

  /** Registers a handler for request parameters, replacing any method at this route. */
  addMethod(route: string, handler: Function): void {
    this.server.addMethod(route, handler as any);
  }

  /**
   * Delegates a decoded request or batch to the server without parsing JSON.
   *
   * @returns The server result unchanged, including error responses and `null`
   * for notifications with no reply. Server rejections propagate to the caller.
   */
  async receive(payload: unknown): Promise<unknown> {
    return this.server.receive(payload as any);
  }
}
