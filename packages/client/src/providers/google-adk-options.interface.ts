import { ProviderOptions } from './provider-options.interface.js';

/** Client descriptor settings, not an ADK agent or a runtime registration. */
export interface GoogleAdkOptions extends ProviderOptions {
  /** The factory retains this array by reference. Runtime initialization does not install its tools. */
  tools?: unknown[];
}

/**
 * Returns a shallow copy of the options with the default name `googleAdk`.
 * An extra `name` in the options takes precedence. Initialization looks up
 * the exact name, so the default does not match the host's `google-adk` entry.
 */
export function googleAdk(options: GoogleAdkOptions = {}) {
  return {
   name: 'googleAdk',
    ...options,
  };
}
