import type { RuntimeApp, RuntimeContext } from '@stateflowx/runtime';

/** Acknowledges receipt only, without storing or forwarding the payload. */
export class RelayModule implements RuntimeApp {
  register(context: RuntimeContext): void {
    context.prompt('relay.receive', (_payload) => ({ received: true }));
  }
}
