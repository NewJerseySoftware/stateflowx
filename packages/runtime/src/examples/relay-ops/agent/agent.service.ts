import { Injectable } from '@nestjs/common';
import { ProviderManager } from '../../../core/provider/provider.manager.js';

/** Delegates RelayOps prompts to the provider manager supplied by the host. */
@Injectable()
export class AgentService {
  constructor(private readonly providers: ProviderManager) {}

  /**
   * Forwards the prompt unchanged with `gemini` as the first choice.
   * A missing registration rejects before fallback. If execution fails,
   * the manager can retry and return another provider's result.
   */
  async prompt(prompt: string): Promise<string> {
    return this.providers.execute('gemini', {
      prompt,
    });
  }
}
