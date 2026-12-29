import { InMemoryStore } from '../store/in-memory.store.js';

import type { RuntimeFactoryInput } from './create-runtime-config.interface.js';

import { RuntimeOptions } from './runtime-options.interface.js';


/**
 * Builds a new options object without cloning the protocol, transports or
 * registration lists. Only undefined capability lists get fresh arrays.
 * Null is invalid, not an instruction to disable a capability.
 * An omitted store creates a new in-memory store; an
 * explicit `false` passes through so the runtime can disable storage.
 *
 * The three execution flags default independently to `false`. Normalization
 * does not enable or disable any manager or event bus.
 */
export function normalizeRuntimeConfig(
  config: RuntimeFactoryInput
): RuntimeOptions {
  const { transports = [], providers = [] } = config;
  if (transports === null || providers === null) {
    throw new TypeError('Runtime transports and providers cannot be null');
  }

  return {

    store: config.store ?? new InMemoryStore(),

    transports,

    protocol: config.protocol,

    agents: config.agents,

    providers,

    services: config.services,

    execution: {
      enabled: config.execution?.enabled ?? false,

      events: {
        enabled: config.execution?.events?.enabled ?? false,
      },

      artifacts: {
        enabled: config.execution?.artifacts?.enabled ?? false,
      },
    },
  };
}
