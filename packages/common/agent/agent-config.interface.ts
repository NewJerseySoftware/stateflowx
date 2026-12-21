import { Agent } from './agent.interface';

/**
 * Local agent registration supplied during runtime construction.
 * The manager reads only `name` and `agent`. Submitting this shape to
 * `runtime.initialize` does not update the registry.
 */
export interface AgentConfig {
  /** Lookup key, independent of the implementation's own name. */
  name: string;

  /** Descriptive only; the manager does not construct an agent from its type. */
  type?: string;

  /** Does not affect lookup or enumeration order. */
  priority?: number;

  /** Existing implementation stored by reference. Entries without one are skipped. */
  agent?: Agent;

  /** Not applied to the implementation or merged into execution payloads. */
  options?: Record<string, unknown>;
}
