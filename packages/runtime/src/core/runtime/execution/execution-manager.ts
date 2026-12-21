import { randomUUID } from 'crypto';

import { ExecutionEventBus } from './execution-event-bus.js';

import { ExecutionContext } from '@stateflowx/common';
import { Store } from '../../store/store-interface.js';

//import { Store } from '../../store/in-memory.store.js';

/**
 * Tracks executions in memory and retains records after completion or failure.
 * Notifications expose the stored objects, not snapshots. A synchronous
 * listener exception propagates without rolling back the preceding change.
 */
export class ExecutionManager {

  /** Independently enabled even when the manager is disabled. */
  readonly events = new ExecutionEventBus();

  readonly enabled:boolean;

  private executions = new Map<string, ExecutionContext>();


  /**
   * @param store - Accepted but not used to read or persist execution records.
   * @param enabled - Defaults to true. When disabled, starts throw and updates do nothing.
   */
  constructor(
    private readonly store?: Store,
    enabled = true
  ){
    this.enabled = enabled;
  }



  /**
   * Stores a running execution under a new UUID before notifying listeners.
   * The optional parent ID is recorded without looking up the parent.
   *
   * @returns The new ID after synchronous event delivery.
   * @throws If disabled or if a synchronous listener throws.
   */
  start(
    type: 'flow' | 'workflow' | 'service' | 'provider',

    name: string,

    parentId?: string
  ): string {
    if (!this.enabled) {
        throw new Error('Execution manager is disabled.');
    }

    const id = randomUUID();

    const execution: ExecutionContext = {
      id,

      parentId,

      type,

      name,

      status: 'running',

      startedAt: Date.now(),
    };

    this.executions.set(id, execution);

    this.events.emit(execution);

    return id;
  }

  /**
   * Marks a known record completed, updates its end time and emits it again,
   * even if previously completed or failed. Ignores unknown IDs when enabled.
   */
  complete(id: string): void {
    if(!this.enabled) return;

    const execution = this.executions.get(id);

    if (!execution) {
      return;
    }

    execution.status = 'completed';

    execution.completedAt = Date.now();

    this.events.emit(execution);
  }

  /**
   * Marks only the named record failed, updates its end time and emits it
   * even after completion or an earlier failure. Unknown IDs are ignored.
   */
  fail(id: string): void {
    if(!this.enabled) return;

    const execution = this.executions.get(id);

    if (!execution) {
      return;
    }

    execution.status = 'failed';

    execution.completedAt = Date.now();

    this.events.emit(execution);
  }
}
