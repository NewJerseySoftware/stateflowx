import { GoogleADKAgent } from '../../agent/google-adk-agent.js';

import {
  AgentProvider,
  ProviderExecutionRequest,
} from '../provider-execution-request.interface.js';

/** Adapts a privately owned Google ADK agent to the provider interface. */
export class GoogleAdkProvider implements AgentProvider {

  private readonly agent: GoogleADKAgent;

  /** Creates one `stateflowx-agent` per provider, independent of the runtime agent registry. */
  constructor() {
    this.agent =
      new GoogleADKAgent(
        'stateflowx-agent'
      );
  }

  /**
   * Forwards the same request to the agent and propagates its result or rejection.
   * The string assertion does not convert or validate the returned value.
   */
  async execute(
    request: ProviderExecutionRequest
  ): Promise<string> {

    return this.agent.execute(
      request
    ) as Promise<string>;
  }

  /** Resolves without creating a runner, checking a key or contacting the model. */
  async precheck(): Promise<void> {
    return;
  }
}
