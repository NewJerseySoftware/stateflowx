import { EventEmitter } from 'events';

import { RuntimeEvent } from './runtime-event.js';

/** Delivers runtime events to listeners in the current process. */
export class RuntimeEventBus {
  private emitter = new EventEmitter();

  /**
   * Invokes listeners for the event type, then `*` listeners, with the same
   * event object. A literal `*` event invokes the wildcard listeners twice.
   * Listener calls are synchronous, but returned promises are not awaited.
   *
   * @throws A synchronous listener exception interrupts delivery and propagates
   * to the caller. A rejected listener promise is not caught by this method.
   */
  emit(event: RuntimeEvent): void {
    this.emitter.emit(event.type, event);

    this.emitter.emit('*', event);
  }

  /**
   * Adds a listener for one type or `*` for all types. Registrations accumulate
   * in call order; registering the same handler again adds another invocation.
   */
  on(type: string, handler: (event: RuntimeEvent) => void): void {
    this.emitter.on(type, handler);
  }
}
