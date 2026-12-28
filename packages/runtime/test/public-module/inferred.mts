import type { bootstrapRuntime } from '@stateflowx/runtime';

type App = Parameters<typeof bootstrapRuntime>[0][number];

export const echo: App = {
  register(context) {
    context.prompt('external.echo', payload => payload);
  },
};
