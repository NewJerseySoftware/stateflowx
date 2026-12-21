import { AgentConfig } from '@stateflowx/common';

import { RuntimeEventBus } from '../events/runtime-event-bus.js';

import { Protocol } from '../protocol/protocol.interface.js';

import { ProviderConfig } from '../provider/provider.config.interface.js';

import { ServiceConfig } from '../service/service-config.interface.js';

import { Transport } from '../transport/transport.interface.js';

import { Store } from '../store/store-interface.js';


/**
 * Inputs to the Runtime constructor. It retains the transport array and
 * protocol by reference and builds new managers from the registration lists.
 * Omitted agent and service lists leave their registries empty.
 */
export interface RuntimeOptions {

  transports: Transport[];

  protocol: Protocol;

  agents?: AgentConfig[];

  providers: ProviderConfig[];

  services?: ServiceConfig[];

  /**
   * Factory normalization defaults each flag to false. Runtime construction
   * does not apply these flags to the execution manager, its bus or artifacts.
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

  /** Supplies the runtime message bus, not the execution bus. Omit for a new bus. */
  events?: RuntimeEventBus;

  /** Pass a shared store, omit for a new in-memory store, or pass false for none. */
  store?: Store | false;

}
