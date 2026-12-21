/** Settings copied into a client provider descriptor, not a provider implementation. */
export interface ProviderOptions {
  /**
   * Initialization updates the named registration. Lower numbers win automatic
   * selection; omitting this field on a supplied entry clears its prior priority.
   * Precheck does not apply priorities from its request.
   */
  priority?: number;
}
