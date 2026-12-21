/**
 * Executable service accepted by the runtime registry. Runtime initialization
 * converts HTTP definitions into services before registering them.
 */
export interface ServiceConfig {
  
  /** Exact lookup key captured when the service is registered. */
  name: string;

  /**
   * Resolves with the result passed back to the caller. Workflows omit the
   * argument; flow actions pass the value derived from their input connectors.
   */
  execute(input?: unknown): Promise<unknown>;
}
