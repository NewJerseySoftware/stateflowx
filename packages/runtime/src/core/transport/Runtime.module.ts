import { Module } from "@nestjs/common";
import { HttpRpcController } from "./http/http.controller.js";
import { HttpTransport } from "./http/http.transport.js";
import EventsGateway from "./ws/events.gateway.js";

/**
 * Registers the RPC controller and Nest events gateway in the main host.
 * The controller uses the same HTTP transport this module exports. The host
 * constructs the WebSocket RPC transport separately on its own server.
 */
@Module({
  controllers: [
    HttpRpcController,
  ],

  providers: [
    HttpTransport,
    EventsGateway,
  ],

  exports: [
    HttpTransport,
  ],
})
export class RuntimeModule {}