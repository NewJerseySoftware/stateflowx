/**
 * Entry in the provider list asserted by `runtime.precheck`.
 * Only the first entry is inspected. An empty list delegates selection to
 * the manager; omitting the list rejects the handler before selection.
 */
export interface ProviderSelection {
  /** Initial registry name, not a restriction on which fallback may pass. */
  type: string;
  /** Ignored by precheck. `runtime.initialize` uses a separate name and priority pair. */
  priority?: number;
}