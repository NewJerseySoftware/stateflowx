import { FlowConfig } from "@stateflowx/common";
import { WorkflowConfig } from "./workflow/workflow.config.js";

/**
 * Routes to register, not a replacement for the current route table.
 * Omitted or empty lists leave existing handlers in place. Use distinct
 * routes across both lists to keep every JSON-RPC handler reachable.
 */
export interface OrchestrationConfig {
  /** Action-based flows register first, in array order. */
  flows?: FlowConfig[];
  /** Service-to-provider workflows register after flows, in array order. */
  workflows?: WorkflowConfig[];
}