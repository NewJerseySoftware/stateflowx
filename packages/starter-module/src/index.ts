import type { RuntimeApp, RuntimeContext } from '@stateflowx/runtime';

/** Registers a single echo handler for the starter example. */
export class StarterModule implements RuntimeApp {
  register(context: RuntimeContext): void {
    context.prompt('starter.echo', (payload) => payload);
  }
}
