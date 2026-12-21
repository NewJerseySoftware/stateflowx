import { EventEmitter } from 'events';

import { ExecutionContext } from '@stateflowx/common';

/** Delivers execution records locally, separately from runtime lifecycle events. */
export class ExecutionEventBus {
  private emitter = new EventEmitter();

  readonly enabled: boolean;

  /** Defaults to enabled. A disabled bus ignores both registration and emission. */
  constructor(enabled = true) {
    this.enabled = enabled;
  }

  /**
   * Calls type listeners before `*` listeners with the same mutable record.
   * Returned promises are not awaited. A synchronous exception propagates
   * immediately and prevents delivery to the remaining listeners.
   */
  emit(execution: ExecutionContext): void {
    if (!this.enabled) return;

    this.emitter.emit(execution.type, execution);
    this.emitter.emit('*', execution);

  }

  /**
   * Subscribes to an execution type or `*` for all types, not to a status.
   * Repeated registrations add separate calls in registration order.
   */
  on(
    type: string,

    handler: (execution: ExecutionContext) => void
  ): void {
    if (!this.enabled) return;
    this.emitter.on(type, handler);
  }
}
