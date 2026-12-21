/**
 * Describes a named asynchronous service. The runtime registry uses the
 * structurally equivalent ServiceConfig declaration for registration and lookup.
 */
export interface RuntimeService {

  /** Registration key used by service actions and workflows. */
  name: string;
  
  /**
   * Resolves with the service result. Workflows call without an argument;
   * flow actions pass a single value, a source-keyed object or `undefined`.
   * The service implementation determines how to interpret that input.
   */
  execute(input?: unknown): Promise<unknown>;
  
}
