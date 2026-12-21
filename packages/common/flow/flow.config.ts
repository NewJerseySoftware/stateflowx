import { FlowAction } from "./flow-action.type";


/** Defines a prompt route whose handler runs the configured actions on each call. */
export interface FlowConfig {
    /** Label used in flow registration and completion logs. */
    name:string;
    /** Method name registered with the runtime protocol. */
    route: string;
    /**
     * Execution order. Give actions distinct IDs and put each source before
     * its consumers. Output connectors supply inputs, not scheduling rules.
     * The last action marked `output` supplies the handler's return value.
     */
    actions: FlowAction[];
}