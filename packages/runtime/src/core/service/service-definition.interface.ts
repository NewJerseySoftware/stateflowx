/**
 * Describes an HTTP service before registration, not an executable service.
 * The initialization handler declares matching fields inline and passes
 * them to `createHttpService` to obtain the registered implementation.
 */
export interface HttpServiceDefinition {

  /** Registry key used by service actions and workflows. */
  name: string;

  type: 'http';

  /** Defaults to GET, which omits the request body. */
  method?: 'GET' | 'POST';

  /** Request endpoint or a local `mock://weather` or `mock://echo` route. */
  url: string;

  /** Applied after the adapter's default JSON header. */
  headers?: Record<string, string>;

  /** POST fallback when execution input is undefined. Explicit null takes precedence. */
  body?: unknown;
  
}

/** The only service definition variant declared here is HTTP. */
export type ServiceDefinition = HttpServiceDefinition;
