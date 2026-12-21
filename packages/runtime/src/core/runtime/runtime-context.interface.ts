import { RuntimeEventBus } from '../events/runtime-event-bus.js';

import { Protocol } from '../protocol/protocol.interface.js';

import { ProviderManager } from '../provider/provider.manager.js';

import { ServiceManager } from '../service/service.manager.js';

import { ExecutionManager } from './execution/execution-manager.js';

import { AgentManager } from '../agent/agent-manager.js';

import { Store } from '../store/store-interface.js';

//import { Store } from '../store/in-memory.store.js';

/** Handles protocol input synchronously or asynchronously. Check the payload before use. */
export type PromptHandler = (payload: unknown) => Promise<unknown> | unknown;

/**
 * Application registration view of a runtime. Bootstrap gives each app a
 * distinct context, but registrations on the shared managers and protocol
 * are visible to other apps on the same runtime.
 */
export interface RuntimeContext {

  /** Optional precheck fallback. Standard bootstrap does not populate this field. */
  apiKey?: string;

  /** The runtime store, or undefined when storage was disabled at construction. */
  store?: Store;

  protocol: Protocol;

  /** Carries runtime messages. Execution updates use `execution.events` instead. */
  events: RuntimeEventBus;

  agents: AgentManager;

  providers: ProviderManager;

  services: ServiceManager;

  execution: ExecutionManager;

  /**
   * Registers a handler synchronously for later requests. With JSON-RPC,
   * registering the same route again replaces its previous handler.
   */
  prompt(route: string, handler: PromptHandler): void;
}
