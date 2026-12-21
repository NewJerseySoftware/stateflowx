import { TransportCapabilities } from "./transport-capabilities.interface.js";

/** Connects incoming messages to the runtime and routes replies back to clients. */
export interface Transport {

  readonly capabilities: TransportCapabilities;
  
  /** Transport lifecycle hook; starting the runtime does not invoke it. */
  start(): Promise<void>;

  /** Requests shutdown. The WebSocket implementation does not wait for closure. */
  stop(): Promise<void>;

  /**
   * Installs the handler for decoded payloads. The supplied client ID routes
   * replies through `send`. HTTP returns the handler result to the requester;
   * WebSocket relies on the runtime calling `send` instead.
   */
  onMessage(
    handler: (clientId: string, payload: unknown) => Promise<unknown>
  ): void;

  /**
   * Called by the runtime for every protocol result except `undefined`.
   * HTTP performs no additional send. Resolution is not a delivery receipt.
   */
  send(clientId: string, payload: unknown): Promise<void>;
}
