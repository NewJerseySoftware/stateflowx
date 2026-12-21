import { FlowAction } from "./flow-action.type.js";


/**
 * Describes a route and its ordered actions. Runtime registration accepts
 * `FlowConfig`, which also requires a `name` for logging.
 */
export interface Flow {
  route: string;
  actions: FlowAction[];
}