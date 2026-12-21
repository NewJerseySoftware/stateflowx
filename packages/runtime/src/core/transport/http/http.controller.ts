import { Body, Controller, Post } from '@nestjs/common';

import { HttpTransport } from './http.transport.js';

/** Routes POST requests at `/rpc` to the HTTP transport supplied by Nest. */
@Controller('rpc')
export class HttpRpcController {

  constructor(private readonly transport: HttpTransport) {}

  /**
   * Forwards the parsed body unchanged. Nest handles the returned value or
   * rejection; the controller does not write a separate response.
   */
  @Post()
  async handleRpc(@Body() body: unknown) {
    return this.transport.handleRequest(body);
  }
  
}
