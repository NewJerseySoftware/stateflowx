import { WebSocketServer } from 'ws';

import { EventDispatcher } from '../event-dispatcher.interface.js';

import { RuntimeEvent } from '../../runtime-event.js';

/** Broadcasts runtime events to the clients tracked by the supplied server. */
export class WebSocketEventDispatcher implements EventDispatcher {
  constructor(private server: WebSocketServer) {}

  /**
   * Serializes the event once as the payload of a `runtime.event` envelope
   * and calls `send` for each client without checking its connection state.
   *
   * @returns A promise that resolves after the send calls return, not after
   * delivery. Serialization errors or synchronous send errors reject the
   * promise and prevent any remaining sends for this event.
   */
  async dispatch(event: RuntimeEvent): Promise<void> {
    const payload = JSON.stringify({
      type: 'runtime.event',

      payload: event,
    });

    this.server.clients.forEach((client) => {
      client.send(payload);
    });
  }
}
