import { Action } from './action.interface.js';

/**
 * Calls a registered service with results from earlier actions. Connect
 * each source to this action through the source's output connectors.
 * One source supplies its value directly; multiple sources supply an
 * object keyed by source ID. With no sources the input is `undefined`.
 */
export interface ServiceAction extends Action {
  type: 'service';
  /** Exact registration name, independent of the action ID used to store the result. */
  service: string;
}