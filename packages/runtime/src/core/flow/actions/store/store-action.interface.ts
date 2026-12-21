import { Action } from "@stateflowx/common";


/** Backend names in this local declaration, a subset of the shared store names. */
export type StoreType =
  | 'memory'
  | 'mysql';

/**
 * Describes four store operations with a required backend name. The flow
 * executor takes the shared StoreAction instead, which permits an omitted
 * name and also declares `insert`.
 */
export interface StoreAction
  extends Action {
  type: 'store';

  /** Identifies the expected active store rather than requesting a new instance. */
  store: StoreType;

  operation:
    | 'get'
    | 'set'
    | 'delete'
    | 'clear';

  /** Get, set and delete require a nonempty key at execution time; clear ignores it. */
  key?: string;
}