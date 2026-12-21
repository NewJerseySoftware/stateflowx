import { Module } from '@nestjs/common';

import { HttpTransport } from './core/transport/http/http.transport.js';

import { HttpRpcController } from './core/transport/http/http.controller.js';

/**
 * Provides the HTTP transport injected into the RPC controller and retrieved
 * by `bootstrapHttpRuntime`. The bootstrap function registers the runtime
 * handler, not the module. This module registers no WebSocket gateway.
 */
@Module({
  providers: [HttpTransport],

  controllers: [HttpRpcController],
})
export class HttpRuntimeModule {}
