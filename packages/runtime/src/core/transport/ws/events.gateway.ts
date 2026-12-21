import {
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';

import { randomUUID } from 'crypto';

import { Server } from 'ws';

import { IWebSocket } from './ws.interface.js';

import { logger } from '../../logger/logger.js';

/** Logs Nest gateway lifecycle events separately from WebSocket RPC routing. */
@WebSocketGateway()
export default class EventsGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server!: Server & {
    clients: Set<IWebSocket>;
  };

  /** Replaces the socket ID with a UUID and logs the connection time without attaching metadata. */
  handleConnection(client: IWebSocket) {
    client.id = randomUUID();

    logger.info(
      {
        clientId: client.id,
        transport: 'websocket',
        connectedAt: Date.now(),
      },
      'Client connected'
    );
  }

  /** Logs the socket's current ID without clearing it or closing the socket. */
  handleDisconnect(
    @ConnectedSocket()
    client: IWebSocket
  ) {
    logger.info(
      {
        clientId: client.id,
      },
      'Client disconnected'
    );
  }

  /** Reports gateway initialization without registering message handlers. */
  afterInit() {
    logger.info('WebSocketGateway initialized');
  }
}
