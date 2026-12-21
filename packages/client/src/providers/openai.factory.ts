import { ProviderOptions } from './provider-options.interface.js';

/**
 * Returns a new descriptor for the `openai` registration. With no options,
 * it contains only `name`, not a priority or a precheck `type` selector.
 * An extra `name` on the options overrides `openai`.
 */
export function openai(options: ProviderOptions = {}) {
  return {
    name: 'openai',
    ...options,
  };
}