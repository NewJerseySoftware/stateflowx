import { logger } from '../logger/logger.js';

import { RegisteredAgentProvider } from './agent-provider-registration.interface.js';
import { retry } from './policies/retry.policy.js';

import { ProviderExecutionRequest } from './provider-execution-request.interface.js';

import { ProviderConfig } from './provider.config.interface.js';

/** Selects a registered provider and tries alternatives sequentially on failure. */
export class ProviderManager {

  private providers = new Map<string, RegisteredAgentProvider>();

  /** Records the constructor flag without gating registration, execution or precheck. */
  readonly enabled: boolean;

  /**
   * Registers each configured name and implementation with three total attempts,
   * a 1,000 ms retry delay and a stored timeout of 30,000. Constructor entries
   * do not carry over priority; direct registration and `setPriority` can set it.
   */
  constructor(
    providers: ProviderConfig[] = [],
    enabled = true
  ) {
    this.enabled = enabled;

    providers.forEach((config, index) => {
      this.register({
        name: config.name,
        retry: {
          attempts: 3,
          delay: 1000,
        },
        timeout: 30000,
        // priority: doesn't matter here,
        provider: config.provider,
      });
    });
  }


  /** Updates the live registration. Throws if the name is not registered. */
  setPriority(name: string, priority: number): void {
    const provider = this.get(name);
    provider.priority = priority;
  }

  /** Selects the first minimum, treating absent priority as `Number.MAX_SAFE_INTEGER`. */
  private getHighestPriorityProvider(): RegisteredAgentProvider {

    const providers = [...this.providers.values()];

    if (providers.length === 0) {
      throw new Error('No providers configured.');
    }

    return providers.reduce((highest, current) =>
      (current.priority ?? Number.MAX_SAFE_INTEGER) <
        (highest.priority ?? Number.MAX_SAFE_INTEGER)
        ? current
        : highest
    );
  }

  /** Orders the other registrations by ascending priority, preserving ties. */
  private getFallbackProviders(
    selectedProvider: string
  ): RegisteredAgentProvider[] {
    return [...this.providers.values()]
      .filter(provider => provider.name !== selectedProvider)
      .sort((a, b) =>
        (a.priority ?? Number.MAX_SAFE_INTEGER) -
        (b.priority ?? Number.MAX_SAFE_INTEGER)
      );
  }

  /**
   * Uses an explicit nonempty name other than `default` as the first choice.
   * Automatic selection returns `gemini` for an empty registry; the subsequent
   * lookup still requires a registration under that name.
   */
  private resolveProvider(providerName?: string): string {

    //workflow explicit provider
    if (providerName && providerName !== 'default') {
      return providerName;
    }

    const providers = [...this.providers.values()];

    if (providers.length === 0) {
      return 'gemini';
    }

    if (providers.length === 1) {
      return providers[0].name;
    }

    const selected = this.getHighestPriorityProvider();

    logger.info(
      {
        provider: selected.name,
        priority: selected.priority,
      },
      'Provider selected by priority'
    );

    return selected.name;
  }

  /** Stores the supplied object by name. Replacing a name keeps its registry position. */
  register(provider: RegisteredAgentProvider): void {

    logger.info(
      {
        provider: provider.name,
        priority: provider.priority,
      },
      'Provider ready'
    );

    this.providers.set(provider.name, provider);
  }

  /** Returns the stored registration itself or throws synchronously for an unknown name. */
  get(name: string): RegisteredAgentProvider {

    const provider = this.providers.get(name);

    if (!provider) {
      throw new Error(`Provider not found: ${name}`);
    }

    return provider;
  }

  /** Retries with the same request object without applying the registration timeout. */
  private async executeProvider(
    provider: RegisteredAgentProvider,
    request: ProviderExecutionRequest
  ): Promise<string> {

    //return provider.provider.execute(request);
    return retry(
      () => provider.provider.execute(request),
      provider.retry.attempts,
      provider.retry.delay
    );
  }

  /**
   * Tries the selected provider first, then each alternative in priority order.
   * Each provider exhausts its own attempts before fallback. All calls share
   * the original request, including any supplied API key.
   *
   * @returns A promise for the first success. An unknown selection rejects
   * before fallback; if every provider fails, the last failure is propagated.
   */
  async execute(
    providerName: string | undefined,
    request: ProviderExecutionRequest
  ): Promise<string> {

    ///
    // First choice:
    // - workflow provider if specified
    // - otherwise automatic selection
    //
    const selected = this.get(
      this.resolveProvider(providerName)
    );

    if (providerName && providerName !== 'default') {

      logger.info(
        {
          provider: selected.name,
        },
        'Workflow overrides provider priority'
      );

    }

    const providers = [
      selected,
      ...this.getFallbackProviders(selected.name),
    ];

    let lastError: unknown;

    for (const provider of providers) {

      try {

        logger.info(
          {
            provider: provider.name,
          },
          'Executing provider'
        );

        return await this.executeProvider(
          provider,
          request
        );

      } catch (error) {

        lastError = error;

        logger.warn(
          {
            provider: provider.name,
          },
          'Provider failed. Trying next provider.'
        );
      }
    }

    throw lastError;
  }



  /**
   * Uses execution's selection order but calls each optional check at most once.
   * A missing check counts as success. Only a thrown or rejected check advances
   * to the next provider, which receives the same key.
   *
   * @returns A promise resolving to true on first success or rejecting on
   * initial lookup failure or exhaustion. It does not identify the provider.
   */
  async precheck(
    apiKey?: string,
    providerName?: string
  ): Promise<boolean> {

    const selected = this.get(
      this.resolveProvider(providerName)
    );

    const providers = [
      selected,
      ...this.getFallbackProviders(selected.name),
    ];

    let lastError: unknown;

    for (const provider of providers) {

      try {

        logger.info(
          {
            provider: provider.name,
          },
          'Prechecking provider'
        );

        await provider.provider.precheck?.(apiKey);

        return true;

      } catch (error) {

        lastError = error;

        logger.warn(
          {
            provider: provider.name,
          },
          'Provider precheck failed. Trying next provider.'
        );
      }
    }

    throw lastError;
  }
}
