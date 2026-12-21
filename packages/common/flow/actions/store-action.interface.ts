import {
  Action,
} from './action.interface.js';

/** Store names accepted by the shared contract. The runtime factory creates memory and MySQL stores only. */
export type StoreType =
  | 'memory'
  | 'mysql'
  | 'mongodb';

/**
 * Describes an operation on the runtime's active store. For a set, connect
 * exactly one earlier action to this action through its output connectors.
 * The flow builder derives the input from those connections.
 */
export interface StoreAction
  extends Action {

  type: 'store';

  /** When supplied, must match the active store. Omitting it does not disable storage checks. */
  store?: StoreType;

  /** The flow executor currently resolves `insert` without calling the store after storage checks pass. */
  operation:
    | 'get'
    | 'set'
    | 'delete'
    | 'clear'
    | 'insert';

  /** Required and nonempty for get, set and delete. Clear affects the whole store. */
  key?: string;
}