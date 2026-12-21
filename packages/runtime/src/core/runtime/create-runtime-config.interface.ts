import { ProviderConfig } from '../provider/provider.config.interface.js';

import { ServiceConfig } from '../service/service-config.interface.js';

import { Transport } from '../transport/transport.interface.js';

import { Protocol } from '../protocol/protocol.interface.js';

import { AgentConfig } from '@stateflowx/common';

import { Store } from '../store/store-interface.js';



/**
 * Inputs for synchronous runtime construction. Supply a protocol and arrays
 * of transports and providers, which may be empty. Omitted service and agent
 * lists produce empty managers.
 */
export interface CreateRuntimeConfig {
  /** Accepted by the factory input type but not copied into runtime options. */
  apiKey?: string;

  /** The factory registers a handler on each transport in array order. */
  transports: Transport[];

  /** All registered transport handlers pass incoming payloads to this protocol. */
  protocol: Protocol;

  agents?: AgentConfig[];

  providers: ProviderConfig[];

  services?: ServiceConfig[];

  /**
   * Each omitted flag normalizes to `false`. Runtime construction currently
   * creates the execution manager and its event bus with their own defaults.
   */
  execution?: {
    enabled?: boolean;

    events?: {
      enabled: boolean;
    };

    artifacts?: {
      enabled: boolean;
    };
  };

  /** Omit for a fresh in-memory store, pass an existing store, or use `false` for none. */
  store?: Store | false;
}
