import { randomUUID } from 'crypto';

import { RawData, WebSocketServer } from 'ws';

import { Transport } from '../transport.interface.js';

import { IWebSocket } from './ws.interface.js';
import { logger } from '../../logger/logger.js';
import { TransportCapabilities } from '../transport-capabilities.interface.js';

/** Routes JSON messages and replies by a UUID assigned to each connection. */
export class WebSocketTransport implements Transport {

  readonly capabilities: TransportCapabilities = {
    duplex: true,
    supportsEvents: true,
    persistent: true,
};

  private clients = new Map<string, IWebSocket>();

  private messageHandler?: (
    clientId: string,
    payload: unknown
  ) => Promise<void>;

  /** Subscribes to new connections on the supplied server immediately. */
  constructor(private server: WebSocketServer) {
    this.server.on('connection', this.handleConnection.bind(this));
  }

  /** Does nothing; the constructor already installed the connection listener. */
  async start(): Promise<void> {}

  /**
   * Requests closure of the supplied server without closing individual clients.
   * The promise does not wait for the server's `close` event.
   */
  async stop(): Promise<void> {
    this.server.close();
  }

  /**
   * Replaces the handler used by both existing and future connections.
   * The transport awaits the handler but does not send its return value.
   */
  onMessage(
    handler: (clientId: string, payload: unknown) => Promise<void>
  ): void {
    this.messageHandler = handler;
  }

  /**
   * Sends a JSON-encoded payload to the mapped client. An unknown or removed
   * client ID resolves without a send. Serialization or synchronous socket
   * errors reject the promise; resolution does not confirm receipt.
   */
  async send(clientId: string, payload: unknown): Promise<void> {
    const client = this.clients.get(clientId);

    if (!client) {
      return;
    }

    client.send(JSON.stringify(payload));
  }

  /**
   * Tracks the socket until it closes. Messages arriving before registration
   * are dropped. Each message runs independently, so handlers may overlap.
   * Parsing and handler failures are logged without generating an error reply.
   */
  private handleConnection(client: IWebSocket) {
    client.id = randomUUID();

    this.clients.set(client.id, client);

    client.on(
      'message',

      async (raw: RawData) => {
        if (!this.messageHandler) {
          return;
        }

        try {
          const payload = JSON.parse(raw.toString());

          await this.messageHandler(client.id, payload);
        } catch (err) {
          logger.error({
            type: 'transport.error',
            transport: 'websocket',
            clientId: client.id,
            error: err,
          });
        }
      }
    );

    client.on('close', () => {
      this.clients.delete(client.id);
    });
  }
}
