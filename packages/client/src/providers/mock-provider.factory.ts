import { ProviderOptions } from './provider-options.interface.js';

/**
 * Returns a fresh descriptor for the host's `mock` registration. With no
 * options, initialization clears its priority and precheck gets no `type`
 * selector. An extra `name` in the options replaces `mock`.
 */
export function mockProvider(options: ProviderOptions = {}) {
  return {
    name: 'mock',
    ...options,
  };
}
