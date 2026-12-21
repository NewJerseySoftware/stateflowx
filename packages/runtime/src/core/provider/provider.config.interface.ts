import { AgentProvider } from "./provider-execution-request.interface.js";


/**
 * Local runtime construction input, not an RPC provider selector.
 * Normalization forwards the list unchanged. The manager builds a separate
 * registration for each entry using its own retry and timeout defaults.
 */
export interface ProviderConfig {
  
  /** Registry key. A later entry with the same name replaces the earlier one. */
  name: string;

  /** Implementation shared by reference with the manager's registration. */
  provider: AgentProvider;

  /** Accepted here but not copied by the manager constructor. Initialization sets priority by name. */
  priority?: number;
}
