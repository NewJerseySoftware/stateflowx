import { Action } from './action.interface.js';

/** Runs a prompt after resolving inputs derived from upstream output connectors. */
export interface ProviderAction extends Action {
  type: 'provider';
  /** Names the first provider to try. Omit it or use `default` for priority selection. */
  provider?: string;
  /**
   * Each input replaces the first matching `{{actionId}}` in the current
   * prompt using its JSON serialization as the replacement string. Missing
   * or undefined inputs reject execution even when their token is absent.
   */
  prompt: string;
}