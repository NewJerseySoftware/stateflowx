/** Connects application route registration to decoded transport messages. */
export interface Protocol {
  /** Registers a route handler synchronously. JSON-RPC replaces an existing binding. */
  addMethod(route: string, handler: Function): void;
  /**
   * Processes a decoded payload. The runtime returns the result to the transport
   * handler's caller and also calls `send` for every result except `undefined`.
   * A rejection skips both the send and the message completion event.
   */
  receive(payload: unknown): Promise<unknown>;
}
