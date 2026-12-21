import { ProviderSelection } from "../provider/provider-selection.interface.js";

import { ServiceConfig } from "../service/service-config.interface.js";
import { WorkflowConfig } from "../workflow/workflow-config.interface.js";

/**
 * Payload shape asserted by `runtime.precheck`, not a runtime validator.
 * The separate `runtime.initialize` handler uses its own optional lists,
 * including HTTP service definitions and flows, rather than this interface.
 */
export interface RuntimeInitializationConfig {
  /** Precheck falls back to the runtime context key when this value is null or undefined. */
  apiKey?: string;

  /** Precheck reads only the first type. An empty array yields no selector; omission rejects the call. */
  providers: ProviderSelection[];

  /** Executable service objects declared here are not read by precheck. */
  services: ServiceConfig[];

  /** Precheck does not inspect these workflows or register their routes. */
  workflows: WorkflowConfig[];
}