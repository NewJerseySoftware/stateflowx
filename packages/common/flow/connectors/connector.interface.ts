/** Identifies the action at the other end of a connection within one flow. */
export interface Connector {
    /**
     * On an output, names the target. On a derived input, names the source
     * whose result the executor looks up. The builder rejects unknown targets
     * and counts repeated links from one source to the same target only once.
     */
    actionId: string;
}