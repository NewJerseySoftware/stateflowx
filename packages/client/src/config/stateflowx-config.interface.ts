import { ClientProtocol } from '../protocol/json-rpc.factory.js';

import { TransportConfig } from '../transport/transport-config.interface.js';

import { 
  AgentConfig,
  FlowConfig
 } from '@stateflowx/common';

/**
 * Combines client connection settings with optional runtime request data.
 * `defineConfig` returns the same object. Creating or connecting a client
 * does not submit it; pass the desired parameters explicitly to `precheck`
 * or to `request('runtime.initialize', params)`.
 */
export interface StateFlowXConfig {
  /** Used when supplied in request parameters, not added automatically to requests. */
  apiKey?: string;

  /** Client creation accepts only the `json-rpc` protocol type. */
  protocol: ClientProtocol;

  /** Selects HTTP or WebSocket and supplies the endpoint URL. */
  transport: TransportConfig;

  /** Passing `false` to the initialization RPC does not disable the runtime's store. */
  store?: false,

  /** Neither client creation nor the initialization RPC registers these agents. */
  agents?: AgentConfig[];

  /**
   * Precheck reads the first entry's `type` and requires the array even
   * when empty. Initialization instead applies each entry's `priority` by `name`.
   */
  providers?: unknown[];

  /** HTTP definitions converted to named services before routes are registered. */
  services?: Array<{
    name: string;

    type: 'http';

    method?: 'GET' | 'POST';

    url: string;

    headers?: Record<string, string>;

    body?: unknown;
  }>;

  /** Service-to-provider routes registered after flows. A provider name may be omitted. */
  workflows?: Array<{
    route: string;

    service: string;

    provider?: string;

    prompt: string;
  }>;

  /** Action sequences registered by route, not executed during initialization. */
  flows?: FlowConfig[];
}
