import type { RuntimeApp, RuntimeContext } from '@stateflowx/runtime';

export class EchoApp implements RuntimeApp {
  register(context: RuntimeContext): void {
    context.prompt('external.echo', payload => payload);
  }
}
