import { StateFlowXConfig } from './stateflowx-config.interface.js';

/**
 * Returns the caller's configuration unchanged, without cloning it or adding
 * defaults. `createClient` checks the protocol and transport names later.
 */
export function defineConfig(config: StateFlowXConfig): StateFlowXConfig {
  return config;
}
