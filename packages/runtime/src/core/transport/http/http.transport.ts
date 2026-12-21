import { TransportCapabilities } from '../transport-capabilities.interface.js';
import { Transport }
  from '../transport.interface.js';

/** Bridges HTTP requests to a single runtime handler without retaining client connections. */
export class HttpTransport implements Transport {

  readonly capabilities: TransportCapabilities = {
    duplex: false,
    supportsEvents: false,
    persistent: false,
  };

  private messageHandler?: (
    clientId: string,
    payload: unknown
  ) => Promise<unknown>;

  /** Replaces the handler used by subsequent requests on this instance. */
  onMessage(
    handler: (clientId: string, payload: unknown) => Promise<unknown>
  ): void {
    this.messageHandler = handler;
  }

  /**
   * Passes the payload to the registered handler. Every request uses the same
   * `http-client` identifier, regardless of the caller.
   *
   * @returns The handler result unchanged. The promise rejects if no handler
   * is registered or if the handler fails.
   */
  async handleRequest(payload: unknown): Promise<unknown> {

    // if (!this.messageHandler) {
    //   return;
    // }
    if (!this.messageHandler) {
      throw new Error("HTTP transport has no message handler registered.");
    }

    return this.messageHandler('http-client', payload);

  }

  /** Does nothing; the controller uses the result of `handleRequest` instead. */
  async send(): Promise<void> { }

  /** Does not start a listener. The Nest application owns the HTTP server. */
  async start(): Promise<void> { }

  /** Leaves the server and registered handler unchanged. */
  async stop(): Promise<void> { }
}
