import { ProviderOptions } from './provider-options.interface.js';

/**
 * Returns a new descriptor for the `gemini` registration. Pass `{}` when
 * supplying no priority. An extra `name` on the options overrides `gemini`.
 * The generated name is not the `type` selector read by precheck.
 */
export function gemini(options: ProviderOptions) {
  return {
    name: 'gemini',
    ...options,
  };
}
