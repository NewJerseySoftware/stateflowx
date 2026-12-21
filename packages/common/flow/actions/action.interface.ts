import { Connector } from '../connectors/connector.interface.js';

/** Settings shared by service, provider and store actions in a flow. */
export interface Action {
    /** Use distinct IDs within a flow. A later action with the same ID replaces the earlier result. */
    id: string;
    /** Enables console logging of execution and results, plus the resolved prompt for provider actions. */
    log?:boolean;
    /**
     * Selects this result without stopping execution. The last marked action
     * wins. With no marked action the flow handler resolves to `undefined`.
     */
    output?:boolean;
    /** Source IDs read by executors. The flow builder replaces this list with inputs derived from outgoing connections. */
    inputConnectors?: Connector[];
    /**
     * Names consumers of this action's result, independently of `output`.
     * List this action before its consumers; connections do not reorder actions.
     */
    outputConnectors?: Connector[];
}