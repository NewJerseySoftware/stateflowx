import {
  AgentProvider,
  ProviderExecutionRequest
} from '../provider-execution-request.interface.js';

/**
 * Local provider that makes no model calls. When registered alongside other
 * providers it participates in automatic selection and fallback like any other entry.
 */
export class MockProvider implements AgentProvider {

  /** Returns a labeled mock response containing the full prompt, including any embedded data. */
  async execute(
    request: ProviderExecutionRequest
  ): Promise<string> {

    return `Mock response for prompt: "${request.prompt}"`;
  }

  /** Resolves without checking credentials or connectivity, ending the manager's precheck search. */
  async precheck(): Promise<void> {
    // mock provider is always happy
    return;
  }
}
