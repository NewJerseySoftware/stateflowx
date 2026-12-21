import { ProviderAction } from './actions/provider-action.interface.js';
import { ServiceAction } from './actions/service-action.interface.js';
import { StoreAction } from './actions/store-action.interface.js';

/**
 * A flow step whose `type` selects the service, provider or store executor.
 * This union constrains TypeScript callers, not incoming runtime data. An
 * unrecognized type skips dispatch and records `undefined` for the action ID.
 */
export type FlowAction =
  | ServiceAction
  | ProviderAction
  | StoreAction;