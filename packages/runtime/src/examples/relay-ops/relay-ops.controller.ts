import { Body, Controller, Post } from '@nestjs/common';
import { AgentService } from './agent/agent.service.js';

/** Declares the RelayOps HTTP example. The default runtime module does not register it. */
@Controller('relay-ops')
export class RelayOpsController {
  constructor(private readonly agentService: AgentService) {}

  /**
   * Handles `POST /relay-ops/prompt` when mounted. Passes `body.prompt` to
   * the service without checking its type and wraps the result in `response`.
   * Reading a null or undefined body or awaiting a failed service call
   * rejects the handler's promise.
   */
  @Post('prompt')
  async prompt(@Body() body: { prompt: string }) {
    const response = await this.agentService.prompt(body.prompt);

    return {
      response,
    };
  }
}
