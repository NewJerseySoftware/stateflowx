import { RuntimeApp } from '../../core/runtime/runtime-app.interface.js';

import { RuntimeContext } from '../../core/runtime/runtime-context.interface.js';

import { logger } from '../../core/logger/logger.js';

import { createHttpService } from '../service/providers/http.service.js';

import { RuntimeInitializationConfig } from './runtime-initialization-config.interface.js';

import { Orchestrator } from '../orchestration/orchestrator.js';

import { FlowConfig } from '@stateflowx/common';

/**
 * Registers independent RPC methods for provider checks and configuration.
 * Neither method calls the host's `Runtime.initialize()` or `Runtime.start()`.
 */
export class RuntimeInitializeApp implements RuntimeApp {

  /**
   * Installs `runtime.precheck` followed by `runtime.initialize` on the protocol.
   * Registration does not run either handler.
   *
   * @remarks
   * Precheck reads `providers[0]?.type` and awaits the provider manager's check
   * when available. An empty array leaves selection to the manager; omitting
   * `providers` rejects the handler. The payload key takes precedence over the
   * context key unless it is null or undefined.
   *
   * Initialization does not run precheck. It updates provider priorities by
   * name, registers HTTP services, then passes flows and workflows to the
   * orchestrator. Omitted lists contribute no entries. Only the payload key
   * is passed to the orchestrator.
   *
   * Both handlers reject null and non-object payloads. They resolve to
   * `{ success: true }` on completion. A later failure rejects the handler
   * without rolling back earlier changes to the shared runtime.
   */
  register(runtime: RuntimeContext) {

    runtime.prompt(
      'runtime.precheck',

      async (payload: unknown) => {

        if (typeof payload !== 'object' || payload === null) {
          throw new Error('Invalid runtime config payload');
        }

        const config = payload as RuntimeInitializationConfig;

        const providerName = config.providers[0]?.type;

        const apiKey =
          config.apiKey ?? runtime.apiKey;

        if (runtime.providers.precheck) {
          await runtime.providers.precheck(
            apiKey,
            providerName
          );
        }

        return {
          success: true,
        };
      }
    );

    runtime.prompt(
      'runtime.initialize',

      async (payload: unknown) => {

        logger.info('runtime.initialize invoked');

        if (typeof payload !== 'object' || payload === null) {
          throw new Error('Invalid runtime config payload');
        }

        const config = payload as {
          apiKey?: string;

          providers?: Array<{
            name: string;
            priority: number;
          }>;

          services?: Array<{
            name: string;

            type: 'http';

            method?: 'GET' | 'POST';

            url: string;

            headers?: Record<string, string>;

            body?: unknown;
          }>;

          flows?: FlowConfig[];

          workflows?: Array<{
            route: string;

            service: string;

            provider?: string;

            prompt: string;
          }>;
        };

        logger.info(
          {
            hasApiKey: !!config.apiKey,
          },
          'API key received from client'
        );

        //
        // CONFIGURE PROVIDERS
        //
        config.providers?.forEach((provider) => {

          runtime.providers.setPriority(
            provider.name,
            provider.priority
          );

        });

        //
        // REGISTER SERVICES
        //
        config.services?.forEach((serviceConfig) => {

          if (serviceConfig.type === 'http') {

            const service =
              createHttpService(serviceConfig);

            runtime.services.register(service);

            logger.info(
              {
                service: serviceConfig.name,
              },
              'Service registered'
            );

          }
        });

        //
        // REGISTER WORKFLOWS
        //
        const orchestrator =
          new Orchestrator(runtime);

        orchestrator.register(
          {
            flows: config.flows ?? [],
            workflows: config.workflows ?? [],
          },
          config.apiKey
        );

        return {
          success: true,
        };
      }
    );
  }
}
